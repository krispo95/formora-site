import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

export default [
  { ignores: ['dist/', 'node_modules/', 'public/', '.astro/', 'test-results/', 'playwright-report/'] },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    rules: {
      // Anything typed into a tool must never reach the console: a log line
      // is one screenshot or crash report away from leaving the device.
      'no-console': 'error',
    },
  },
  {
    // Command-line scripts talk to whoever ran them.
    files: ['scripts/**'],
    rules: { 'no-console': 'off' },
  },
];
