import { describe, expect, it } from 'vitest';
import { lockfileToPackages } from './lockfile.ts';

const lock = (packages: Record<string, unknown>, lockfileVersion: unknown = 3) => ({
  lockfileVersion,
  packages,
});
const root = { '': { name: 'root', license: 'MIT' } };

describe('lockfileToPackages', () => {
  it('converts entries, skipping the root and links', () => {
    const packages = lockfileToPackages(
      lock({
        ...root,
        'node_modules/a': { version: '1.0.0', license: 'MIT', dev: true },
        'node_modules/b': { version: '2.0.0', license: 'ISC' },
        'node_modules/c': { version: '3.0.0', license: 'MIT', devOptional: true },
        'node_modules/link': { resolved: 'x', link: true },
        'node_modules/old': { version: '1.0.0', licenses: [{ type: 'MIT' }] },
      }),
    );

    expect(packages).toEqual([
      { name: 'a', version: '1.0.0', license: 'MIT', dev: true },
      { name: 'b', version: '2.0.0', license: 'ISC', dev: false },
      { name: 'c', version: '3.0.0', license: 'MIT', dev: false },
      { name: 'old', version: '1.0.0', licenses: [{ type: 'MIT' }], dev: false },
    ]);
  });

  it('takes the name from the last node_modules segment, or from the name field', () => {
    const packages = lockfileToPackages(
      lock({
        ...root,
        'node_modules/@scope/pkg': { version: '1', license: 'MIT' },
        'node_modules/a/node_modules/b': { version: '1', license: 'MIT' },
        'node_modules/alias': { name: 'real', version: '1', license: 'MIT' },
      }),
    );

    expect(packages).toEqual([
      { name: '@scope/pkg', version: '1', license: 'MIT', dev: false },
      { name: 'b', version: '1', license: 'MIT', dev: false },
      { name: 'real', version: '1', license: 'MIT', dev: false },
    ]);
  });

  it('keeps entries without a licence so the check can fail them', () => {
    expect(lockfileToPackages(lock({ ...root, 'node_modules/a': { version: '1' } }))).toEqual([
      { name: 'a', version: '1', dev: false },
    ]);
  });

  it('omits an unreadable version', () => {
    expect(lockfileToPackages(lock({ ...root, 'node_modules/a': { version: 1 } }))).toEqual([
      { name: 'a', dev: false },
    ]);
  });

  it('rejects anything that is not a version 3 lockfile', () => {
    const message = (value: unknown) => () => lockfileToPackages(value);

    expect(message(null)).toThrow(new Error('package-lock.json is not an object'));
    expect(message(lock({}, 2))).toThrow(new Error('package-lock.json: lockfileVersion must be 3'));
    expect(message({ lockfileVersion: 3 })).toThrow(
      new Error('package-lock.json: "packages" must be an object'),
    );
    expect(message(lock({ ...root, 'node_modules/a': 'x' }))).toThrow(
      new Error('package-lock.json: entry "node_modules/a" must be an object'),
    );
  });

  it('rejects an entry it cannot name', () => {
    expect(() => lockfileToPackages(lock({ ...root, 'packages/foo': { version: '1' } }))).toThrow(
      new Error(
        'package-lock.json: cannot name entry "packages/foo"; it has no name or node_modules/',
      ),
    );
  });

  it('rejects a lockfile with no packages besides the root', () => {
    const empty = new Error('package-lock.json lists no packages besides the root');

    expect(() => lockfileToPackages(lock(root))).toThrow(empty);
    expect(() => lockfileToPackages(lock({ ...root, 'node_modules/l': { link: true } }))).toThrow(
      empty,
    );
  });
});
