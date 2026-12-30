# Test environment

A complete ezRepo with n8n and an agent for tests with real repositories, for example the scenarios in
[`specs/002-work-item-approval/quickstart.md`](../../specs/002-work-item-approval/quickstart.md). It contains no data of a
real deployment and can be deleted at any time.

Everything runs in one Linux virtual machine, because the runner in `integrations/n8n` needs Linux. GitHub reaches the
webhooks through a Cloudflare Tunnel, without an open port:

```text
GitHub -> Cloudflare -> cloudflared -> webhooks (Caddy) -> ezRepo API
                                       refuses everything except POST /api/webhooks/* and /api/v1/webhooks/*
```

ezRepo and n8n listen on the loopback interface only. Sign-in, the web application, and n8n are not public.

## Rules

- Use a separate GitHub account that has no access to other repositories, and only repositories without valuable content.
- Use a separate key with a spending limit for the model provider, because the agent can read it.
- Never copy the `.env`, a database, or a token of a real deployment into this environment.

## 1. Create the virtual machine

On macOS with [Lima](https://lima-vm.io) 2 or later. The virtual machine cannot see the files of the Mac:

```bash
brew install lima
```

```bash
limactl start --name=ezrepo-test --cpus=4 --memory=12 --disk=60 --mount-none template:docker-rootful
```

```bash
limactl shell --workdir=/ ezrepo-test
```

Run all other commands in this shell. Lima forwards the ports, so the browser of the Mac opens the usual addresses. On
another Linux host with Docker 28 or later and Docker Compose, start with the next step.

The Mac must not sleep during tests. Run `caffeinate -s` in a terminal of the Mac while it is connected to power.

## 2. Create the tunnel

The domain must be managed by Cloudflare. In the Cloudflare dashboard:

1. Open **Networking** > **Tunnels** and create a tunnel named `ezrepo-test`. Copy only the token from the installation
   command. The command itself is not needed.
2. Under **Routes**, add a **Published application** with a subdomain such as `ezrepo-test` and the service URL
   `http://webhooks:8080`.

Do not protect the address with Cloudflare Access, because GitHub cannot sign in. ezRepo checks the signature of every
webhook.

## 3. Start ezRepo and n8n

```bash
git clone https://github.com/tobiaswaelde/ezrepo.git ~/ezrepo && cd ~/ezrepo
```

```bash
tests/environment/setup.sh ezrepo-test.example.com
```

Enter the token as `TUNNEL_TOKEN` in `tests/environment/tunnel.env`. Then build the current checkout and start it:

```bash
docker compose --profile tunnel up --build --detach --wait
```

```bash
tests/environment/check.sh
```

Continue only if all checks pass. The tunnel can need a minute after the start. Open `http://localhost:3000` to
create the administrator of ezRepo, and `http://localhost:5678` to create the owner of n8n.

To test another branch, check it out and run the `up` command again.

## 4. Connect the test repository

1. With the test account, create a private repository that has a workflow with a check for pull requests.
2. Create a read-only token as described in [Connect provider accounts](../../docs/provider-oauth.md), and add the account
   and the repository in ezRepo. Sign-in with GitHub (OAuth) does not work here, because its callback is not public.
3. Open the tab **Webhook** of the repository, and enter the URL and the secret in the settings of the GitHub repository.
   GitHub shows the answer `202` under **Recent Deliveries**.

## 5. Set up the runner

Follow [Automation](../../docs/guide/automation.md) for the workflows that you test. Use these values:

| Setting                             | Value                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------ |
| URL of ezRepo in the n8n workflows  | `http://api:3001`                                                        |
| SSH host in the n8n credential      | `host.docker.internal`, port 22                                          |
| SSH user in the n8n credential      | Output of `whoami`. Use a new key and add it to `~/.ssh/authorized_keys` |
| Port of OpenChamber in `agent/.env` | `OPENCHAMBER_LISTEN=127.0.0.1:3002`, because ezRepo uses 3000            |

For the check of the isolation, pass the addresses of the containers:

```bash
cd ~/ezrepo && address() { docker inspect --format '{{(index .NetworkSettings.Networks "ezrepo-test_default").IPAddress}}' "ezrepo-test-$1-1"; }; /opt/ezrepo-runner/agent/check.sh "$(address api):3001" "$(address n8n):5678"
```

A result in a virtual machine does not prove that the rules hold on another host. Run the check there as well.

## Reset or delete the environment

This deletes all data of ezRepo and n8n in the test environment. The configuration stays:

```bash
docker compose --profile tunnel down --volumes
```

To delete everything, run `limactl delete --force ezrepo-test` on the Mac, and delete the tunnel and the tokens.
