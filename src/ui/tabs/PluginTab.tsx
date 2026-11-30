import { Box, Button, Columns } from '@spooder/webui-component-library';
import React, { useState } from 'react';
import { PluginProvider, usePluginContext } from './pluginTab/context/PluginTabFormContext';
import RefreshAllPluginsButton from './pluginTab/input/RefreshAllPluginsButton';
import PluginList from './pluginTab/PluginList';
import { Footer } from '../app/Footer';
import { faPlusCircle, faFileImport, faDownload, faStore } from '@fortawesome/free-solid-svg-icons';
import CreatePluginModal from './pluginTab/input/CreatePluginModal';
import InstallPluginModal from './pluginTab/input/InstallPluginModal';
import CreatePluginFormContextProvider from './pluginTab/context/CreatePluginFormContext';
import ExportPluginModal from './pluginTab/input/ExportPluginModal';
import StoreModal from '../common/store/StoreModal';
import MissingPermissions from './pluginTab/MissingPermissions';

export default function PluginTab() {
  const [createPluginOpen, setCreatePluginOpen] = useState(false);
  const [installPluginOpen, setInstallPluginOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  return (
    <PluginProvider>
      <CreatePluginFormContextProvider>
        <CreatePluginModal isOpen={createPluginOpen} setIsOpen={setCreatePluginOpen} />
      </CreatePluginFormContextProvider>
      <InstallPluginModal isOpen={installPluginOpen} setIsOpen={setInstallPluginOpen} />
      <PluginStoreModals isOpen={storeOpen} onClose={() => setStoreOpen(false)} />
      <ExportPluginModal />
      <Box flexFlow='column' width='100%' marginBottom='var(--footer-height)'>
        <MissingPermissions />
        <PluginList />
      </Box>
      <Footer showFooter>
        <Button
          label='Create'
          onClick={() => setCreatePluginOpen(!createPluginOpen)}
          icon={faPlusCircle}
        />
        <Button
          label='Install'
          icon={faDownload}
          onClick={() => {
            setInstallPluginOpen(!installPluginOpen);
          }}
        />
        <Button label='Store' icon={faStore} onClick={() => setStoreOpen(!storeOpen)} />
        <RefreshAllPluginsButton />
      </Footer>
    </PluginProvider>
  );
}

// Its own component so it can read the plugin context the tab provides, to reload the list
// when something is installed or removed from the store.
function PluginStoreModals({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { reloadPlugins } = usePluginContext();
  return (
    <StoreModal
      kind='plugin'
      isOpen={isOpen}
      onClose={onClose}
      // Plugins load without a restart.
      onRestartNeeded={() => {}}
      onChanged={() => reloadPlugins()}
    />
  );
}
