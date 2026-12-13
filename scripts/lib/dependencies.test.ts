import { describe, expect, it } from 'vitest';
import { checkApprovals, describeInexact, findInexactVersions } from './dependencies.ts';

const none = { dependencies: {}, devDependencies: {} };

describe('checkApprovals', () => {
  it('reports an installed package that is not approved', () => {
    expect(checkApprovals({ devDependencies: { vite: '1' } }, none)).toEqual({
      unapproved: ['vite'],
      stale: [],
      misplaced: [],
      duplicated: [],
      doubleApproved: [],
    });
  });

  it('reports an approved package that is not installed', () => {
    const approved = { dependencies: {}, devDependencies: { vite: 'Build' } };

    expect(checkApprovals({}, approved)).toEqual({
      unapproved: [],
      stale: ['vite'],
      misplaced: [],
      duplicated: [],
      doubleApproved: [],
    });
  });

  it('reports a runtime dependency approved only as dev', () => {
    const approved = { dependencies: {}, devDependencies: { svelte: 'UI' } };

    expect(checkApprovals({ dependencies: { svelte: '5' } }, approved)).toEqual({
      unapproved: [],
      stale: [],
      misplaced: ['svelte'],
      duplicated: [],
      doubleApproved: [],
    });
  });

  it('reports a dev dependency approved only as runtime', () => {
    const approved = { dependencies: { vite: 'Build' }, devDependencies: {} };

    expect(checkApprovals({ devDependencies: { vite: '1' } }, approved)).toEqual({
      unapproved: [],
      stale: [],
      misplaced: ['vite'],
      duplicated: [],
      doubleApproved: [],
    });
  });

  it('counts optional and peer dependencies as runtime', () => {
    const approved = { dependencies: {}, devDependencies: { a: 'x', b: 'y' } };
    const manifest = { optionalDependencies: { a: '1' }, peerDependencies: { b: '1' } };

    expect(checkApprovals(manifest, approved)).toEqual({
      unapproved: [],
      stale: [],
      misplaced: ['a', 'b'],
      duplicated: [],
      doubleApproved: [],
    });
  });

  it('reports nothing when everything matches', () => {
    const approved = { dependencies: { svelte: 'UI' }, devDependencies: { vite: 'Build' } };
    const manifest = { dependencies: { svelte: '5' }, devDependencies: { vite: '1' } };

    expect(checkApprovals(manifest, approved)).toEqual({
      unapproved: [],
      stale: [],
      misplaced: [],
      duplicated: [],
      doubleApproved: [],
    });
  });

  it('sorts each list', () => {
    const approved = {
      dependencies: { z2: 'x', y2: 'x', s1: 'x', r1: 'x' },
      devDependencies: { z2: 'x', y2: 'x', w: 'x', v: 'x' },
    };
    const manifest = {
      dependencies: { w: '1', v: '1', u2: '1', t2: '1', d2: '1', c2: '1' },
      devDependencies: { s1: '1', r1: '1', a: '1', b: '1', d2: '1', c2: '1' },
    };

    expect(checkApprovals(manifest, approved)).toEqual({
      unapproved: ['a', 'b', 'c2', 'd2', 't2', 'u2'],
      stale: ['y2', 'z2'],
      misplaced: ['r1', 's1', 'v', 'w'],
      duplicated: ['c2', 'd2'],
      doubleApproved: ['y2', 'z2'],
    });
  });

  it('reports a name in both dependencies and devDependencies of the manifest', () => {
    const approved = { dependencies: {}, devDependencies: { x: 'y' } };
    const manifest = { dependencies: { x: '1' }, devDependencies: { x: '1' } };

    expect(checkApprovals(manifest, approved)).toEqual({
      unapproved: [],
      stale: [],
      misplaced: [],
      duplicated: ['x'],
      doubleApproved: [],
    });
  });

  it('reports a name approved in both sections', () => {
    const approved = { dependencies: { x: 'y' }, devDependencies: { x: 'y' } };

    expect(checkApprovals({ devDependencies: { x: '1' } }, approved)).toEqual({
      unapproved: [],
      stale: [],
      misplaced: [],
      duplicated: [],
      doubleApproved: ['x'],
    });
  });

  it('reports a peer and dev dependency approved as runtime only as duplicated', () => {
    const approved = { dependencies: { x: 'y' }, devDependencies: {} };
    const manifest = { peerDependencies: { x: '1' }, devDependencies: { x: '1' } };

    expect(checkApprovals(manifest, approved)).toEqual({
      unapproved: [],
      stale: [],
      misplaced: [],
      duplicated: ['x'],
      doubleApproved: [],
    });
  });

  it('still reports an unapproved name that is also duplicated', () => {
    const manifest = { dependencies: { x: '1' }, devDependencies: { x: '1' } };

    expect(checkApprovals(manifest, none)).toEqual({
      unapproved: ['x'],
      stale: [],
      misplaced: [],
      duplicated: ['x'],
      doubleApproved: [],
    });
  });
});

describe('findInexactVersions', () => {
  it('accepts plain versions, with an optional prerelease', () => {
    const manifest = {
      dependencies: { a: '1.2.3' },
      devDependencies: { b: '10.0.0-beta.1', c: '0.0.1-rc-2' },
    };

    expect(findInexactVersions(manifest)).toEqual([]);
  });

  it.each([
    '^1.2.3',
    '~1.2.3',
    '>=1.2.3',
    '1.x',
    '1.2',
    '1',
    '*',
    'latest',
    'next',
    '1.2.3 - 2',
    '1.2.3 || 2',
    'v1.2.3',
    '1.2.3+build',
    'npm:b@1.2.3',
    '',
  ])('rejects %j', (version) => {
    expect(findInexactVersions({ devDependencies: { a: version } })).toEqual([
      { name: 'a', section: 'devDependencies', version },
    ]);
  });

  it('checks every section and names each one', () => {
    const manifest = {
      dependencies: { a: '^1.0.0' },
      devDependencies: { b: '~1.0.0' },
      optionalDependencies: { c: '*' },
      peerDependencies: { d: 'latest' },
    };

    expect(findInexactVersions(manifest).map((i) => `${i.section}:${i.name}`)).toEqual([
      'dependencies:a',
      'devDependencies:b',
      'optionalDependencies:c',
      'peerDependencies:d',
    ]);
  });

  it('accepts a manifest without dependencies', () => {
    expect(findInexactVersions({})).toEqual([]);
  });
});

describe('describeInexact', () => {
  it('names the package, its version and the fix', () => {
    expect(describeInexact({ name: 'a', section: 'devDependencies', version: '^1.0.0' })).toBe(
      'a: "^1.0.0" in devDependencies is not an exact version; pin it as x.y.z (ADR 0013)',
    );
  });
});
