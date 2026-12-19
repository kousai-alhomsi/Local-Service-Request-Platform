import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverFile = fileURLToPath(new URL('../../server/index.js', import.meta.url));

async function startServer(dbPath) {
  const child = spawn(process.execPath, [serverFile], {
    env: { ...process.env, NODE_ENV: 'test', HOST: '127.0.0.1', PORT: '0', WASLA_DB_PATH: dbPath },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const closed = new Promise((resolve) => child.once('close', resolve));
  let output = '';
  let errors = '';
  child.stderr.on('data', (chunk) => { errors += chunk; });

  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Server did not start: ${errors}`)), 30_000);
    const finish = (error, base) => {
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(base);
    };
    child.once('error', (error) => finish(error));
    child.once('close', (code) => finish(new Error(`Server exited (${code}): ${errors}`)));
    child.stdout.on('data', (chunk) => {
      output += chunk;
      const match = output.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (match) finish(null, match[0]);
    });
  });

  try {
    const base = await ready;
    return {
      base,
      async stop() {
        if (child.exitCode === null && child.signalCode === null) child.kill();
        await closed;
      },
    };
  } catch (error) {
    child.kill();
    await closed;
    throw error;
  }
}

async function json(base, path, { method = 'GET', body, cookie } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(cookie && { Cookie: cookie }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  return {
    status: response.status,
    body: await response.json(),
    cookie: response.headers.getSetCookie()[0]?.split(';')[0],
  };
}

async function login(base, email) {
  const result = await json(base, '/api/auth/login', {
    method: 'POST', body: { email, password: 'WaslaDemo2026!' },
  });
  assert.equal(result.status, 200);
  return result;
}

test('a service request progresses and persists after restart', { timeout: 90_000 }, async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'wasla-ci-'));
  const dbPath = join(directory, 'test.sqlite');
  let app;
  t.after(async () => {
    if (app) await app.stop();
    await rm(directory, { recursive: true, force: true });
  });

  app = await startServer(dbPath);
  const health = await json(app.base, '/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { status: 'ok' });

  const student = await login(app.base, 'student@wasla.local');
  const provider = await login(app.base, 'print@wasla.local');
  const offer = student.body.workspace.offers.find((item) => item.providerId === provider.body.user.id);
  assert.ok(offer, 'the seeded provider has an offer');

  const created = await json(app.base, '/api/requests', {
    method: 'POST', cookie: student.cookie,
    body: { offerId: offer.id, note: 'أحتاج إلى تنسيق التقرير للمقرر الجامعي.' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.request.status, 'pending');
  const requestId = created.body.request.id;

  for (const status of ['accepted', 'progress', 'completed']) {
    const updated = await json(app.base, `/api/requests/${requestId}/status`, {
      method: 'PATCH', cookie: provider.cookie, body: { status },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.request.status, status);
  }

  await app.stop();
  app = undefined;
  app = await startServer(dbPath);
  const restored = await login(app.base, 'student@wasla.local');
  const request = restored.body.workspace.requests.find((item) => item.id === requestId);
  assert.equal(request?.status, 'completed');
});
