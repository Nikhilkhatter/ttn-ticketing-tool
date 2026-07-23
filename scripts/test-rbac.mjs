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

async function createTicket(token, title) {
  const { status, data } = await api('/api/tickets', {
    method: 'POST',
    token,
    body: {
      title,
      description: 'RBAC test ticket',
      priority: 'MEDIUM',
    },
  });
  return { status, data };
}

async function runTests() {
  const suffix = Date.now();
  let adminTicketId = null;
  let agentTicketId = null;
  let userTicketId = null;

  await test('ADMIN login returns permissions', async () => {
    const data = await loginAs('admin');
    assert(data.user.role.name === 'ADMIN', 'expected ADMIN role');
    assert(data.user.permissions.includes('user.manage'), 'admin should have user.manage');
    assert(data.user.permissions.includes('ticket.delete'), 'admin should have ticket.delete');
  });

  await test('AGENT login returns permissions', async () => {
    const data = await loginAs('agent');
    assert(data.user.role.name === 'AGENT', 'expected AGENT role');
    assert(data.user.permissions.includes('ticket.update.own'), 'agent should have ticket.update.own');
    assert(!data.user.permissions.includes('ticket.delete'), 'agent should not have ticket.delete');
  });

  await test('USER login returns permissions', async () => {
    const data = await loginAs('user');
    assert(data.user.role.name === 'USER', 'expected USER role');
    assert(data.user.permissions.includes('ticket.create'), 'user should have ticket.create');
    assert(!data.user.permissions.includes('ticket.update.own'), 'user should not have ticket.update.own');
  });

  await test('ADMIN can create ticket', async () => {
    const { status, data } = await createTicket(tokens.admin, `Admin ticket ${suffix}`);
    assert(status === 201, `expected 201, got ${status}`);
    adminTicketId = data.id;
  });

  await test('AGENT can create ticket', async () => {
    const { status, data } = await createTicket(tokens.agent, `Agent ticket ${suffix}`);
    assert(status === 201, `expected 201, got ${status}`);
    agentTicketId = data.id;
  });

  await test('USER can create ticket', async () => {
    const { status, data } = await createTicket(tokens.user, `User ticket ${suffix}`);
    assert(status === 201, `expected 201, got ${status}`);
    userTicketId = data.id;
  });

  await test('All roles can view tickets', async () => {
    for (const roleKey of ['admin', 'agent', 'user']) {
      const { status } = await api('/api/tickets', { token: tokens[roleKey] });
      assert(status === 200, `${roleKey} should view tickets, got ${status}`);
    }
  });

  await test('ADMIN can update any ticket', async () => {
    const { status } = await api(`/api/tickets/${agentTicketId}`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { priority: 'HIGH' },
    });
    assert(status === 200, `expected 200, got ${status}`);
  });

  await test('AGENT can update own ticket', async () => {
    const { status } = await api(`/api/tickets/${agentTicketId}`, {
      method: 'PATCH',
      token: tokens.agent,
      body: { priority: 'MEDIUM' },
    });
    assert(status === 200, `expected 200, got ${status}`);
  });

  await test('AGENT cannot update others ticket', async () => {
    const { status } = await api(`/api/tickets/${userTicketId}`, {
      method: 'PATCH',
      token: tokens.agent,
      body: { priority: 'HIGH' },
    });
    assert(status === 403, `expected 403, got ${status}`);
  });

  await test('USER cannot update ticket', async () => {
    const { status } = await api(`/api/tickets/${userTicketId}`, {
      method: 'PATCH',
      token: tokens.user,
      body: { priority: 'HIGH' },
    });
    assert(status === 403, `expected 403, got ${status}`);
  });

  await test('ADMIN can delete ticket', async () => {
    const { status } = await api(`/api/tickets/${adminTicketId}`, {
      method: 'DELETE',
      token: tokens.admin,
    });
    assert(status === 204, `expected 204, got ${status}`);
  });

  await test('AGENT cannot delete ticket', async () => {
    const { status } = await api(`/api/tickets/${agentTicketId}`, {
      method: 'DELETE',
      token: tokens.agent,
    });
    assert(status === 403, `expected 403, got ${status}`);
  });

  await test('USER cannot delete ticket', async () => {
    const { status } = await api(`/api/tickets/${userTicketId}`, {
      method: 'DELETE',
      token: tokens.user,
    });
    assert(status === 403, `expected 403, got ${status}`);
  });

  await test('ADMIN can list users', async () => {
    const { status, data } = await api('/api/users', { token: tokens.admin });
    assert(status === 200, `expected 200, got ${status}`);
    assert(Array.isArray(data.users), 'users should be an array');
  });

  await test('AGENT cannot list users', async () => {
    const { status } = await api('/api/users', { token: tokens.agent });
    assert(status === 403, `expected 403, got ${status}`);
  });

  await test('USER cannot list users', async () => {
    const { status } = await api('/api/users', { token: tokens.user });
    assert(status === 403, `expected 403, got ${status}`);
  });

  await test('ADMIN can list roles', async () => {
    const { status, data } = await api('/api/roles', { token: tokens.admin });
    assert(status === 200, `expected 200, got ${status}`);
    assert(Array.isArray(data.roles), 'roles should be an array');
    assert(data.roles.length === 3, 'expected 3 roles');
  });

  await test('AGENT cannot list roles', async () => {
    const { status } = await api('/api/roles', { token: tokens.agent });
    assert(status === 403, `expected 403, got ${status}`);
  });

  await test('ADMIN can update user role', async () => {
    const { data: rolesData } = await api('/api/roles', { token: tokens.admin });
    const agentRole = rolesData.roles.find((role) => role.name === 'AGENT');
    const userRole = rolesData.roles.find((role) => role.name === 'USER');

    let targetUser = null;
    let page = 1;
    while (!targetUser) {
      const { data: usersData } = await api(`/api/users?limit=100&page=${page}`, {
        token: tokens.admin,
      });
      targetUser = usersData.users.find((user) => user.email === 'user@test.com');
      if (targetUser || page >= usersData.pagination.totalPages) break;
      page += 1;
    }
    assert(targetUser, 'user@test.com should exist');

    const { status: patchStatus, data: patched } = await api(`/api/users/${targetUser.id}`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { roleId: agentRole.id },
    });
    assert(patchStatus === 200, `expected 200, got ${patchStatus}`);
    assert(patched.role.name === 'AGENT', 'role should be AGENT');

    const { status: revertStatus } = await api(`/api/users/${targetUser.id}`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { roleId: userRole.id },
    });
    assert(revertStatus === 200, `expected 200 revert, got ${revertStatus}`);
  });

  await test('AGENT cannot update user role', async () => {
    let targetUser = null;
    let page = 1;
    while (!targetUser) {
      const { data: usersData } = await api(`/api/users?limit=100&page=${page}`, {
        token: tokens.admin,
      });
      targetUser = usersData.users.find((user) => user.email === 'user@test.com');
      if (targetUser || page >= usersData.pagination.totalPages) break;
      page += 1;
    }
    const { data: rolesData } = await api('/api/roles', { token: tokens.admin });

    const { status } = await api(`/api/users/${targetUser.id}`, {
      method: 'PATCH',
      token: tokens.agent,
      body: { roleId: rolesData.roles[0].id },
    });
    assert(status === 403, `expected 403, got ${status}`);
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

    console.log('Running RBAC smoke tests...\n');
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
