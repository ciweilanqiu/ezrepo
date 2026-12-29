// Runs one task of an agent in its worktree and collects the changed files. agent.sh starts this file in the container of
// the agent, which has no access to the provider. The runner checks everything that this file returns.
//
// Input:  standard input with one line of JSON, followed by a Git bundle. When it ends, the runner cancelled the task.
// Output: one JSON object with the chat, the summary, and the changed files, or with TIME_LIMIT or SESSION_FAILED
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clearTimeout, setTimeout } from 'node:timers';
import { setTimeout as sleep } from 'node:timers/promises';

const pollInterval = Number(process.env.EZREPO_POLL_INTERVAL ?? 5_000);
/** Volume with one clone per project and one worktree per issue. */
const projects = process.env.EZREPO_PROJECTS ?? '/projects';
const openCodeUrl = process.env.EZREPO_OPENCODE_URL ?? 'http://127.0.0.1:4096';
const maximumBytes = 10 * 1024 * 1024;
const resultPath = '.ezrepo/result.md';
/** Ends when the time limit is reached or the runner cancels the task. */
const stop = new globalThis.AbortController();

/** Expected end of a session without a result. */
class SessionError extends Error {
  constructor(errorCode, message) {
    super(message);
    this.errorCode = errorCode;
  }
}

/** Read the task and the bundle. The input stays open, because its end cancels the task. */
async function readInput() {
  const chunks = [];
  let task;
  let size = 0;
  return new Promise((resolve, reject) => {
    process.stdin.on('data', (chunk) => {
      chunks.push(chunk);
      size += chunk.length;
      if (!task) {
        const start = Buffer.concat(chunks);
        const end = start.indexOf('\n');
        if (end < 0) return;
        task = JSON.parse(start.subarray(0, end).toString('utf8'));
        chunks.splice(0, chunks.length, start.subarray(end + 1));
        size = start.length - end - 1;
      }
      if (size >= task.bundleBytes) resolve({ bundle: Buffer.concat(chunks), task });
    });
    process.stdin.on('end', () => {
      stop.abort('CANCELLED');
      reject(new Error('The task was cancelled.'));
    });
  });
}

/** Run Git without hooks. */
function git(directory, args, options = {}) {
  const result = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'gc.auto=0', '-C', directory, ...args], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`git ${args[0]} failed: ${result.stderr}`);
  return result.stdout;
}

/** Remove worktrees that were not used for a month. A later task creates them again, and their chats stay. */
function removeOldWorktrees(directory, current) {
  const oldest = Date.now() - 30 * 24 * 60 * 60 * 1_000;
  for (const name of readdirSync(`${directory}.ezrepo`)) {
    const path = join(`${directory}.ezrepo`, name);
    if (path !== current && statSync(path).mtimeMs < oldest) rmSync(path, { force: true, recursive: true });
  }
}

/** Prepare the worktree of the issue with exactly the files of the base commit. Ignored files, such as packages, stay. */
function prepareWorktree({ baseSha, branchName, workItemId, ...task }, bundle) {
  const directory = join(projects, task.directory);
  const worktree = join(`${directory}.ezrepo`, workItemId);
  mkdirSync(`${directory}.ezrepo`, { recursive: true });
  if (!existsSync(join(directory, '.git'))) git('/', ['init', '--quiet', directory]);
  const temporary = mkdtempSync(join(tmpdir(), 'ezrepo-'));
  try {
    writeFileSync(join(temporary, 'bundle'), bundle);
    git(directory, [
      'fetch',
      '--quiet',
      '--no-tags',
      '--no-write-fetch-head',
      join(temporary, 'bundle'),
      `+refs/ezrepo/base:refs/ezrepo/${workItemId}`,
    ]);
  } finally {
    rmSync(temporary, { recursive: true });
  }
  removeOldWorktrees(directory, worktree);
  git(directory, ['worktree', 'prune']);
  try {
    if (!existsSync(join(worktree, '.git'))) throw new Error('There is no worktree yet.');
    git(worktree, ['reset', '--quiet', '--hard']);
    git(worktree, ['clean', '--quiet', '-ffd']);
    git(worktree, ['checkout', '--quiet', '--force', '-B', branchName, baseSha]);
  } catch {
    // Also repairs a worktree that the agent damaged.
    rmSync(worktree, { force: true, recursive: true });
    git(directory, ['worktree', 'prune']);
    git(directory, ['worktree', 'add', '--quiet', '--force', '-B', branchName, worktree, baseSha]);
  }
  rmSync(join(worktree, '.ezrepo'), { force: true, recursive: true });
  mkdirSync(join(worktree, '.ezrepo'));
  return worktree;
}

/** Add the rules of the runner. A new chat also gets the current plan, because it does not know it. */
function createPrompt({ planBody, prompt }, isNew) {
  const plan =
    isNew && planBody
      ? `\n\nThis is a new chat. The current plan is below, and its files are in this directory.\n\n${planBody}`
      : '';
  return `${prompt}${plan}

Rules of the runner:
- Work only in the current directory. The runner collects all changed files when you are finished.
- Write your complete summary as Markdown to ${resultPath}. Without this file, your work is discarded. The runner does not
  commit the file.
- Do not change .github, and do not change settings, skills, or tools of agents, such as .claude, .codex, or .opencode. Do
  not add symbolic links or submodules. Such a change discards your work.
- Nobody answers questions while you work.`;
}

