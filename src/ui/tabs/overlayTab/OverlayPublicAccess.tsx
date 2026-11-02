import { BoolSwitch, Box, LinkButton, Stack, TypeFace, useToast } from '@spooder/webui-component-library';
import React from 'react';
import {
  useGetOverlayLayoutPublicQuery,
  useSetOverlayLayoutPublicMutation,
} from '../../../app/api/overlayContainerSlice';

interface OverlayPublicAccessProps {
  layout: string;
}

/**
 * Opt-in switch for opening this layout through public hosting. Turning it on creates the
 * layout's access key and lets every plugin overlay placed on the layout load for anyone who
 * has that key, so a single browser source can show all of them - no per-plugin public URL.
 */
export default function OverlayPublicAccess(props: OverlayPublicAccessProps) {
  const { layout } = props;
  const { showError } = useToast();
  const { data } = useGetOverlayLayoutPublicQuery(layout);
  const [setLayoutPublic] = useSetOverlayLayoutPublicMutation();

  if (!data) {
    return null;
  }

  async function handleToggle() {
    const result: any = await setLayoutPublic({ layout, enabled: !data!.enabled });
    if (result.error) {
      showError(result.error?.data?.error ?? 'Could not change public serving.');
    }
  }

  return (
    <Stack spacing="small">
      <BoolSwitch label="Serve over public internet" value={data.enabled} onChange={handleToggle} />
      <TypeFace fontSize="medium">
        Lets this layout and every plugin overlay on it open from a public address with a private
        access key. Needed for content that only plays over https, like Twitch clips.
      </TypeFace>
      {data.enabled && !data.publicHostingAvailable ? (
        <TypeFace fontSize="medium">
          Public hosting isn't running yet. Set up an external handle (Motherwolf, ngrok or
          manual) under Network settings to get a public address.
        </TypeFace>
      ) : null}
      {data.enabled && data.url ? (
        <Box>
          <LinkButton label="Copy Public Overlay URL" mode="copy" link={data.url} />
        </Box>
      ) : null}
    </Stack>
  );
}
