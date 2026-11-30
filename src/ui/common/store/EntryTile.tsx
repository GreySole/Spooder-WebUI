import { Button } from '@spooder/webui-component-library';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { faPuzzlePiece } from '@fortawesome/free-solid-svg-icons';
import React from 'react';
import { CatalogEntry } from '../../../app/api/registrySlice';
import { DiscordIcon, ObsIcon, TwitchIcon } from '../icons/icons';

// The catalogue doesn't carry real icon assets for these, so the same marks the modules' own
// tabs use (see src/ui/common/icons/icons.tsx) stand in here too.
export const KNOWN_ICONS: { [id: string]: IconProp | string } = {
  twitch: TwitchIcon,
  discord: DiscordIcon,
  obs: ObsIcon,
};

// An entry as an icon with its name underneath. Selecting one opens its details beside the grid.
export default function EntryTile({
  entry,
  selected,
  onSelect,
}: {
  entry: CatalogEntry;
  selected: boolean;
  onSelect: () => void;
}) {
  const hasUpdate = !!entry.update?.available;
  return (
    <div
      style={{
        margin: '0.25rem',
        borderRadius: 'var(--interactive-radius)',
        outline: selected ? '2px solid var(--color-border)' : '2px solid transparent',
      }}
    >
      <Button
        width='10rem'
        label={hasUpdate ? `${entry.name} ↑` : entry.name}
        icon={KNOWN_ICONS[entry.id] ?? entry.icon}
        iconSize='6rem'
        fallbackIcon={faPuzzlePiece}
        iconPosition='top'
        onClick={onSelect}
        truncate
      />
    </div>
  );
}
