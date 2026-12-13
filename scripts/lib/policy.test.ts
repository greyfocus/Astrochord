import { describe, expect, it } from 'vitest';
import { parseApprovalList, parseLicencePolicy, parseManifest } from './policy.ts';

const exception = { packages: ['a'], licence: 'MPL-2.0', adr: '0015', devOnly: true };
const policyWith = (change: object) => ({
  allowed: ['MIT'],
  exceptions: [{ ...exception, ...change }],
});
const F = 'licences.policy.json';

describe('parseLicencePolicy', () => {
  it('accepts a well-formed policy', () => {
    const policy = { allowed: ['MIT'], exceptions: [exception] };

    expect(parseLicencePolicy(policy)).toEqual(policy);
  });

  it.each([
    ['not an object', null, `${F}: "file" must be an object`],
    [
      'missing allowed',
      { exceptions: [] },
      `${F}: "allowed" must be an array of non-empty strings`,
    ],
    [
      'allowed with a number',
      { allowed: [1], exceptions: [] },
      `${F}: "allowed" must be an array of non-empty strings`,
    ],
    [
      'allowed with an empty string',
      { allowed: [''], exceptions: [] },
      `${F}: "allowed" must be an array of non-empty strings`,
    ],
    ['missing exceptions', { allowed: [] }, `${F}: "exceptions" must be an array`],
    [
      'exception not an object',
      { allowed: [], exceptions: [1] },
      `${F}: "exceptions[0]" must be an object`,
    ],
    [
      'missing devOnly',
      policyWith({ devOnly: undefined }),
      `${F}: "exceptions[0].devOnly" must be true or false`,
    ],
    [
      'misspelled devOnly',
      { allowed: [], exceptions: [{ packages: ['a'], licence: 'M', adr: '0001', devonly: true }] },
      `${F}: "exceptions[0].devOnly" must be true or false`,
    ],
    [
      'packages not strings',
      policyWith({ packages: [1] }),
      `${F}: "exceptions[0].packages" must be a non-empty array of non-empty strings`,
    ],
    [
      'packages empty',
      policyWith({ packages: [] }),
      `${F}: "exceptions[0].packages" must be a non-empty array of non-empty strings`,
    ],
    [
      'packages with an empty name',
      policyWith({ packages: [''] }),
      `${F}: "exceptions[0].packages" must be a non-empty array of non-empty strings`,
    ],
    [
      'licence not a string',
      policyWith({ licence: 1 }),
      `${F}: "exceptions[0].licence" must be a non-empty string`,
    ],
    [
      'licence empty',
      policyWith({ licence: '' }),
      `${F}: "exceptions[0].licence" must be a non-empty string`,
    ],
    [
      'adr not a string',
      policyWith({ adr: 15 }),
      `${F}: "exceptions[0].adr" must be a four-digit ADR number`,
    ],
    [
      'adr malformed',
      policyWith({ adr: '15' }),
      `${F}: "exceptions[0].adr" must be a four-digit ADR number`,
    ],
  ])('rejects %s', (_name, value, message) => {
    expect(() => parseLicencePolicy(value)).toThrow(new Error(message));
  });
});

describe('parseApprovalList', () => {
  const A = 'dependencies.approved.json';

  it('accepts a well-formed list', () => {
    const list = { dependencies: { a: 'Why (ADR 0004)' }, devDependencies: {} };

    expect(parseApprovalList(list)).toEqual(list);
  });

  it.each([
    ['not an object', [], `${A}: "file" must be an object`],
    [
      'missing dependencies',
      { devDependencies: {} },
      `${A}: "dependencies" must be an object of name to reason`,
    ],
    [
      'missing devDependencies',
      { dependencies: {} },
      `${A}: "devDependencies" must be an object of name to reason`,
    ],
    [
      'section not an object',
      { dependencies: 'x', devDependencies: {} },
      `${A}: "dependencies" must be an object of name to reason`,
    ],
    [
      'reason not a string',
      { dependencies: {}, devDependencies: { a: 1 } },
      `${A}: "devDependencies.a" must be a reason citing an ADR, e.g. "Why (ADR 0004)"`,
    ],
    [
      'reason without an ADR',
      { dependencies: { a: 'Because' }, devDependencies: {} },
      `${A}: "dependencies.a" must be a reason citing an ADR, e.g. "Why (ADR 0004)"`,
    ],
    [
      'empty reason',
      { dependencies: { a: '' }, devDependencies: {} },
      `${A}: "dependencies.a" must be a reason citing an ADR, e.g. "Why (ADR 0004)"`,
    ],
  ])('rejects %s', (_name, value, message) => {
    expect(() => parseApprovalList(value)).toThrow(new Error(message));
  });
});

describe('parseManifest', () => {
  it('accepts absent sections and all four present', () => {
    expect(parseManifest({ name: 'x' })).toEqual({});
    expect(
      parseManifest({
        dependencies: { a: '1' },
        devDependencies: { b: '1' },
        optionalDependencies: { c: '1' },
        peerDependencies: { d: '1' },
      }),
    ).toEqual({
      dependencies: { a: '1' },
      devDependencies: { b: '1' },
      optionalDependencies: { c: '1' },
      peerDependencies: { d: '1' },
    });
  });

  it.each([
    ['not an object', null, 'package.json: "file" must be an object'],
    [
      'a string section',
      { dependencies: 'svelte' },
      'package.json: "dependencies" must be an object of name to version',
    ],
    [
      'a null section',
      { devDependencies: null },
      'package.json: "devDependencies" must be an object of name to version',
    ],
    [
      'an array section',
      { peerDependencies: ['a'] },
      'package.json: "peerDependencies" must be an object of name to version',
    ],
    [
      'a non-string version',
      { optionalDependencies: { a: 1 } },
      'package.json: "optionalDependencies" must be an object of name to version',
    ],
  ])('rejects %s', (_name, value, message) => {
    expect(() => parseManifest(value)).toThrow(new Error(message));
  });
});
