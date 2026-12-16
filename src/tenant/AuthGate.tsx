import { useState, type ReactNode } from 'react';
import { ClerkProvider, CreateOrganization, SignIn, useAuth, useOrganization } from '@clerk/react';
import {
  Alert,
  Button,
  Center,
  Group,
  Image,
  Loader,
  Paper,
  PasswordInput,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { TenantProvider } from './TenantProvider';
import { AccessProvider } from '../access/AccessProvider';
import { AccessGate } from '../access/AccessGate';
import { usePlatformAccess } from '../access/context';
import { AppOrgSwitcher, AppUserButton } from './appAuth';
import {
  AppAuthContext,
  clearTestSession,
  loadTestSession,
  saveTestSession,
  TEST_AUTH_ENABLED,
  type TestAuthSession,
  useAppAuth,
} from './appAuthContext';

function WorkspaceGate({ children }: { children: ReactNode }) {
  const { orgId, userId } = useAppAuth();
  const { access } = usePlatformAccess();
  if (!orgId) {
    return (
      <Center mih="100vh">
        <Stack align="center" p="xl">
          <Title order={2}>Your travel workspace</Title>
          <Text>Select a business or create one to get started.</Text>
          <Group>
            <AppOrgSwitcher hidePersonal />
            <AppUserButton />
          </Group>
          {access.isSuperadmin && (
            <Button variant="light" onClick={() => { window.location.hash = '#/admin'; }}>
              Platform administration
            </Button>
          )}
          <CreateOrganization routing="hash" afterCreateOrganizationUrl="/" />
        </Stack>
      </Center>
    );
  }
  return <TenantProvider key={`${userId}:${orgId}`}>{children}</TenantProvider>;
}

function TestSignInCard({ onSignedIn }: { onSignedIn: (session: TestAuthSession) => void }) {
  const [email, setEmail] = useState('testuser@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/test-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.error || `Sign-in failed (HTTP ${response.status}).`);
      }
      saveTestSession(body as TestAuthSession);
      onSignedIn(body as TestAuthSession);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Paper withBorder radius="md" p="lg" w={380} maw="92vw">
      <form onSubmit={(e) => { e.preventDefault(); void handleSubmit(); }}>
        <Stack gap="sm">
          <Title order={4}>Demo User Sign In</Title>
          <Text size="xs" c="dimmed">
            Sign in with the demo credentials to preview N3 TravelKit.
          </Text>
          {error && <Alert color="red">{error}</Alert>}
          <TextInput
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
            placeholder="testuser@gmail.com"
          />
          <PasswordInput
            label="Password"
            required
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            placeholder="Enter password"
          />
          <Button type="submit" loading={busy} fullWidth>
            Sign in
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}

function ClerkAuthBridge({
  children,
  onTestSignedIn,
}: {
  children: ReactNode;
  onTestSignedIn: (session: TestAuthSession) => void;
}) {
  const { isLoaded, isSignedIn, userId, orgId, orgRole, getToken } = useAuth();
  const { organization } = useOrganization();
  const [authMode, setAuthMode] = useState<'demo' | 'other'>('demo');

  return (
    <AppAuthContext.Provider
      value={{
        isLoaded,
        isSignedIn: Boolean(isSignedIn),
        userId,
        orgId,
        orgRole,
        orgName: organization?.name,
        isTestSession: false,
        getToken,
      }}
    >
      {!isLoaded ? (
        <Center mih="100vh"><Loader /></Center>
      ) : !isSignedIn ? (
        <Center mih="100vh">
          <Stack align="center" p="xl" gap="md">
            <Image src="/N3TravelKit.png" alt="N3 Travel Kit" w={180} />
            {TEST_AUTH_ENABLED ? (
              <>
                <SegmentedControl
                  value={authMode}
                  onChange={(value) => setAuthMode(value as 'demo' | 'other')}
                  data={[
                    { label: 'Demo User', value: 'demo' },
                    { label: 'Other Account', value: 'other' },
                  ]}
                  w={380}
                  maw="92vw"
                />
                {authMode === 'demo' ? (
                  <TestSignInCard onSignedIn={onTestSignedIn} />
                ) : (
                  <SignIn routing="hash" />
                )}
              </>
            ) : (
              <SignIn routing="hash" />
            )}
          </Stack>
        </Center>
      ) : (
        <AccessProvider key={`${userId}:${orgId || ''}`}>
          <AccessGate>
            <WorkspaceGate>{children}</WorkspaceGate>
          </AccessGate>
        </AccessProvider>
      )}
    </AppAuthContext.Provider>
  );
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [testSession, setTestSession] = useState<TestAuthSession | null>(() => loadTestSession());
  const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

  if (testSession && TEST_AUTH_ENABLED) {
    const signOutTest = () => {
      clearTestSession();
      setTestSession(null);
    };
    return (
      <AppAuthContext.Provider
        value={{
          isLoaded: true,
          isSignedIn: true,
          userId: testSession.user.userId,
          orgId: testSession.user.orgId,
          orgRole: testSession.user.orgRole,
          orgName: testSession.user.orgName,
          isTestSession: true,
          getToken: async () => testSession.token,
          signOutTest,
        }}
      >
        <AccessProvider key={`${testSession.user.userId}:${testSession.user.orgId}`}>
          <AccessGate>
            <WorkspaceGate>{children}</WorkspaceGate>
          </AccessGate>
        </AccessProvider>
      </AppAuthContext.Provider>
    );
  }

  if (!key) {
    if (TEST_AUTH_ENABLED) {
      return (
        <Center mih="100vh">
          <Stack align="center" p="xl" gap="lg">
            <Image src="/N3TravelKit.png" alt="N3 Travel Kit" w={180} />
            <TestSignInCard onSignedIn={setTestSession} />
          </Stack>
        </Center>
      );
    }
    return (
      <Center mih="100vh">
        <Stack maw={520} p="xl">
          <Image src="/N3TravelKit.png" alt="N3 Travel Kit" w={180} />
          <Title order={2}>Workspace setup required</Title>
          <Alert>Authentication is not configured yet. Follow the project README to connect Clerk and Neon.</Alert>
        </Stack>
      </Center>
    );
  }

  return (
    <ClerkProvider publishableKey={key}>
      <ClerkAuthBridge onTestSignedIn={setTestSession}>{children}</ClerkAuthBridge>
    </ClerkProvider>
  );
}
