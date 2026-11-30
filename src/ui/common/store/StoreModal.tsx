import { Border, Box, Button, Columns, MultiPageModal, SelectDropdown, Stack, TextInput, TypeFace } from '@spooder/webui-component-library';
import React, { useMemo, useState } from 'react';
import { RestartVia, useGetCatalogQuery, useRefreshCatalogMutation } from '../../../app/api/registrySlice';
import PageCircleLoader from '../input/general/PageCircleLoader';
import InstallFromUrl from '../../tabs/modulesTab/InstallFromUrl';
import RegistrySources from '../../tabs/modulesTab/RegistrySources';
import EntryDetails from './EntryDetails';
import EntryTile from './EntryTile';

const BROWSE = 0;
const SOURCES = 1;

// Search and tag filters over one kind of entry, tiles on the left, details on the right.
function BrowsePage({
  kind,
  onRestartNeeded,
  onChanged,
}: {
  kind: 'module' | 'plugin';
  onRestartNeeded: (what: string, via: RestartVia) => void;
  onChanged?: () => void;
}) {
  const { data } = useGetCatalogQuery();
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  // The id rather than the entry: the catalogue refetches after an install, and the pane
  // has to show the fresh copy, not the one that was clicked.
  const [selectedId, setSelectedId] = useState('');

  const entries = useMemo(
    () => (data?.entries ?? []).filter((e) => e.kind === kind),
    [data, kind],
  );

  const tags = useMemo(() => {
    const all = new Set<string>();
    for (const e of entries) {
      for (const t of e.tags ?? []) {
        all.add(t);
      }
    }
    return [...all].sort();
  }, [entries]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (tag && !(e.tags ?? []).includes(tag)) {
        return false;
      }
      if (!needle) {
        return true;
      }
      // Author included on purpose: "everything by so-and-so" is how people actually look.
      return (
        e.name.toLowerCase().includes(needle) ||
        e.summary.toLowerCase().includes(needle) ||
        e.author.toLowerCase().includes(needle) ||
        (e.tags ?? []).some((t) => t.includes(needle))
      );
    });
  }, [entries, search, tag]);

  const selected = entries.find((e) => e.id === selectedId);
  const noun = kind === 'module' ? 'modules' : 'plugins';

  return (
    <div style={{ display: 'flex', gap: '1rem', width: '100%', alignItems: 'flex-start' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Stack spacing='medium' width='100%'>
          <Columns spacing='small'>
            <TextInput
              value={search}
              onChange={(value: string) => setSearch(value)}
              placeholder={`Search ${noun}`}
            />
            {tags.length > 0 && (
              <SelectDropdown
                value={tag}
                onChange={(value: string) => setTag(value)}
                options={[
                  { label: 'All tags', value: '' },
                  ...tags.map((t) => ({ label: t, value: t })),
                ]}
              />
            )}
          </Columns>

          {entries.length === 0 ? (
            <TypeFace fontSize='medium'>
              No {noun} to show yet. Either no registry is turned on, or none of them could be
              reached.
            </TypeFace>
          ) : filtered.length === 0 ? (
            <TypeFace fontSize='medium'>Nothing matches that search.</TypeFace>
          ) : (
            <Box flexFlow='row wrap'>
              {filtered.map((e) => (
                <EntryTile
                  key={`${e.source.id}:${e.id}`}
                  entry={e}
                  selected={e.id === selectedId}
                  onSelect={() => setSelectedId(e.id)}
                />
              ))}
            </Box>
          )}
        </Stack>
      </div>

      <div style={{ width: '22rem', flexShrink: 0, position: 'sticky', top: 0 }}>
        <Border>
          <Box padding='medium' width='100%'>
            {selected ? (
              <EntryDetails
                entry={selected}
                onRestartNeeded={onRestartNeeded}
                onChanged={onChanged}
              />
            ) : (
              <TypeFace fontSize='medium'>Select a {kind} to see its details.</TypeFace>
            )}
          </Box>
        </Border>
      </div>
    </div>
  );
}

// Plugins and modules share this: browse what the registries offer, and manage where that
// comes from. There's no page navigator - the header button flips between the two pages.
export default function StoreModal({
  kind,
  isOpen,
  onClose,
  onRestartNeeded,
  onChanged,
}: {
  kind: 'module' | 'plugin';
  isOpen: boolean;
  onClose: () => void;
  onRestartNeeded: (what: string, via: RestartVia) => void;
  onChanged?: () => void;
}) {
  const { data, isLoading, error } = useGetCatalogQuery(undefined, { skip: !isOpen });
  const [refresh, { isLoading: refreshing }] = useRefreshCatalogMutation();
  const [page, setPage] = useState(BROWSE);

  const close = () => {
    setPage(BROWSE);
    onClose();
  };

  const header = (
    <Columns spacing='small'>
      {page === BROWSE && (
        <Button label={refreshing ? 'Refreshing…' : 'Refresh'} onClick={() => refresh()} />
      )}
      <Button
        label={page === BROWSE ? 'Registries & repositories' : `Back to ${kind}s`}
        onClick={() => setPage(page === BROWSE ? SOURCES : BROWSE)}
      />
    </Columns>
  );

  let browse: React.ReactNode;
  let sources: React.ReactNode;
  if (isLoading) {
    browse = sources = <PageCircleLoader />;
  } else if (error || !data) {
    browse = sources = (
      <TypeFace fontSize='large'>Couldn't read the registries.</TypeFace>
    );
  } else {
    browse = <BrowsePage kind={kind} onRestartNeeded={onRestartNeeded} onChanged={onChanged} />;
    sources = (
      <Stack spacing='large' width='100%'>
        {data.duplicates.length > 0 && (
          <TypeFace fontSize='medium'>
            {data.duplicates
              .map(
                (d) =>
                  `'${d.id}' is offered by ${d.alsoIn.join(', ')} as well — using the one from ${d.usedFrom}.`,
              )
              .join(' ')}
          </TypeFace>
        )}
        {kind === 'plugin' && <InstallFromUrl onInstalled={() => onChanged?.()} />}
        <RegistrySources sources={data.sources} />
      </Stack>
    );
  }

  return (
    <MultiPageModal
      title={kind === 'module' ? 'Module Store' : 'Plugin Store'}
      isOpen={isOpen}
      onClose={close}
      showNavigation={false}
      page={page}
      onPageChange={setPage}
      headerContent={header}
      pages={[
        { title: 'Browse', content: browse },
        { title: 'Registries', content: sources },
      ]}
    />
  );
}
