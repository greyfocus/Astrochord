import { describe, expect, it } from 'vitest';
import { checkApprovals } from './dependencies.ts';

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
