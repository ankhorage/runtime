import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Text, View } from 'react-native';

import type { UiNode } from '@ankhorage/contracts';

import { RuntimeRenderer } from '../src/RuntimeRenderer';

const webNode: UiNode = {
  id: 'web-root',
  type: 'Box',
  props: {
    accessibilityLabel: 'Runtime Web root',
  },
  children: [
    {
      id: 'web-label',
      type: 'Label',
      props: { children: 'React Native Web 0.21' },
    },
  ],
};

export function renderReactNativeWebRuntimeFixture(): string {
  return renderToStaticMarkup(
    <RuntimeRenderer
      isRoot
      node={webNode}
      registry={{
        Box: View,
        Label: Text,
      }}
    />,
  );
}
