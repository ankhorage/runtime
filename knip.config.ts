import { createKnipConfig } from '@ankhorage/devtools/knip';

export default createKnipConfig({
  entry: [
    'examples/basic-usage/index.ts',
    'src/index.ts',
    'src/bindings.ts',
    'src/RuntimeRendererPlatform.browser.ts',
    'tests/reactNativeWebCompatibility.fixture.tsx',
  ],
  ignoreBinaries: ['ankh'],
  ignoreFiles: [
    '.prettierrc.js',
    'eslint.config.mjs',
    'eslint.local.config.mjs',
    'paradox.config.ts',
    'prettier.local.config.js',
  ],
});
