import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from './app.mjs';
import {
  TEST_ORG_ID,
  TEST_USER_EMAIL,
  TEST_USER_ID,
  TEST_USER_PASSWORD,
} from './testAuth.mjs';

test('test-user login issues a working session token when test auth is enabled', async (t) => {
  const users = new Map();
  const tenants = new Map();
  const app = createApp({
    testAuthEnabled: true,
    platformAdminIds: new Set(),
    sqlClient: async (strings, ...values) => {
      const statement = strings.join('?');
      if (statement.startsWith('SELECT * FROM platform_users')) {
        return users.has(values[0]) ? [users.get(values[0])] : [];
      }
      if (statement.startsWith('INSERT INTO platform_users')) {
        const [id, email, name, status, planName] = values;
        const row = { clerk_user_id: id, email, display_name: name, status, plan_name: planName, expires_at: null };
        users.set(id, row);
        return [row];
      }
      if (statement.startsWith('INSERT INTO platform_tenants')) {
        if (!tenants.has(values[0])) tenants.set(values[0], { status: 'active' });
        return [tenants.get(values[0])];
      }
      if (statement.includes('FROM platform_tenants')) {
        return tenants.has(values[0]) ? [tenants.get(values[0])] : [];
      }
      if (statement.includes('FROM platform_users')) {
        return users.has(values[0]) ? [users.get(values[0])] : [];
      }
      if (statement.startsWith('SELECT * FROM tenant_branding')) {
        return [];
      }
      return [];
    },
  });

  const server = app.listen(0);
  t.after(() => server.close());
  await once(server, 'listening');
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const badLogin = await fetch(`${base}/api/test-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: TEST_USER_EMAIL, password: 'wrong' }),
  });
  assert.equal(badLogin.status, 401);

  const login = await fetch(`${base}/api/test-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: TEST_USER_EMAIL, password: TEST_USER_PASSWORD }),
  });
  assert.equal(login.status, 200);
  const { token, user } = await login.json();
  assert.equal(user.userId, TEST_USER_ID);
  assert.equal(user.orgId, TEST_ORG_ID);
  assert.equal(user.email, TEST_USER_EMAIL);

  const access = await fetch(`${base}/api/access`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(access.status, 200);
  const accessBody = await access.json();
  assert.equal(accessBody.allowed, true);
  assert.equal(accessBody.planName, 'Pro');
  assert.equal(accessBody.email, TEST_USER_EMAIL);

  const tenant = await fetch(`${base}/api/tenant`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': TEST_ORG_ID },
  });
  assert.equal(tenant.status, 200);
  assert.deepEqual(await tenant.json(), { branding: null });
});

test('test-user login is disabled when testAuthEnabled is false', async (t) => {
  const app = createApp({
    testAuthEnabled: false,
    authMiddleware: (_req, _res, next) => next(),
    readAuth: () => ({}),
  });
  const server = app.listen(0);
  t.after(() => server.close());
  await once(server, 'listening');
  const { port } = server.address();

  const res = await fetch(`http://127.0.0.1:${port}/api/test-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: TEST_USER_EMAIL, password: TEST_USER_PASSWORD }),
  });
  assert.equal(res.status, 401);
});
