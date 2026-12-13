import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';
import { mustFail, mustPass } from './rows.ts';

const eslint = new ESLint({
  overrideConfig: [
    {
      ...tseslint.configs.disableTypeChecked,
      files: ['**/*.{ts,svelte}'],
      languageOptions: { parserOptions: { projectService: false, project: null } },
    },
  ],
});

async function lintRules(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  const messages = result?.messages ?? [];

  expect(messages.filter((m) => m.fatal)).toEqual([]);
  // An ignored file gives a message without a rule: the row would check nothing.
  expect(messages.filter((m) => m.ruleId === null)).toEqual([]);

  return messages.map((m) => m.ruleId ?? 'unknown');
}

const GUARDED =
  /^(no-restricted-|max-|complexity$|@typescript-eslint\/no-explicit-any$|astrochord\/no-magic-numbers$)/;

describe('architecture rules: code that must fail', () => {
  it.each(mustFail)('$name', async ({ file, code, rule }) => {
    expect(await lintRules(code, file)).toContain(rule);
  });
});

describe('architecture rules: code that must pass', () => {
  it.each(mustPass)('$name', async ({ file, code }) => {
    expect((await lintRules(code, file)).filter((id) => GUARDED.test(id))).toEqual([]);
  });
});
