import { spawn } from 'child_process';
import { loadEnvFile } from './lib/load-env.mjs';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const HEALTH_TIMEOUT_MS = Number(process.env.HEALTH_TIMEOUT_MS || 30000);
const POLL_INTERVAL_MS = 1000;
const DOCKER_START_WAIT_MS = Number(process.env.DOCKER_START_WAIT_MS || 15000);
const DOCKER_CONTAINER = process.env.DOCKER_MONGO_CONTAINER || 'ticketing-mongo';
const AUTO_START_DOCKER = process.env.AUTO_START_DOCKER !== 'false';

const DB_NOT_CONNECTED_MSG = `MongoDB is not connected.

Fix:
  docker start ${DOCKER_CONTAINER}
  # or first time:
  docker run -d --name ${DOCKER_CONTAINER} -p 27017:27017 mongo

Then run: npm run db:seed
Set AUTO_START_DOCKER=false to skip automatic docker start.`;

const results = [];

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

function parseRefreshCookie(response) {
  const setCookies = response.headers.getSetCookie?.() || [];
  for (const cookie of setCookies) {
    if (cookie.startsWith('refreshToken=')) {
      return cookie.split(';')[0].slice('refreshToken='.length);
    }
  }

  const raw = response.headers.get('set-cookie');
  if (raw) {
    const match = raw.match(/refreshToken=([^;]+)/);
    if (match) return match[1];
  }

  return null;
}

async function api(path, options = {}) {
  const headers = { ...options.headers };
  if (options.cookie) {
    headers.Cookie = `refreshToken=${options.cookie}`;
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

function isServerUp(health) {
  return health.reachable;
}

function isDatabaseConnected(health) {
  return health.reachable && health.status === 200 && health.data?.database === 'connected';
}

function runCommand(command, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(command, args, { shell: true, stdio: 'ignore' });
    proc.on('close', (code) => resolve(code ?? 1));
    proc.on('error', reject);
  });
}

async function tryDockerStart() {
  let code = await runCommand('docker', ['start', DOCKER_CONTAINER]);
  if (code === 0) {
    return true;
  }

  code = await runCommand('docker', [
    'run',
    '-d',
    '--name',
    DOCKER_CONTAINER,
    '-p',
    '27017:27017',
    'mongo',
  ]);
  return code === 0;
}

async function waitForDatabase(maxWaitMs = 15000) {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    const health = await getHealth();
    if (isDatabaseConnected(health)) {
      return true;
    }
    await sleep(POLL_INTERVAL_MS);
  }
  return false;
}

async function ensureDatabase() {
  if (isDatabaseConnected(await getHealth())) {
    return;
  }

  if (AUTO_START_DOCKER) {
    console.log('MongoDB not connected. Trying Docker auto-start...');
    try {
      const started = await tryDockerStart();
      if (started && (await waitForDatabase(DOCKER_START_WAIT_MS))) {
        console.log('MongoDB connected via Docker.\n');
        return;
      }
    } catch {
      // docker CLI not available — fall through to fail-fast message
    }
  }

  throw new Error(DB_NOT_CONNECTED_MSG);
}

async function ensureServerRunning() {
  const initialHealth = await getHealth();

  if (isServerUp(initialHealth)) {
    console.log('Next.js server already running.\n');
    return { startedByScript: false, process: null };
  }

  console.log('Starting dev server...');
  const devProcess = spawn('npm', ['run', 'dev'], {
    shell: true,
    stdio: 'ignore',
    detached: false,
  });

  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const health = await getHealth();
    if (isServerUp(health)) {
      console.log('Dev server ready.\n');
      return { startedByScript: true, process: devProcess };
    }
    await sleep(POLL_INTERVAL_MS);
  }

  devProcess.kill();
  throw new Error(
    `Next.js dev server did not respond within ${HEALTH_TIMEOUT_MS}ms.\n` +
      'Try manually: npm run dev'
  );
}

function cleanup(devProcess, startedByScript) {
  if (startedByScript && devProcess && !devProcess.killed) {
    devProcess.kill();
    console.log('\nStopped dev server started by test script.');
  }
}

function assertNoSensitiveFields(body) {
  const json = JSON.stringify(body);
  assert(!json.includes('passwordHash'), 'response must not contain passwordHash');
  assert(!json.includes('refreshTokens'), 'response must not contain refreshTokens');
  assert(!body.refreshToken, 'response must not contain refreshToken in JSON body');
}

