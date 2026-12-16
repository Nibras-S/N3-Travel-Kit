import { createHmac, timingSafeEqual } from 'node:crypto';

export const TEST_USER_EMAIL = 'testuser@gmail.com';
export const TEST_USER_PASSWORD = 'testuser@123';
export const TEST_USER_ID = 'user_test_local';
export const TEST_ORG_ID = 'org_test_local';
export const TEST_ORG_NAME = 'Test Travel Workspace';
export const TEST_TOKEN_PREFIX = 'test_';

export function isTestAuthEnabled(env = process.env) {
  if (env.ENABLE_TEST_AUTH === 'true') return true;
  if (env.ENABLE_TEST_AUTH === 'false') return false;
  return env.NODE_ENV !== 'production';
}

function signingSecret(env = process.env) {
  return env.TEST_AUTH_SECRET || env.CLERK_SECRET_KEY || 'n3-travel-kit-local-test-auth';
}

export function createTestToken(env = process.env) {
  const payload = Buffer.from(JSON.stringify({
    userId: TEST_USER_ID,
    orgId: TEST_ORG_ID,
    orgRole: 'org:admin',
    email: TEST_USER_EMAIL,
  })).toString('base64url');
  const sig = createHmac('sha256', signingSecret(env)).update(payload).digest('base64url');
  return `${TEST_TOKEN_PREFIX}${payload}.${sig}`;
}

export function verifyTestToken(token, env = process.env) {
  if (!isTestAuthEnabled(env) || typeof token !== 'string' || !token.startsWith(TEST_TOKEN_PREFIX)) {
    return null;
  }
  const rest = token.slice(TEST_TOKEN_PREFIX.length);
  const dot = rest.indexOf('.');
  if (dot <= 0) return null;
  const payload = rest.slice(0, dot);
  const sig = rest.slice(dot + 1);
  const expected = createHmac('sha256', signingSecret(env)).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (parsed.userId !== TEST_USER_ID || parsed.orgId !== TEST_ORG_ID) return null;
    return { userId: parsed.userId, orgId: parsed.orgId, orgRole: parsed.orgRole || 'org:admin' };
  } catch {
    return null;
  }
}

export function testClerkUser() {
  return {
    id: TEST_USER_ID,
    firstName: 'Test',
    lastName: 'User',
    username: 'testuser',
    primaryEmailAddressId: 'email_test_local',
    emailAddresses: [{ id: 'email_test_local', emailAddress: TEST_USER_EMAIL }],
  };
}

export function testTenantIdentity() {
  return {
    name: TEST_ORG_NAME,
    memberCount: 1,
    members: [{
      userId: TEST_USER_ID,
      name: 'Test User',
      identifier: TEST_USER_EMAIL,
      role: 'org:admin',
    }],
  };
}
