import {
  Expandable,
  Stack,
  FormTextInput,
  FormNumberInput,
  FormBoolSwitch,
  TypeFace,
} from '@spooder/webui-component-library';
import React from 'react';
import { useFormContext } from 'react-hook-form';

export default function ConfigNetworkSection() {
  const baseFormKey = 'network';
  const { watch } = useFormContext();
  const mdnsName = watch(`${baseFormKey}.mdns.name`) || 'spooder';

  return (
    <Expandable label='Network'>
      <Stack spacing='medium' padding='medium'>
        <FormTextInput formKey={`${baseFormKey}.host`} label='Hosting IP' />
        <FormTextInput formKey={`${baseFormKey}.host_port`} label='Hosting Port' />
        <FormNumberInput formKey={`${baseFormKey}.osc.osc_udp_port`} label='OSC UDP Port' />
        <FormNumberInput formKey={`${baseFormKey}.osc.osc_tcp_port`} label='OSC TCP Port' />
        <FormBoolSwitch formKey={`${baseFormKey}.mdns.enabled`} label='Enable mDNS' />
        <FormTextInput formKey={`${baseFormKey}.mdns.name`} label='mDNS Domain Name' />
        <TypeFace>
          Lets devices on your local network open Spooder at {mdnsName}.local (letters, digits and
          hyphens only). Doesn't work across routers or VLANs.
        </TypeFace>
      </Stack>
    </Expandable>
  );
}
