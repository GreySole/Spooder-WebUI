import { Box, Button, Columns, Stack, TypeFace } from '@spooder/webui-component-library';
import React, { useState } from 'react';
import {
  RestartVia,
} from '../../app/api/registrySlice';
import { useModuleFailures } from '../../modules/useModules';
import { Border } from '@spooder/webui-component-library';
import StoreModal from '../common/store/StoreModal';
import InstalledModules from './modulesTab/InstalledModules';
import RestartNotice from './modulesTab/RestartNotice';

export default function ModulesTab() {
  const [storeOpen, setStoreOpen] = useState(false);
  // Held at this level rather than on the card: the card is about to be re-rendered by the
  // catalogue refetch, and the notice has to outlive that.
  const [pendingRestart, setPendingRestart] = useState<{ what: string; via: RestartVia } | null>(
    null,
  );
  // Modules that were served but could not be loaded. They have no tab of their own, so this
  // is the only place their failure can be seen.
  const failures = useModuleFailures();

  return (
    <Box padding="medium" width="100%">
      <Stack spacing="large" width="100%">
        <Columns spacing="small">
          <TypeFace fontSize="xlarge">Modules</TypeFace>
          <Button label='Module Store' onClick={() => setStoreOpen(true)} />
        </Columns>

        {failures.length > 0 && (
          <Border>
            <Box padding="small" width="100%">
              <Stack spacing="small" width="100%">
                <TypeFace fontSize="large">
                  {failures.length === 1
                    ? "A module didn't load"
                    : `${failures.length} modules didn't load`}
                </TypeFace>
                <TypeFace fontSize="medium">
                  Installed, but Spooder couldn't start them, so they have no tab. Usually this
                  means the module needs an update to match this version of Spooder.
                </TypeFace>
                {failures.map((f) => (
                  <TypeFace key={f.key} fontSize="medium">
                    {f.key} — {f.message}
                  </TypeFace>
                ))}
              </Stack>
            </Box>
          </Border>
        )}

        {pendingRestart && (
          <RestartNotice
            what={pendingRestart.what}
            via={pendingRestart.via}
            onDismiss={() => setPendingRestart(null)}
          />
        )}

        <InstalledModules />

        <StoreModal
          kind="module"
          isOpen={storeOpen}
          onClose={() => setStoreOpen(false)}
          onRestartNeeded={(what, via) => {
            setStoreOpen(false);
            setPendingRestart({ what, via });
          }}
        />
      </Stack>
    </Box>
  );
}
