import { usePlatformAccess } from "../access/context";
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Button, Center, Group, Loader, Stack, Text, Title } from '@mantine/core';
import { TenantContext } from './context';
import { emptyBranding, type TenantBranding } from './types';
import TenantSettings from './TenantSettings';
import { NavigationContext } from '../NavigationContext';
import { AppOrgSwitcher, AppUserButton } from './appAuth';
import { useAppAuth } from './appAuthContext';

function readImage(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to load the business logo.'));
    reader.readAsDataURL(blob);
  });
}

interface CachedTenantState {
  branding: TenantBranding;
  needsSetup: boolean;
}

function readCachedTenant(cacheKey: string): CachedTenantState | null {
  if (!cacheKey) return null;
  try {
    const raw = window.localStorage.getItem(cacheKey);
    return raw ? (JSON.parse(raw) as CachedTenantState) : null;
  } catch {
    return null;
  }
}

export function TenantProvider({ children }: { children: ReactNode }) {
  const { orgId, userId, orgRole, orgName } = useAppAuth();
  const { request: platformRequest } = usePlatformAccess();
  const cacheKey = userId && orgId ? `n3_tenant_branding:${userId}:${orgId}` : '';
  const initialCache = readCachedTenant(cacheKey);
  // The gate keys this component by organization AND user; switching unmounts all drafts.
  const [branding, setBranding] = useState<TenantBranding | null>(initialCache?.branding || null);
  const prevJsonRef = useRef(initialCache?.branding ? JSON.stringify(initialCache.branding) : '');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [needsSetup, setNeedsSetup] = useState(initialCache?.needsSetup || false);
  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set('X-Tenant-ID', orgId || '');
    const response = await platformRequest(path, { ...init, headers });
    return response;
  }, [platformRequest, orgId]);
  const refresh = useCallback(async () => {
    const logoPromise = request('/tenant/logo')
      .then((res) => res.blob())
      .then(readImage)
      .catch(() => '');
    const result = await (await request('/tenant')).json() as { branding: Omit<TenantBranding, 'logoUrl'> | null };
    const nextNeedsSetup = !result.branding;
    const next: TenantBranding = { ...emptyBranding(orgName || 'Your business'), ...result.branding };
    setNeedsSetup(nextNeedsSetup);
    setBranding((prev) => ({ ...next, logoUrl: next.hasLogo ? (prev?.logoUrl || '') : '' }));
    setError('');

    const logoUrl = next.hasLogo ? await logoPromise : '';
    const finalBranding: TenantBranding = { ...next, logoUrl };
    const nextJson = JSON.stringify(finalBranding);
    const changed = prevJsonRef.current !== '' && prevJsonRef.current !== nextJson;
    prevJsonRef.current = nextJson;
    setBranding(finalBranding);
    if (changed) setRevision((value) => value + 1);
    if (cacheKey) {
      try {
        window.localStorage.setItem(cacheKey, JSON.stringify({ branding: finalBranding, needsSetup: nextNeedsSetup }));
      } catch {
        // Ignore storage quota errors.
      }
    }
  }, [request, orgName, cacheKey]);
  useEffect(() => {
    void refresh().catch((e: Error) => {
      setBranding((current) => {
        if (!current) setError(e.message);
        return current;
      });
    });
  }, [refresh]);
  if (error) return <Center mih="100vh"><Stack maw={520} p="xl"><Title order={2}>Workspace unavailable</Title><Alert color="red">{error}</Alert><Group><AppOrgSwitcher hidePersonal /><AppUserButton /></Group><Button onClick={() => void refresh().catch((e: Error) => setError(e.message))}>Try again</Button></Stack></Center>;
  if (!branding || !orgId || !userId) return <Center mih="100vh"><Stack align="center"><Loader /><Text>Loading your workspace…</Text></Stack></Center>;
  return <TenantContext.Provider value={{ tenantId: orgId, revision, userId, branding, isAdmin: orgRole === 'org:admin', request, refresh }}>{needsSetup ? <NavigationContext.Provider value={{ navigateHome: () => { window.location.hash = '#/'; }, navigate: (path) => { window.location.hash = `#/${path}`; } }}><TenantSettings onboarding /></NavigationContext.Provider> : children}</TenantContext.Provider>;
}
