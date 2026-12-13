import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';

const dir = mkdtempSync(join(tmpdir(), 'setup-'));
const log = join(dir, 'calls.log');

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

const fake = (name: string, body: string) => {
  writeFileSync(join(dir, name), `#!/bin/sh\n${body}\n`);
  chmodSync(join(dir, name), 0o755);
};

// Stand-ins on PATH, so the test never installs anything.
fake('node', 'echo "$FAKE_NODE_VERSION"');
fake('npm', `echo "npm $*" >> "${log}"`);
fake('npx', `echo "npx $*" >> "${log}"`);

const runSetup = (version: string) => {
  writeFileSync(log, '');

  const result = spawnSync('/bin/sh', ['scripts/setup.sh'], {
    encoding: 'utf8',
    env: { PATH: `${dir}:/usr/bin:/bin`, FAKE_NODE_VERSION: version },
  });

  return { ...result, calls: readFileSync(log, 'utf8') };
};

test('setup fails before npm ci on a Node older than .nvmrc, naming both', () => {
  const result = runSetup('22.23.5');

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('.nvmrc');
  expect(result.stderr).toContain('Node 24');
  expect(result.stderr).toContain('22.23.5');
  expect(result.calls).toBe('');
});

test('setup runs npm ci and the browser install on the required Node', () => {
  const result = runSetup('24.1.0');

  expect(result.status).toBe(0);
  expect(result.calls).toBe('npm ci\nnpx playwright install chromium webkit\n');
});

test('setup also accepts a newer Node', () => {
  expect(runSetup('26.0.0').status).toBe(0);
});
