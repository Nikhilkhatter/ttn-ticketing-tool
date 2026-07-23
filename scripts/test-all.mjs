import { spawn } from 'child_process';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { loadEnvFile } from './lib/load-env.mjs';

const DOCKER_CONTAINER = process.env.DOCKER_MONGO_CONTAINER || 'ticketing-mongo';
loadEnvFile();

// Dedicated test port — do not use TEST_BASE_URL from .env.local for orchestration
const TEST_PORT = process.env.TEST_ALL_PORT || '3099';
const SERVER_URL = `http://localhost:${TEST_PORT}`;
const HEALTH_TIMEOUT_MS = Number(process.env.HEALTH_TIMEOUT_MS || 90000);
const FETCH_TIMEOUT_MS = Number(process.env.FETCH_TIMEOUT_MS || 5000);
const SKIP_SEED = process.env.SKIP_SEED === 'true';
const REUSE_SERVER = process.env.REUSE_SERVER === 'true';

function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

function run(command, args, env = process.env) {
  return new Promise((resolveRun, reject) => {
    const proc = spawn(command, args, { shell: true, stdio: 'inherit', env });
    proc.on('close', (code) => {
      if (code === 0) {
        resolveRun();
      } else {
        reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`));
      }
    });
    proc.on('error', reject);
  });
}

async function fetchHealth(baseUrl) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/api/health`, { signal: controller.signal });
    const data = await response.json();
    return { ok: response.ok, data };
  } catch {
    return { ok: false, data: null };
  } finally {
    clearTimeout(timeout);
  }
}

async function isServerHealthy(baseUrl) {
  const { ok, data } = await fetchHealth(baseUrl);
  return ok && data?.database === 'connected';
}

async function ensureDocker() {
  console.log('\n==> MongoDB');

  try {
    await run('docker', ['start', DOCKER_CONTAINER]);
    console.log(`Started container: ${DOCKER_CONTAINER}`);
  } catch {
    console.log(`Creating container: ${DOCKER_CONTAINER}`);
    await run('docker', [
      'run',
      '-d',
      '--name',
      DOCKER_CONTAINER,
      '-p',
      '27017:27017',
      'mongo',
    ]);
  }

  await sleep(3000);
}

async function ensureServer() {
  console.log('\n==> Next.js');

  if (REUSE_SERVER && (await isServerHealthy(SERVER_URL))) {
    console.log(`Reusing server at ${SERVER_URL} (REUSE_SERVER=true)`);
    return { baseUrl: SERVER_URL, proc: null, startedByScript: false };
  }

  console.log(`Starting dev server on port ${TEST_PORT}...`);
  const proc = spawn('npm', ['run', 'dev', '--', '-p', TEST_PORT], {
    shell: true,
    stdio: 'ignore',
  });

  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await isServerHealthy(SERVER_URL)) {
      console.log(`Server ready at ${SERVER_URL}`);
      return { baseUrl: SERVER_URL, proc, startedByScript: true };
    }
    await sleep(1000);
  }

  proc.kill();
  throw new Error(
    `Dev server did not become healthy within ${HEALTH_TIMEOUT_MS}ms on port ${TEST_PORT}.`
  );
}

function cleanupServer(proc, startedByScript) {
  if (startedByScript && proc && !proc.killed) {
    proc.kill();
    console.log('\nStopped dev server started by test-all.');
  }
}

async function main() {
  const envPath = resolve(process.cwd(), '.env.local');
  if (!existsSync(envPath)) {
    console.error('Missing .env.local — copy .env.example and configure secrets first.');
    process.exit(1);
  }

  loadEnvFile();

  console.log('=== Ticketing App — Full Test Run ===');

  let devProcess = null;
  let startedByScript = false;

  try {
    await ensureDocker();

    if (!SKIP_SEED) {
      console.log('\n==> Resetting users (fresh passwords for test run)');
      await run('node', ['scripts/reset-users.mjs']);

      console.log('\n==> Seeding database');
      await run('npm', ['run', 'db:seed']);
    } else {
      console.log('\n==> Skipping seed (SKIP_SEED=true)');
    }

    const server = await ensureServer();
    devProcess = server.proc;
    startedByScript = server.startedByScript;

    const testEnv = { ...process.env, TEST_BASE_URL: server.baseUrl };

    console.log(`\n==> Auth tests (${server.baseUrl})`);
    await run('npm', ['run', 'test:auth'], testEnv);

    console.log(`\n==> RBAC tests (${server.baseUrl})`);
    await run('npm', ['run', 'test:rbac'], testEnv);

    console.log(`\n==> Comment tests (${server.baseUrl})`);
    await run('npm', ['run', 'test:comments'], testEnv);

    console.log(`\n==> Jest tests (${server.baseUrl})`);
    await run('npm', ['test'], testEnv);

    console.log('\n=== All tests completed successfully ===');
  } catch (error) {
    console.error(`\nFatal: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  } finally {
    cleanupServer(devProcess, startedByScript);
  }
}

main();
