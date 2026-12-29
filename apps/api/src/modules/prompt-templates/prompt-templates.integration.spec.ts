import { type INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AppModule } from '../../app.module.js';
import { validationOptions } from '../../config/http.js';
import type { Repository } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TestDatabaseService } from '../../prisma/test-database.service.js';
import { AuthService } from '../auth/auth.service.js';
import { UpdateRequestFixture } from '../update-requests/update-request.fixture.js';
import type { PromptTemplateDto } from './dto/prompt-template.dto.js';
import { PromptTemplatesService } from './prompt-templates.service.js';
import { builtInPrompts } from './prompt-text.js';

describe('prompt templates integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let first: Repository;
  let second: Repository;
  let tokens: Record<'admin' | 'manager' | 'viewer', string>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.enableVersioning({ defaultVersion: '1', type: VersioningType.URI });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe(validationOptions));
    await app.listen(0, '127.0.0.1');
    baseUrl = `${await app.getUrl()}/api/v1/prompt-templates`;
    prisma = app.get(PrismaService);
  });
  beforeEach(async () => {
    await new TestDatabaseService(prisma).cleanup();
    const fixture = new UpdateRequestFixture(prisma);
    first = await fixture.createRepository('first');
    second = await fixture.createRepository('second');
    const session = async (id: string) => (await app.get(AuthService).createSession(id)).accessToken;
    tokens = {
      admin: await session((await fixture.createUser('admin', 'SYSTEM_ADMIN')).id),
      manager: await session((await fixture.createUser('manager', 'MANAGER', [first.id])).id),
      viewer: await session((await fixture.createUser('viewer', 'VIEWER', [first.id])).id),
    };
  });
  afterAll(async () => {
    await new TestDatabaseService(prisma).cleanup();
    await app.close();
  });

  /** Send one authenticated request and return its status and body. */
  async function send<T>(user: keyof typeof tokens, method: string, path = '', body?: object) {
    const response = await fetch(`${baseUrl}${path}`, {
      body: body && JSON.stringify(body),
      headers: { authorization: `Bearer ${tokens[user]}`, 'content-type': 'application/json' },
      method,
    });
    const text = await response.text();
    return { body: (text ? JSON.parse(text) : null) as T, status: response.status };
  }

  const findPlan = async (user: keyof typeof tokens, query = '') =>
    (await send<PromptTemplateDto[]>(user, 'GET', query)).body.find(({ kind }) => kind === 'PLAN')!;

  it('falls back from the repository to the global and the built-in text', async () => {
    const query = `?repositoryId=${first.id}`;
    const prompts = app.get(PromptTemplatesService);
    const resolve = (id: string) => prompts.resolve(prisma, 'PLAN', id);
    expect(await findPlan('manager', query)).toMatchObject({ body: builtInPrompts.PLAN, source: 'BUILT_IN' });
    expect(await resolve(first.id)).toBe(builtInPrompts.PLAN);

    expect((await send('admin', 'PUT', '/PLAN', { body: 'Global {{issue.body}}' })).status).toBe(204);
    expect((await send('manager', 'PUT', `/PLAN${query}`, { body: 'Own {{issue.body}}' })).status).toBe(204);
    expect(await findPlan('manager', query)).toMatchObject({
      body: 'Own {{issue.body}}',
      inheritedBody: 'Global {{issue.body}}',
      requiredPlaceholders: ['issue.body'],
      source: 'REPOSITORY',
      updatedByUsername: 'manager',
    });
    expect(await resolve(first.id)).toBe('Own {{issue.body}}');
    expect(await resolve(second.id)).toBe('Global {{issue.body}}');

    expect((await send('manager', 'DELETE', `/PLAN${query}`)).status).toBe(204);
    expect(await findPlan('manager', query)).toMatchObject({ body: 'Global {{issue.body}}', source: 'GLOBAL' });
    expect(await findPlan('admin')).toMatchObject({ inheritedBody: builtInPrompts.PLAN, updatedByUsername: 'admin' });
  });

  it('refuses unknown and missing placeholders and shows a preview', async () => {
    const unknown = await send<{ message: string }>('admin', 'PUT', '/PLAN', { body: '{{issue.body}} {{token}}' });
    expect(unknown).toMatchObject({ body: { message: 'Unknown placeholders: {{token}}.' }, status: 400 });
    const missing = await send<{ message: string }>('admin', 'PUT', '/REQUEST_CHANGES', { body: 'Revise it.' });
    expect(missing).toMatchObject({ body: { message: 'Missing placeholders: {{feedback}}.' }, status: 400 });
    expect((await send('admin', 'PUT', '/OTHER', { body: 'x' })).status).toBe(400);
    expect(await prisma.promptTemplate.count()).toBe(0);
    const preview = await send<{ prompt: string }>('manager', 'POST', '/preview', {
      body: '{{issue.body}}',
      kind: 'PLAN',
    });
    expect(preview.status).toBe(200);
    expect(preview.body.prompt).toContain('Add an export as CSV');
  });

  it('limits global prompts to administrators and other prompts to managers', async () => {
    const body = { body: '{{issue.body}}' };
    for (const user of ['manager', 'viewer'] as const) {
      expect((await send(user, 'GET')).status).toBe(403);
      expect((await send(user, 'PUT', '/PLAN', body)).status).toBe(403);
      expect((await send(user, 'DELETE', '/PLAN')).status).toBe(403);
      expect((await send(user, 'PUT', `/PLAN?repositoryId=${second.id}`, body)).status).toBe(404);
    }
    expect((await send('viewer', 'GET', `?repositoryId=${first.id}`)).status).toBe(403);
    expect((await send('viewer', 'PUT', `/PLAN?repositoryId=${first.id}`, body)).status).toBe(403);
    expect((await send('admin', 'PUT', `/PLAN?repositoryId=${second.id}`, body)).status).toBe(204);
  });
});
