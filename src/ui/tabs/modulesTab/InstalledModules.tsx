import { faPuzzlePiece } from '@fortawesome/free-solid-svg-icons';
import {
  Border,
  Box,
  Columns,
  Icon,
  LinkButton,
  Stack,
  TypeFace,
  useTheme,
} from '@spooder/webui-component-library';
import React, { useMemo } from 'react';
import { useGetCatalogQuery } from '../../../app/api/registrySlice';
import { useGetModuleWidgetsQuery } from '../../../app/api/moduleSlice';
import useModules from '../../../modules/useModules';
import { KNOWN_ICONS } from '../../common/store/EntryTile';

interface InstalledModule {
  key: string;
  name: string;
  icon: any;
  subtitle: string;
}

// One row per installed module, laid out like a plugin's row on the Plugins tab: icon and
// name on the left, the module's widgets on the right.
export default function InstalledModules() {
  const loaded = useModules();
  const { data: catalogue } = useGetCatalogQuery();
  const { data: widgetsByModule } = useGetModuleWidgetsQuery();
  const { isMobileDevice } = useTheme();

  // What is installed is whatever has loaded plus whatever the catalogue says is on disk - the
  // second catches a module that is installed but not running yet (waiting on a restart).
  // Loaded modules come first so a module with a tab keeps the name its tab shows.
  const modules = useMemo(() => {
    const rows = new Map<string, InstalledModule>();
    const entries = (catalogue?.entries ?? []).filter((e) => e.kind === 'module');

    for (const def of loaded) {
      const entry = entries.find((e) => e.id === def.key);
      rows.set(def.key, {
        key: def.key,
        name: entry?.name ?? def.tabConfig.label,
        icon: KNOWN_ICONS[def.key] ?? entry?.icon ?? def.tabConfig.icon,
        subtitle: describe(entry),
      });
    }
    for (const entry of entries) {
      if (entry.installed && !rows.has(entry.id)) {
        rows.set(entry.id, {
          key: entry.id,
          name: entry.name,
          icon: KNOWN_ICONS[entry.id] ?? entry.icon,
          subtitle: describe(entry),
        });
      }
    }
    return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [loaded, catalogue]);

  if (modules.length === 0) {
    return (
      <TypeFace fontSize='medium'>
        No modules installed. Open the Module Store to add one.
      </TypeFace>
    );
  }

  return (
    <Stack spacing='none' width='100%'>
      {modules.map((m) => {
        const widgets = widgetsByModule?.[m.key] ?? [];
        return (
          <Border key={m.key} borderWidth='2px' borderBottom>
            <Box
              flexFlow={isMobileDevice ? 'column' : 'row'}
              alignItems='center'
              justifyContent='space-between'
              padding='small'
            >
              <Columns spacing='medium' padding='small'>
                <Icon icon={m.icon} fallbackIcon={faPuzzlePiece} iconSize='100px' />
                <Stack spacing='none'>
                  <TypeFace fontSize='xlarge'>{m.name}</TypeFace>
                  {m.subtitle && <TypeFace fontSize='medium'>{m.subtitle}</TypeFace>}
                </Stack>
              </Columns>
              <Columns spacing='medium'>
                {widgets.map((w) => (
                  <LinkButton
                    key={w.id}
                    name={`${m.key}-widget-${w.id}`}
                    label={w.label}
                    mode='newtab'
                    link={window.location.origin + w.url}
                  />
                ))}
              </Columns>
            </Box>
          </Border>
        );
      })}
    </Stack>
  );
}

function describe(entry: any): string {
  if (!entry) {
    return '';
  }
  const version = entry.update?.installedVersion;
  const parts = [version ? `${version} by ${entry.author}` : `by ${entry.author}`];
  if (entry.update?.available) {
    parts.push(`update available: ${entry.update.available}`);
  }
  return parts.join(' · ');
}
