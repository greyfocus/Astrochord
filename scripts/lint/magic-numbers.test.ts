import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it, vi } from 'vitest';
import { MAGIC_NUMBERS_CONFIG, magicNumbers } from './magic-numbers.ts';

const BASE = { ignore: [-1, 0, 1, 2], enforceConst: true, constructors: ['midi'] };

function messagesFor(code: string, options: object[] = [BASE]): string[] {
  const linter = new Linter();
  const messages = linter.verify(
    code,
    [
      {
        files: ['**/*.ts'],
        languageOptions: { parser: tseslint.parser },
        plugins: { test: { rules: { 'no-magic-numbers': magicNumbers } } },
        rules: { 'test/no-magic-numbers': ['error', ...options] },
      },
    ],
    'x.ts',
  );

  expect(messages.filter((m) => m.fatal)).toEqual([]);

  return messages.map((m) => m.message);
}

describe('magic-numbers rule', () => {
  it('reports a number in an expression with the base rule message', () => {
    expect(messagesFor('const y = x * 7;')).toEqual(['No magic number: 7.']);
  });

  it.each([
    'const X = midi(16);',
    'const X = midi(-16);',
    'const X = { low: midi(36) };',
    'class A { t = midi(3); }',
    'function f(t = midi(3)) { return t; }',
  ])('drops a constructor that names its number: %s', (code) => {
    expect(messagesFor(code)).toEqual([]);
  });

  it('reports a constructor in a let', () => {
    expect(messagesFor('let X = midi(16);')).toEqual(['No magic number: 16.']);
  });

  it('keeps both reports for a constructor with two arguments', () => {
    expect(messagesFor('const X = midi(3, 4);')).toEqual([
      'No magic number: 3.',
      'No magic number: 4.',
    ]);
  });

  it.each([
    'const X = midi(3) + y;',
    'const X = f(midi(3));',
    'h(midi(3));',
    'const X = other(3);',
    'const X = a.midi(3);',
  ])('keeps the report when the call does not name the number: %s', (code) => {
    expect(messagesFor(code)).toEqual(['No magic number: 3.']);
  });

  it('passes the base rule its own options', () => {
    expect(messagesFor('const y = x * 3;', [{ ...BASE, ignore: [3] }])).toEqual([]);
  });

  it('runs with no options', () => {
    expect(messagesFor('const y = x * 7; const X = midi(3);', [])).toEqual([
      'No magic number: 7.',
      'No magic number: 3.',
    ]);
  });
});

describe('magic-numbers rule without its base rule', () => {
  it('fails to load with an error that names the missing rule', async () => {
    vi.resetModules();
    vi.doMock('typescript-eslint', () => ({ default: { plugin: {} } }));

    await expect(import('./magic-numbers.ts')).rejects.toThrow(
      '@typescript-eslint/no-magic-numbers is missing',
    );

    vi.doUnmock('typescript-eslint');
  });
});

describe('MAGIC_NUMBERS_CONFIG', () => {
  it('applies the rule to src and scripts, not to tests', () => {
    expect(MAGIC_NUMBERS_CONFIG.files).toEqual(['src/**/*.{ts,svelte}', 'scripts/**/*.ts']);
    expect(MAGIC_NUMBERS_CONFIG.ignores).toEqual(['**/*.test.ts']);
    expect(MAGIC_NUMBERS_CONFIG.rules?.['astrochord/no-magic-numbers']).toBeDefined();
  });
});
