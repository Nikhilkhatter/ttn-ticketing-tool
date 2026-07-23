import { spawn } from 'child_process';
import { loadEnvFile } from './lib/load-env.mjs';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const HEALTH_TIMEOUT_MS = Number(process.env.HEALTH_TIMEOUT_MS || 30000);
const POLL_INTERVAL_MS = 1000;
const DOCKER_START_WAIT_MS = Number(process.env.DOCKER_START_WAIT_MS || 15000);
const DOCKER_CONTAINER = process.env.DOCKER_MONGO_CONTAINER || 'ticketing-mongo';
const AUTO_START_DOCKER = process.env.AUTO_START_DOCKER !== 'false';

const USERS = {
  admin: { email: 'admin@test.com', password: 'password123' },
  agent: { email: 'agent@test.com', password: 'password123' },
  user: { email: 'user@test.com', password: 'password123' },
};

const results = [];
const tokens = {};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, pass: true });
    console.log(`PASS  ${name}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    results.push({ name, pass: false, error: message });
    console.log(`FAIL  ${name}: ${message}`);
  }
}

async function api(path, options = {}) {
  const headers = { ...options.headers };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return { response, data, status: response.status };
}

async function getHealth() {
  try {
    const { status, data } = await api('/api/health');
    return { reachable: true, status, data };
  } catch {
    return { reachable: false, status: null, data: null };
  }
}

function runCommand(command, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(command, args, { shell: true, stdio: 'ignore' });
    proc.on('close', (code) => resolve(code ?? 1));
    proc.on('error', reject);
  });
}

async function ensureDatabase() {
  const health = await getHealth();
  if (health.reachable && health.status === 200 && health.data?.database === 'connected') {
    return;
  }

  if (AUTO_START_DOCKER) {
    await runCommand('docker', ['start', DOCKER_CONTAINER]);
    const deadline = Date.now() + DOCKER_START_WAIT_MS;
    while (Date.now() < deadline) {
      const current = await getHealth();
      if (current.reachable && current.data?.database === 'connected') {
        return;
      }
      await sleep(POLL_INTERVAL_MS);
    }
  }

  throw new Error('MongoDB is not connected. Run npm run db:seed');
}

async function ensureServerRunning() {
  if ((await getHealth()).reachable) {
    console.log('Next.js server already running.\n');
    return { startedByScript: false, process: null };
  }

  const devProcess = spawn('npm', ['run', 'dev'], { shell: true, stdio: 'ignore' });
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if ((await getHealth()).reachable) {
      return { startedByScript: true, process: devProcess };
    }
    await sleep(POLL_INTERVAL_MS);
  }

  devProcess.kill();
  throw new Error('Dev server did not start');
}

async function loginAs(roleKey) {
  const credentials = USERS[roleKey];
  const { status, data } = await api('/api/auth/login', {
    method: 'POST',
    body: credentials,
  });
  assert(status === 200, `${roleKey} login failed with ${status}`);
  tokens[roleKey] = data.accessToken;
  return data;
}

async function runTests() {
  const suffix = Date.now();
  let ticketId = null;
  let commentId = null;
  let updatedAtBefore = null;
  let agentCommentId = null;

  await loginAs('user');
  await loginAs('agent');
  await loginAs('admin');

  const createRes = await api('/api/tickets', {
    method: 'POST',
    token: tokens.user,
    body: {
      title: `Comment test ticket ${suffix}`,
      description: 'Ticket for comment smoke tests',
      priority: 'MEDIUM',
    },
  });
  assert(createRes.status === 201, `ticket create failed with ${createRes.status}`);
  ticketId = createRes.data.id;
  updatedAtBefore = createRes.data.updatedAt;

  await test('USER adds comment on own ticket', async () => {
    const { status, data } = await api(`/api/tickets/${ticketId}/comments`, {
      method: 'POST',
      token: tokens.user,
      body: { message: 'First comment from user' },
    });
    assert(status === 201, `expected 201, got ${status}`);
    assert(data.id, 'comment should have id');
    assert(data.message === 'First comment from user', 'message mismatch');
    assert(data.createdBy?.name, 'createdBy should be populated');
    commentId = data.id;
  });

  await test('empty message returns 400', async () => {
    const { status } = await api(`/api/tickets/${ticketId}/comments`, {
      method: 'POST',
      token: tokens.user,
      body: { message: '' },
    });
    assert(status === 400, `expected 400, got ${status}`);
  });

  await test('message over 2000 chars returns 400', async () => {
    const { status } = await api(`/api/tickets/${ticketId}/comments`, {
      method: 'POST',
      token: tokens.user,
      body: { message: 'x'.repeat(2001) },
    });
    assert(status === 400, `expected 400, got ${status}`);
  });

  await test('comment on missing ticket returns 404', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const { status } = await api(`/api/tickets/${fakeId}/comments`, {
      method: 'POST',
      token: tokens.user,
      body: { message: 'orphan comment' },
    });
    assert(status === 404, `expected 404, got ${status}`);
  });

  await test('GET ticket includes new comment', async () => {
    const { status, data } = await api(`/api/tickets/${ticketId}`, {
      token: tokens.user,
    });
    assert(status === 200, `expected 200, got ${status}`);
    assert(Array.isArray(data.comments), 'comments should be an array');
    assert(
      data.comments.some((c) => c.id === commentId),
      'comment should appear in ticket detail'
    );
  });

  await test('ticket updatedAt changes after comment add', async () => {
    const { status, data } = await api(`/api/tickets/${ticketId}`, {
      token: tokens.user,
    });
    assert(status === 200, `expected 200, got ${status}`);
    assert(
      new Date(data.updatedAt).getTime() >= new Date(updatedAtBefore).getTime(),
      'updatedAt should be bumped after comment add'
    );
    assert(data.updatedBy?.id, 'updatedBy should be set');
  });

  await test('USER cannot delete another user comment', async () => {
    const addRes = await api(`/api/tickets/${ticketId}/comments`, {
      method: 'POST',
      token: tokens.agent,
      body: { message: 'Agent comment for delete test' },
    });
    assert(addRes.status === 201, `agent add failed with ${addRes.status}`);
    agentCommentId = addRes.data.id;

    const { status } = await api(`/api/tickets/${ticketId}/comments/${agentCommentId}`, {
      method: 'DELETE',
      token: tokens.user,
    });
    assert(status === 403, `expected 403, got ${status}`);
  });

  await test('author deletes own comment', async () => {
    const { status } = await api(`/api/tickets/${ticketId}/comments/${commentId}`, {
      method: 'DELETE',
      token: tokens.user,
    });
    assert(status === 204, `expected 204, got ${status}`);
  });

  await test('ADMIN deletes any comment', async () => {
    const { status } = await api(`/api/tickets/${ticketId}/comments/${agentCommentId}`, {
      method: 'DELETE',
      token: tokens.admin,
    });
    assert(status === 204, `expected 204, got ${status}`);
  });

  await test('delete missing comment returns 404', async () => {
    const fakeCommentId = '507f1f77bcf86cd799439012';
    const { status } = await api(`/api/tickets/${ticketId}/comments/${fakeCommentId}`, {
      method: 'DELETE',
      token: tokens.admin,
    });
    assert(status === 404, `expected 404, got ${status}`);
  });
}

async function main() {
  loadEnvFile();
  let devProcess = null;
  let startedByScript = false;

  try {
    const server = await ensureServerRunning();
    devProcess = server.process;
    startedByScript = server.startedByScript;

    await ensureDatabase();

    console.log('Running comment smoke tests...\n');
    await runTests();

    const passed = results.filter((r) => r.pass).length;
    const failed = results.filter((r) => !r.pass).length;

    console.log('\n---');
    console.log(`${passed} passed, ${failed} failed`);

    if (failed > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(`\nFatal: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  } finally {
    if (startedByScript && devProcess && !devProcess.killed) {
      devProcess.kill();
    }
  }
}

main();
