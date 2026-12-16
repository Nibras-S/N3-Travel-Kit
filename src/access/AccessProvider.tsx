import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Alert, Button, Center, Loader, Stack, Title } from '@mantine/core';
import { PlatformAccessContext, type PlatformAccess } from './context';
import { AppUserButton } from '../tenant/appAuth';
import { useAppAuth } from '../tenant/appAuthContext';

export function AccessProvider({ children }: { children: ReactNode }) {
  const { getToken, userId, orgId } = useAppAuth();
  const cacheKey = userId ? `n3_platform_access:${userId}:${orgId || ''}` : '';
  const [access, setAccess] = useState<PlatformAccess | null>(() => {
    if (!cacheKey) return null;
    try {
      const raw = window.localStorage.getItem(cacheKey);
      return raw ? (JSON.parse(raw) as PlatformAccess) : null;
    } catch {
      return null;
    }
  });
  const [error, setError] = useState('');
  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    const token = await getToken();
    if (!token) throw new Error('Please sign in again.');
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(`/api${path}`, { ...init, headers, cache: 'no-store' });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      if (typeof body.code === 'string' && body.code.startsWith('ACCESS_')) {
        setAccess((current) => current ? { ...current, allowed: false, status: body.code.replace('ACCESS_', '').toLowerCase() as PlatformAccess['status'] } : current);
      }
      throw new Error(body.error || `Request failed (HTTP ${response.status}). Please try again or contact the platform administrator.`);
    }
    return response;
  }, [getToken]);
  const refreshAccess = useCallback(async () => {
    const result = await (await request('/access')).json() as PlatformAccess;
    setAccess(result);
    if (cacheKey) {
      try {
        window.localStorage.setItem(cacheKey, JSON.stringify(result));
      } catch {
        // Ignore storage quota errors.
      }
    }
    setError('');
  }, [request, cacheKey]);
  useEffect(() => {
    const refresh = () => {
      void refreshAccess().catch((e: Error) => {
        setAccess((current) => {
          if (!current) setError(e.message);
          return current;
        });
      });
    };
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [refreshAccess]);
  if (error) return <Center mih="100vh"><Stack maw={480} p="xl"><Title order={2}>Unable to verify access</Title><Alert color="red">{error}</Alert><Button onClick={() => void refreshAccess().catch((e: Error) => setError(e.message))}>Try again</Button><AppUserButton /></Stack></Center>;
  if (!access) return <Center mih="100vh"><Loader /></Center>;
  return <PlatformAccessContext.Provider value={{ access, request, refreshAccess }}>{children}</PlatformAccessContext.Provider>;
}
