import { Stack, TypeFace } from '@spooder/webui-component-library';
import React from 'react';
import { useGetMissingPermissionsQuery, useGetPluginsQuery } from '../../../app/api/pluginSlice';

/** Warns when something installed needs a permission the account has not granted. */
export default function MissingPermissions() {
  const { data: plugins } = useGetPluginsQuery(null);
  // Changes when a plugin is installed, updated or removed, which is when to ask again.
  const pluginKey = Object.entries((plugins ?? {}) as Record<string, any>)
    .map(([name, p]) => `${name}@${p.version}:${p.status}`)
    .join(',');
  const { data } = useGetMissingPermissionsQuery(pluginKey, {
    skip: !plugins,
    refetchOnMountOrArgChange: true,
  });

  if (!data?.missing?.length) {
    return null;
  }

  return (
    <Stack spacing='small' padding='medium'>
      <TypeFace fontSize='large'>⚠ Permissions needed</TypeFace>
      {data.missing.map((m) => (
        <TypeFace key={`${m.provider}-${m.account}-${m.scope}-${m.neededBy}`} fontSize='medium'>
          {m.neededBy}: {m.reason || m.scope} ({m.provider} {m.account} account, {m.scope})
        </TypeFace>
      ))}
      <TypeFace fontSize='medium'>
        Re-authorize that account on its module's tab to grant them.
      </TypeFace>
    </Stack>
  );
}
