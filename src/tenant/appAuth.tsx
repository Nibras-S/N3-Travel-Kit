import { OrganizationSwitcher, UserButton } from '@clerk/react';
import { Badge, Button, Group } from '@mantine/core';
import { useAppAuth } from './appAuthContext';

export function AppUserButton() {
  const { isTestSession, signOutTest } = useAppAuth();
  if (isTestSession) {
    return (
      <Group gap="xs">
        <Badge variant="light" color="teal" size="sm">Test User</Badge>
        <Button variant="subtle" color="gray" size="xs" onClick={signOutTest}>
          Sign out
        </Button>
      </Group>
    );
  }
  return <UserButton />;
}

export function AppOrgSwitcher(props: {
  hidePersonal?: boolean;
  afterSelectOrganizationUrl?: string;
  afterCreateOrganizationUrl?: string;
}) {
  const { isTestSession, orgName } = useAppAuth();
  if (isTestSession) {
    return orgName ? <Badge variant="outline" color="blue" size="sm">{orgName}</Badge> : null;
  }
  return <OrganizationSwitcher {...props} />;
}
