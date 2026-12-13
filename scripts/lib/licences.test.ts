import { describe, expect, it } from 'vitest';
import {
  describeStaleException,
  describeViolation,
  findLicenceViolations,
  findStaleExceptions,
  isExpressionAllowed,
  type LicencePolicy,
} from './licences.ts';

const allowed = new Set(['MIT', 'Apache-2.0']);
const ok = (expression: string) => isExpressionAllowed(expression, allowed);

describe('isExpressionAllowed', () => {
  it('judges single licences', () => {
    expect(ok('MIT')).toBe(true);
    expect(ok('GPL-3.0')).toBe(false);
  });

  it('handles OR and AND, with parentheses', () => {
    expect(ok('(MIT OR GPL-3.0)')).toBe(true);
    expect(ok('(MIT AND GPL-3.0)')).toBe(false);
    expect(ok('MIT AND (Apache-2.0 OR GPL-3.0)')).toBe(true);
    expect(ok('GPL-3.0 OR MIT AND GPL-2.0')).toBe(false);
    expect(ok('GPL-3.0 AND MIT OR Apache-2.0')).toBe(true);
  });

  it('rejects exceptions to licences that are not on the list', () => {
    expect(ok('Apache-2.0 WITH LLVM-exception')).toBe(false);
  });

  it('rejects malformed expressions', () => {
    expect(ok('MIT OR')).toBe(false);
    expect(ok('(MIT')).toBe(false);
    expect(ok('MIT)')).toBe(false);
    expect(ok('MIT MIT')).toBe(false);
    expect(ok('')).toBe(false);
    expect(ok('AND')).toBe(false);
    expect(ok('MIT OR X WITH )')).toBe(false);
    expect(ok('MIT OR X WITH OR')).toBe(false);
    expect(ok('MIT OR X WITH (')).toBe(false);
    expect(ok('(MIT OR X WITH AND)')).toBe(false);
    expect(ok('MIT OR X WITH')).toBe(false);
  });
});

const policy: LicencePolicy = {
  allowed: ['MIT', 'Apache-2.0'],
  exceptions: [
    {
      packages: ['lightningcss', 'lightningcss-*'],
      licence: 'MPL-2.0',
      adr: '0015',
      devOnly: true,
    },
  ],
};
const check = (...packages: Parameters<typeof findLicenceViolations>[0]) =>
  findLicenceViolations(packages, policy);

describe('findLicenceViolations', () => {
  it('accepts allowed licences', () => {
    expect(check({ name: 'a', version: '1', license: 'MIT' })).toEqual([]);
  });

  it('reports a missing licence as none and a missing version as unknown', () => {
    expect(check({ name: 'a' })).toEqual([{ name: 'a', version: 'unknown', found: 'none' }]);
  });

  it('rejects UNLICENSED and SEE LICENSE IN', () => {
    expect(
      check(
        { name: 'a', version: '1', license: 'UNLICENSED' },
        { name: 'b', version: '2', license: 'SEE LICENSE IN LICENSE.md' },
      ),
    ).toEqual([
      { name: 'a', version: '1', found: 'UNLICENSED' },
      { name: 'b', version: '2', found: 'SEE LICENSE IN LICENSE.md' },
    ]);
  });

  it('requires every entry of the legacy licenses array to be allowed', () => {
    const licenses = [{ type: 'MIT' }, { type: 'GPL-2.0' }];

    expect(check({ name: 'a', version: '1', licenses })).toEqual([
      { name: 'a', version: '1', found: 'MIT, GPL-2.0' },
    ]);
    expect(check({ name: 'a', version: '1', licenses: [{ type: 'MIT' }] })).toEqual([]);
  });

  it('accepts the { type } object form', () => {
    expect(check({ name: 'a', version: '1', license: { type: 'MIT' } })).toEqual([]);
  });

  it('reports a present but unreadable field as unreadable', () => {
    const unreadable = (extra: object) => [
      { name: 'a', version: '1', found: 'unreadable', ...extra },
    ];

    expect(check({ name: 'a', version: '1', license: 42 })).toEqual(unreadable({}));
    expect(check({ name: 'a', version: '1', license: ['MIT'] })).toEqual(unreadable({}));
    expect(check({ name: 'a', version: '1', license: { type: 42 } })).toEqual(unreadable({}));
    expect(check({ name: 'a', version: '1', licenses: [] })).toEqual(unreadable({}));
    expect(check({ name: 'a', version: '1', licenses: 'MIT' })).toEqual(unreadable({}));
    expect(check({ name: 'a', version: '1', licenses: [null, 'MIT'] })).toEqual(unreadable({}));
  });

  it('checks license and licenses together', () => {
    expect(
      check({ name: 'a', version: '1', license: 'GPL-3.0', licenses: [{ type: 'MIT' }] }),
    ).toEqual([{ name: 'a', version: '1', found: 'GPL-3.0, MIT' }]);
    expect(
      check({ name: 'a', version: '1', license: 'MIT', licenses: [{ type: 'GPL-3.0' }] }),
    ).toEqual([{ name: 'a', version: '1', found: 'MIT, GPL-3.0' }]);
    expect(check({ name: 'a', version: '1', license: 'MIT', licenses: ['Apache-2.0'] })).toEqual(
      [],
    );
  });

  describe('the lightningcss exception', () => {
    const mpl = (name: string, dev: boolean | undefined, license = 'MPL-2.0') =>
      check({ name, version: '1', license, ...(dev === undefined ? {} : { dev }) });
    const rejected = (name: string, found = 'MPL-2.0') => [{ name, version: '1', found }];

    it('allows the package and its platform binaries as dev dependencies', () => {
      expect(mpl('lightningcss', true)).toEqual([]);
      expect(mpl('lightningcss-linux-x64-gnu', true)).toEqual([]);
    });

    it('rejects them outside dev, or when dev is absent', () => {
      expect(mpl('lightningcss', false)).toEqual(rejected('lightningcss'));
      expect(mpl('lightningcss-linux-x64-gnu', false)).toEqual(
        rejected('lightningcss-linux-x64-gnu'),
      );
      expect(mpl('lightningcss', undefined)).toEqual(rejected('lightningcss'));
    });

    it('rejects another licence, another package and near-miss names', () => {
      expect(mpl('lightningcss-x', true, 'GPL-3.0')).toEqual(rejected('lightningcss-x', 'GPL-3.0'));
      expect(mpl('other', true)).toEqual(rejected('other'));
      expect(mpl('lightningcssx', true)).toEqual(rejected('lightningcssx'));
      expect(mpl('lightningcss-', true)).toEqual(rejected('lightningcss-'));
    });

    it('evaluates expressions with the excepted licence added', () => {
      expect(mpl('lightningcss', true, '(MPL-2.0)')).toEqual([]);
      expect(mpl('lightningcss', true, 'MPL-2.0 AND MIT')).toEqual([]);
      expect(mpl('lightningcss', false, '(MPL-2.0)')).toEqual(
        rejected('lightningcss', '(MPL-2.0)'),
      );
    });

    it('allows a non-dev-only exception outside dev', () => {
      const open: LicencePolicy = {
        allowed: [],
        exceptions: [{ packages: ['x'], licence: 'MPL-2.0', adr: '1', devOnly: false }],
      };

      expect(
        findLicenceViolations([{ name: 'x', version: '1', license: 'MPL-2.0' }], open),
      ).toEqual([]);
    });
  });
});

