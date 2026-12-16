import { usePlatformAccess } from "../access/context";
import { Box, Button, Group } from '@mantine/core';
import { useNavigation } from '../NavigationContext';
import { AppOrgSwitcher, AppUserButton } from './appAuth';
export function WorkspaceControls({ fullWidth = false }: { fullWidth?: boolean }) {
  const { access } = usePlatformAccess();
  const { navigate } = useNavigation();
  const controls = (
    <>
      {access.isSuperadmin && (
        <Button variant="light" color="violet" size="xs" onClick={() => { window.location.hash = "#/admin"; }}>
          Superadmin
        </Button>
      )}
      <Button variant="light" size="xs" onClick={() => navigate('settings')}>Business settings</Button>
      <AppOrgSwitcher hidePersonal afterSelectOrganizationUrl="/" afterCreateOrganizationUrl="/" />
    </>
  );

  if (fullWidth) {
    return (
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm" w="100%">
        <Group gap="sm" wrap="wrap" style={{ flex: 1, minWidth: 0 }}>
          {controls}
        </Group>
        <Box style={{ flexShrink: 0, marginLeft: 'auto' }}>
          <AppUserButton />
        </Box>
      </Group>
    );
  }

  return <Group gap="sm" wrap="wrap">{controls}<AppUserButton /></Group>;
}