/** Call OpenCode and return the status and the data of the response. */
async function request(method, path, body) {
  const response = await fetch(new URL(path, openCodeUrl), {
    body: body && JSON.stringify(body),
    headers: {
      authorization: `Basic ${Buffer.from(`opencode:${process.env.OPENCODE_PASSWORD}`).toString('base64')}`,
      'content-type': 'application/json',
    },
    method,
    signal: AbortSignal.timeout(30_000),
  });
  const text = await response.text();
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`${method} ${path} returned ${response.status}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text).data : {};
}

/** Continue the chat in OpenCode if it belongs to this worktree, or start a new one. */
async function runOpenCode(task, worktree, setSession) {
  const stored = task.sessionId && (await request('GET', `/api/session/${encodeURIComponent(task.sessionId)}`));
  const isKnown = stored?.location?.directory === worktree;
  const id = isKnown
    ? task.sessionId
    : (
        await request('POST', '/api/session', {
          location: { directory: worktree },
          model: task.model,
          // The container limits the agent. Nobody could answer a question.
          permissions: [
            { action: '*', effect: 'allow', resource: '*' },
            { action: 'question', effect: 'deny', resource: '*' },
          ],
          title: task.title,
        })
      ).id;
  setSession(id);
  try {
    // A person may still use the chat. Its files belong to this task now.
    if (isKnown) await request('POST', `/api/session/${id}/interrupt`);
    const { time } = await request('POST', `/api/session/${id}/prompt`, { text: createPrompt(task, !isKnown) });
    let errors = 0;
    for (;;) {
      await sleep(pollInterval, undefined, { signal: stop.signal });
      try {
        const current = await request('GET', `/api/session/${id}`);
        const isActive = Object.hasOwn(await request('GET', '/api/session/active'), id);
        errors = 0;
        // The outcome of an earlier prompt stays until this one ends.
        if (isActive || !(current.time?.idle >= time.created)) continue;
        if (current.outcome !== 'succeeded') throw new SessionError('SESSION_FAILED', `Outcome: ${current.outcome}`);
        return;
      } catch (error) {
        errors += 1;
        if (error instanceof SessionError || errors === 5) throw error;
      }
    }
  } catch (error) {
    await request('POST', `/api/session/${id}/interrupt`).catch(() => undefined);
    throw error;
  }
}

const agents = { OPENCODE: runOpenCode };

/** List the files that differ from the base commit, also when the agent created commits. */
function collectChanges({ baseSha }, worktree) {
  const temporary = mkdtempSync(join(tmpdir(), 'ezrepo-'));
  try {
    const env = { ...process.env, GIT_INDEX_FILE: join(temporary, 'index') };
    git(worktree, ['read-tree', baseSha], { env });
    git(worktree, ['add', '--all', '--', '.', ':(exclude).ezrepo'], { env });
    const entries = git(worktree, ['diff-index', '--cached', '--raw', '--no-renames', '--no-abbrev', '-z', baseSha], {
      env,
    });
    const parts = entries.split('\0').slice(0, -1);
    const changes = [];
    let size = 0;
    for (let index = 0; index < parts.length; index += 2) {
      const [, mode, , object, status] = parts[index].split(' ');
      const path = parts[index + 1];
      if (status === 'D') changes.push({ content: null, path });
      // The runner refuses links and submodules, so their content is not necessary.
      else if (!mode.startsWith('100')) changes.push({ content: '', mode, path });
      else {
        const content = git(worktree, ['cat-file', 'blob', object], { encoding: 'buffer' });
        size += content.length;
        if (size > maximumBytes) throw new SessionError('SESSION_FAILED', 'The changed files are too large.');
        changes.push({ content: content.toString('base64'), mode, path });
      }
    }
    return changes;
  } finally {
    rmSync(temporary, { force: true, recursive: true });
  }
}

/** Stop an accidental publication of a credential. This is no protection against an agent that hides it. */
function assertNoCredentials(texts) {
  const secrets = Object.entries(process.env)
    .filter(([name, value]) => /(KEY|PASSWORD|SECRET|TOKEN)$/.test(name) && value.length >= 8)
    .map(([, value]) => value);
  if (texts.some((text) => secrets.some((secret) => text.includes(secret))))
    throw new SessionError('SESSION_FAILED', 'The result contains a credential of the agent.');
}

/** Perform the task and describe its result. */
async function main() {
  const { bundle, task } = await readInput();
  const timer = setTimeout(() => stop.abort('TIME_LIMIT'), task.timeLimitSeconds * 1_000);
  let sessionId = null;
  try {
    const worktree = prepareWorktree(task, bundle);
    await agents[task.agent](task, worktree, (id) => (sessionId = id));
    const path = join(worktree, resultPath);
    const summary = existsSync(path) ? readFileSync(path, 'utf8') : '';
    const changes = collectChanges(task, worktree);
    assertNoCredentials([summary, ...changes.map(({ content }) => Buffer.from(content ?? '', 'base64').toString())]);
    return { changes, sessionId, summary };
  } catch (error) {
    if (stop.signal.aborted) return { errorCode: stop.signal.reason, message: 'Interrupted', sessionId };
    return {
      errorCode: error.errorCode ?? 'SESSION_FAILED',
      message: String(error.message).slice(0, 2_000),
      sessionId,
    };
  } finally {
    clearTimeout(timer);
  }
}

const result = await main();
process.stdout.write(JSON.stringify(result), () => process.exit());