describe('describeViolation', () => {
  it('prints the licence found', () => {
    expect(describeViolation({ name: 'a', version: '1', found: 'GPL-3.0' })).toBe('a@1: GPL-3.0');
  });

  it('points to the package.json when the field is missing or unreadable', () => {
    const hint =
      " (the lockfile has no usable license field; check the package's own package.json)";

    expect(describeViolation({ name: 'a', version: '1', found: 'none' })).toBe(`a@1: none${hint}`);
    expect(describeViolation({ name: 'a', version: '1', found: 'unreadable' })).toBe(
      `a@1: unreadable${hint}`,
    );
  });
});

describe('findStaleExceptions', () => {
  const policy = (packages: string[], devOnly: boolean): LicencePolicy => ({
    allowed: ['MIT'],
    exceptions: [{ packages, licence: 'MPL-2.0', adr: '0015', devOnly }],
  });
  const pkg = (name: string, dev?: boolean, license = 'MPL-2.0') => ({
    name,
    version: '1',
    license,
    ...(dev === undefined ? {} : { dev }),
  });

  it('reports an exception that matches no package', () => {
    const stale = findStaleExceptions([pkg('other', true)], policy(['lightningcss'], true));

    expect(stale).toEqual([{ packages: ['lightningcss'], licence: 'MPL-2.0', reason: 'unused' }]);
  });

  it('accepts an exception that lets a package through, by exact name or wildcard', () => {
    expect(findStaleExceptions([pkg('a', true)], policy(['a'], true))).toEqual([]);
    expect(findStaleExceptions([pkg('a-b', true)], policy(['a-*'], true))).toEqual([]);
    expect(findStaleExceptions([pkg('a-b', true)], policy(['a', 'a-*'], true))).toEqual([]);
  });

  it('reports an exception whose package now has an allowed licence', () => {
    const stale = findStaleExceptions([pkg('a', true, 'MIT')], policy(['a'], true));

    expect(stale).toEqual([{ packages: ['a'], licence: 'MPL-2.0', reason: 'unused' }]);
  });

  it('reports an exception whose package still fails with it', () => {
    expect(findStaleExceptions([pkg('a', true, 'GPL-3.0')], policy(['a'], true))).toHaveLength(1);
  });

  it('reports a dev-only exception that matches only runtime packages', () => {
    const stale = findStaleExceptions([pkg('a', false), pkg('a-x')], policy(['a', 'a-*'], true));

    expect(stale).toEqual([{ packages: ['a', 'a-*'], licence: 'MPL-2.0', reason: 'runtime-only' }]);
  });

  it('calls a dev-only exception unused when a dev package matches but needs nothing', () => {
    const stale = findStaleExceptions([pkg('a', true, 'MIT'), pkg('a')], policy(['a'], true));

    expect(stale.map((s) => s.reason)).toEqual(['unused']);
  });

  it('reports a runtime package under an exception that is not dev-only as used', () => {
    expect(findStaleExceptions([pkg('a', false)], policy(['a'], false))).toEqual([]);
  });

  it('reports nothing when there are no exceptions', () => {
    expect(findStaleExceptions([pkg('a')], { allowed: ['MIT'], exceptions: [] })).toEqual([]);
  });
});

describe('describeStaleException', () => {
  it('says that no package needs an unused exception', () => {
    expect(
      describeStaleException({ packages: ['a', 'a-*'], licence: 'MPL-2.0', reason: 'unused' }),
    ).toBe(
      'licences.policy.json: the MPL-2.0 exception for a, a-* is not needed by any package in the lockfile (stale exception); remove it',
    );
  });

  it('says that a dev-only exception matches only runtime packages', () => {
    expect(
      describeStaleException({ packages: ['a'], licence: 'MPL-2.0', reason: 'runtime-only' }),
    ).toBe(
      'licences.policy.json: the MPL-2.0 exception for a matches only runtime packages, which a dev-only exception does not cover (stale exception); remove it',
    );
  });
});