async function runTests() {
  let loginCookie = null;
  let loginAccessToken = null;
  let rotatedCookie = null;
  let firstRefreshToken = null;
  let secondRefreshToken = null;
  const uniqueEmail = `test-auth-${Date.now()}@example.com`;

  await test('health returns connected', async () => {
    const { status, data } = await api('/api/health');
    assert(status === 200, `expected 200, got ${status}`);
    assert(data?.database === 'connected', `expected connected, got ${data?.database}`);
  });

  await test('login returns accessToken and refresh cookie', async () => {
    const { status, data, response } = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'user001@example.com', password: 'password123' },
    });
    assert(status === 200, `expected 200, got ${status}`);
    assert(data?.accessToken, 'missing accessToken');
    assert(Array.isArray(data?.user?.permissions), 'user.permissions should be an array');
    assert(data?.user?.role?.name, 'user.role.name should be present');
    loginCookie = parseRefreshCookie(response);
    loginAccessToken = data.accessToken;
    assert(loginCookie, 'missing refreshToken Set-Cookie');
    assertNoSensitiveFields(data);
  });

  await test('login fails with wrong password', async () => {
    const { status } = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'user001@example.com', password: 'wrongpassword' },
    });
    assert(status === 401, `expected 401, got ${status}`);
  });

  await test('login fails with missing fields', async () => {
    const { status } = await api('/api/auth/login', {
      method: 'POST',
      body: {},
    });
    assert(status === 400, `expected 400, got ${status}`);
  });

  await test('refresh fails without cookie', async () => {
    const { status } = await api('/api/auth/refresh', { method: 'POST' });
    assert(status === 401, `expected 401, got ${status}`);
  });

  await test('refresh returns new accessToken with valid cookie', async () => {
    assert(loginCookie, 'login cookie required from prior test');
    const { status, data, response } = await api('/api/auth/refresh', {
      method: 'POST',
      cookie: loginCookie,
    });
    assert(status === 200, `expected 200, got ${status}`);
    assert(data?.accessToken, 'missing accessToken');
    firstRefreshToken = data.accessToken;
    rotatedCookie = parseRefreshCookie(response);
    assert(rotatedCookie, 'missing rotated refresh cookie');
    assertNoSensitiveFields(data);
  });

  await test('refresh rotates token (new accessToken issued)', async () => {
    assert(rotatedCookie, 'rotated cookie required from prior test');
    const { status, data } = await api('/api/auth/refresh', {
      method: 'POST',
      cookie: rotatedCookie,
    });
    assert(status === 200, `expected 200, got ${status}`);
    assert(data?.accessToken, 'missing accessToken');
    secondRefreshToken = data.accessToken;
    assert(secondRefreshToken !== firstRefreshToken, 'accessToken should change after rotation');
  });

  await test('register creates user with accessToken and cookie', async () => {
    const { status, data, response } = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Auth Test User',
        email: uniqueEmail,
        password: 'password123',
      },
    });
    assert(status === 201, `expected 201, got ${status}`);
    assert(data?.accessToken, 'missing accessToken');
    assert(data?.user?.role?.name === 'USER', 'default role should be USER');
    assert(parseRefreshCookie(response), 'missing refresh cookie');
    assertNoSensitiveFields(data);
  });

  await test('register fails with duplicate email', async () => {
    const { status } = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Duplicate User',
        email: uniqueEmail,
        password: 'password123',
      },
    });
    assert(status === 409, `expected 409, got ${status}`);
  });

  await test('register fails with short password', async () => {
    const { status } = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Short Pass',
        email: `short-${Date.now()}@example.com`,
        password: 'short',
      },
    });
    assert(status === 400, `expected 400, got ${status}`);
  });

  let logoutCookie = null;

  await test('logout clears session', async () => {
    const { status, data, response } = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'user002@example.com', password: 'password123' },
    });
    assert(status === 200, `expected 200, got ${status}`);
    logoutCookie = parseRefreshCookie(response);

    const logout = await api('/api/auth/logout', {
      method: 'POST',
      cookie: logoutCookie,
    });
    assert(logout.status === 200, `expected 200, got ${logout.status}`);
    assert(logout.data?.message === 'Logged out', 'unexpected logout message');
  });

  await test('refresh fails after logout', async () => {
    assert(logoutCookie, 'logout cookie required from prior test');
    const { status } = await api('/api/auth/refresh', {
      method: 'POST',
      cookie: logoutCookie,
    });
    assert(status === 401, `expected 401, got ${status}`);
  });

  await test('seeded login accessToken is a JWT string', async () => {
    assert(loginAccessToken, 'login accessToken required from prior test');
    assert(loginAccessToken.split('.').length === 3, 'accessToken should be a JWT');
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

    console.log('Running auth smoke tests...\n');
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
    cleanup(devProcess, startedByScript);
  }
}

main();
