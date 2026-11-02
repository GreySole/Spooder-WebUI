import React from 'react';
import {
  BoolSwitch,
  Box,
  LinkButton,
  Stack,
  TypeFace,
  useToast,
} from '@spooder/webui-component-library';
import usePlugins from '../../../app/hooks/usePlugins';

interface PluginPublicAccessProps {
  pluginName: string;
}

/**
 * Opt-in switch for serving a plugin's overlay and utility pages through public hosting.
 * Turning it on is what creates the plugin's access key; the links below carry that key, so
 * anyone holding one can open the page.
 */
export default function PluginPublicAccess(props: PluginPublicAccessProps) {
  const { pluginName } = props;
  const { showError } = useToast();
  const { getPluginPublic, getSetPluginPublic } = usePlugins();
  const { data, refetch } = getPluginPublic(pluginName);
  const { setPluginPublic } = getSetPluginPublic();

  if (!data) {
    return null;
  }

  function handleToggle() {
    setPluginPublic(pluginName, !data!.enabled)
      .unwrap()
      .then(() => refetch())
      .catch((error) =>
        showError(`Could not change public serving: ${error?.data?.message ?? error}`),
      );
  }

  return (
    <Stack spacing='small'>
      <TypeFace fontSize='large'>Public Access</TypeFace>
      <BoolSwitch label='Serve over public internet' value={data.enabled} onChange={handleToggle} />
      <TypeFace fontSize='medium'>
        Lets this plugin's overlay be opened from a public address with a private access key. Some
        content, like Twitch clips, only plays when the overlay is served this way.
      </TypeFace>
      {data.enabled && !data.publicHostingAvailable ? (
        <TypeFace fontSize='medium'>
          Public hosting isn't running yet. Set up an external handle (Motherwolf, ngrok or manual)
          under Network settings to get a public address.
        </TypeFace>
      ) : null}
      {data.enabled && data.overlayUrl ? (
        <Box>
          <LinkButton label='Copy Public Overlay URL' mode='copy' link={data.overlayUrl} />
        </Box>
      ) : null}
      {data.enabled && data.utilityUrl ? (
        <Box>
          <LinkButton label='Copy Public Utility URL' mode='copy' link={data.utilityUrl} />
        </Box>
      ) : null}
    </Stack>
  );
}
