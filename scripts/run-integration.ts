import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
const child = spawn(
  process.execPath,
  [
    resolve('node_modules/vitest/vitest.mjs'),
    'run',
    '--project',
    'api',
    'apps/api/test/application.integration.test.ts',
  ],
  { env: { ...process.env, HD_VISIT_INTEGRATION: '1' }, stdio: 'inherit' },
);
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
child.on('error', () => {
  console.error('The integration test runner could not start.');
  process.exitCode = 1;
});
