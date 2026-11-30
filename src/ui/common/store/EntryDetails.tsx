import { Box, Button, Columns, LinkButton, Stack, TypeFace, useToast } from '@spooder/webui-component-library';
import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  CatalogEntry,
  RestartVia,
  registryApi,
  useInstallEntryMutation,
  useUninstallEntryMutation,
} from '../../../app/api/registrySlice';
import { useDeletePluginMutation } from '../../../app/api/pluginSlice';
import { useGetModuleWidgetsQuery } from '../../../app/api/moduleSlice';
import { _setTab } from '../../../app/slice/navigationSlice';
import useNavigation from '../../../app/hooks/useNavigation';
import { unregisterModule } from '../../../modules/registry';

// What the install button offers, and why it might not.
function actionFor(entry: CatalogEntry): { label: string; enabled: boolean; note?: string } {
  if (entry.installed) {
    return { label: 'Installed', enabled: false };
  }
  if (!entry.compatible) {
    return { label: 'Unavailable', enabled: false, note: `Needs Spooder ${entry.spooder}` };
  }
  return {
    label: 'Install',
    enabled: true,
    note: entry.kind === 'module' ? 'Takes a minute to build, then needs a restart.' : undefined,
  };
}

// The pane beside the tile grid: everything about one entry, and the buttons that act on it.
// Modules and plugins share it - they differ in how they are removed, and modules also have
// widgets, a build step and a restart.
export default function EntryDetails({
  entry,
  onRestartNeeded,
  onChanged,
}: {
  entry: CatalogEntry;
  onRestartNeeded: (what: string, via: RestartVia) => void;
  // Something was installed or removed, so whatever lists installed plugins should reload.
  onChanged?: () => void;
}) {
  const [install, { isLoading }] = useInstallEntryMutation();
  const [uninstallModule, { isLoading: removingModule }] = useUninstallEntryMutation();
  const [deletePlugin, { isLoading: removingPlugin }] = useDeletePluginMutation();
  const { showSuccess, showError } = useToast();
  const { currentTab } = useNavigation();
  const dispatch = useDispatch();
  // Removing a plugin deletes its settings and files, so it takes a second click.
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  useEffect(() => setConfirmingRemove(false), [entry.id]);

  // A module only ships widgets once it's loaded, so there's nothing to look up before then.
  const { data: widgetsByModule } = useGetModuleWidgetsQuery(undefined, {
    skip: entry.kind !== 'module' || !entry.installed,
  });

  const action = actionFor(entry);
  const removing = removingModule || removingPlugin;
  const busy = isLoading || removing;
  const widgets = widgetsByModule?.[entry.id] ?? [];

  const onInstall = async () => {
    const result: any = await install({ id: entry.id });
    if (result?.error) {
      showError(result.error.data?.error ?? `Could not install ${entry.name}.`);
      return;
    }
    if (result.data?.restartRequired) {
      onRestartNeeded(entry.name, result.data.restartVia ?? 'manual');
      return;
    }
    showSuccess(`${entry.name} installed.`);
    onChanged?.();
  };

  const onRemove = async () => {
    if (entry.kind === 'plugin') {
      if (!confirmingRemove) {
        setConfirmingRemove(true);
        return;
      }
      const result: any = await deletePlugin(entry.localName ?? entry.id);
      setConfirmingRemove(false);
      if (result?.error || result?.data?.status === 'error') {
        showError(result?.data?.error ?? `Could not remove ${entry.name}.`);
        return;
      }
      // Plugins are deleted through the plugin API, which the catalogue knows nothing about,
      // so tell it its Installed flags are stale.
      dispatch(registryApi.util.invalidateTags(['Catalog']));
      showSuccess(`${entry.name} removed.`);
      onChanged?.();
      return;
    }

    const result: any = await uninstallModule({ id: entry.id });
    if (result?.error) {
      showError(result.error.data?.error ?? `Could not remove ${entry.name}.`);
      return;
    }
    // The backend is gone, but this page still has the module registered from when it loaded,
    // so its tab would sit there until a restart. Drop it now - and step off it first, or the
    // current tab points at a module that no longer renders anything.
    if (currentTab === entry.id) {
      dispatch(_setTab({ tab: 'modules', folder: undefined }));
    }
    unregisterModule(entry.id);
    onRestartNeeded(`${entry.name} (removed)`, result.data?.restartVia ?? 'manual');
  };

  return (
    <Stack spacing='medium' width='100%'>
      <TypeFace fontSize='xlarge'>{entry.name}</TypeFace>
      <TypeFace fontSize='medium'>{entry.summary}</TypeFace>

      <Columns spacing='small'>
        {entry.installed && entry.update?.available && !entry.development && (
          <Button
            label={isLoading ? (entry.kind === 'module' ? 'Building…' : 'Updating…') : `Update to ${entry.update.available}`}
            onClick={onInstall}
            disabled={busy}
          />
        )}
        {entry.installed ? (
          <Button
            label={
              removing ? 'Removing…' : confirmingRemove ? 'Click again to remove' : 'Remove'
            }
            onClick={onRemove}
            disabled={busy}
          />
        ) : (
          <Button
            label={isLoading ? (entry.kind === 'module' ? 'Building…' : 'Installing…') : action.label}
            onClick={onInstall}
            disabled={!action.enabled || busy || !!entry.conflict}
          />
        )}
        {confirmingRemove && <Button label='Cancel' onClick={() => setConfirmingRemove(false)} />}
      </Columns>
      {confirmingRemove && (
        <TypeFace fontSize='medium'>
          This deletes the plugin's files and its settings.
        </TypeFace>
      )}
      {entry.conflict && (
        <TypeFace fontSize='medium'>
          A different plugin named '{entry.localName}' from {entry.conflict} is already installed.
          Remove it to install this one.
        </TypeFace>
      )}
      {Object.entries(entry.permissions ?? {}).map(([provider, list]) => (
        <TypeFace key={provider} fontSize='medium'>
          Needs {provider} permissions:{' '}
          {list.map((p) => `${p.reason || p.scope} (${p.scope})`).join(', ')}
        </TypeFace>
      ))}
      {action.note && <TypeFace fontSize='medium'>{action.note}</TypeFace>}

      {entry.installed && entry.update?.installedVersion && (
        <TypeFace fontSize='medium'>Installed: {entry.update.installedVersion}</TypeFace>
      )}
      {entry.installed && entry.update?.available && (
        <TypeFace fontSize='medium'>
          Update available: {entry.update.installedVersion ?? 'unknown'} → {entry.update.available}.
          {entry.kind === 'module' ? ' Takes a minute to build, then needs a restart.' : ''}
        </TypeFace>
      )}
      {entry.installed && entry.update?.blocked && (
        <TypeFace fontSize='medium'>
          {entry.update.blocked.version} is out, but it needs Spooder {entry.update.blocked.requires}
          . Update Spooder to get it.
        </TypeFace>
      )}
      {entry.installed && entry.development && (
        <TypeFace fontSize='medium'>
          {entry.kind === 'module'
            ? "This module is a git checkout, so it's updated with git instead of from here."
            : "This plugin runs from source, so it's updated from its repository instead of from here."}
        </TypeFace>
      )}
      {entry.installed && entry.webuiInstalled === false && (
        <TypeFace fontSize='medium'>Installed, but its tab hasn't been downloaded yet.</TypeFace>
      )}

      <TypeFace fontSize='medium'>
        {entry.kind === 'plugin' ? `${entry.id} · ` : ''}{entry.author} · {entry.license} · from {entry.source.name}
        {entry.tags?.length ? ` · ${entry.tags.join(', ')}` : ''}
      </TypeFace>
      <TypeFace fontSize='medium'>
        {entry.track === 'pinned' ? 'Pinned to a reviewed release.' : 'Follows the latest release.'}
      </TypeFace>

      {entry.homepage && (
        <LinkButton name={`${entry.id}-homepage`} label='Homepage' mode='newtab' link={entry.homepage} />
      )}

      {widgets.length > 0 && (
        <Box>
          <Stack spacing='small' width='100%'>
            <TypeFace fontSize='large'>Widgets</TypeFace>
            <Columns spacing='small'>
              {widgets.map((w) => (
                <LinkButton
                  key={w.id}
                  name={`${entry.id}-widget-${w.id}`}
                  label={w.label}
                  mode='newtab'
                  link={window.location.origin + w.url}
                />
              ))}
            </Columns>
          </Stack>
        </Box>
      )}
    </Stack>
  );
}
