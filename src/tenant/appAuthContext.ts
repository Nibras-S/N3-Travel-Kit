import { createContext, useContext } from 'react';

export const TEST_AUTH_ENABLED =
  import.meta.env.VITE_ENABLE_TEST_AUTH !== 'false' &&
  import.meta.env.VITE_DISABLE_TEST_AUTH !== 'true';

const STORAGE_KEY = 'n3_test_auth_session';

export interface TestAuthSession {
  token: string;
  user: {
    userId: string;
    orgId: string;
    orgName: string;
    orgRole: string;
    email: string;
    name: string;
  };
}

export interface AppAuthValue {
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null | undefined;
  orgId: string | null | undefined;
  orgRole: string | null | undefined;
  orgName: string | null | undefined;
  isTestSession: boolean;
  getToken: () => Promise<string | null>;
  signOutTest?: () => void;
}

export const AppAuthContext = createContext<AppAuthValue | null>(null);

export function useAppAuth(): AppAuthValue {
  const ctx = useContext(AppAuthContext);
  if (!ctx) {
    throw new Error('useAppAuth must be used inside AuthGate.');
  }
  return ctx;
}

export function loadTestSession(): TestAuthSession | null {
  if (!TEST_AUTH_ENABLED) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TestAuthSession;
    if (!parsed?.token || !parsed?.user?.userId || !parsed?.user?.orgId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveTestSession(session: TestAuthSession) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearTestSession() {
  window.localStorage.removeItem(STORAGE_KEY);
}
