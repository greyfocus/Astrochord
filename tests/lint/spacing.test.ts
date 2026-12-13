import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

// The spacing rules must report dense code and fix it to the expected layout (ADR 0019).
const eslint = new ESLint({
  fix: true,
  overrideConfig: [
    {
      ...tseslint.configs.disableTypeChecked,
      files: ['**/*.{ts,js,svelte}'],
      languageOptions: { parserOptions: { projectService: false, project: null } },
    },
  ],
});

const rows = [
  {
    name: 'blank line after imports and declarations, before if and return',
    file: 'src/ui/spacing.ts',
    dense: [
      "import { a } from './a.ts';",
      "import { b } from './b.ts';",
      'export function f(): number {',
      '  const x = a();',
      '  const y = b();',
      '  if (x > y) {',
      '    return x;',
      '  }',
      '  const z = x + y;',
      '  return z;',
      '}',
    ],
    spaced: [
      "import { a } from './a.ts';",
      "import { b } from './b.ts';",
      '',
      'export function f(): number {',
      '  const x = a();',
      '  const y = b();',
      '',
      '  if (x > y) {',
      '    return x;',
      '  }',
      '',
      '  const z = x + y;',
      '',
      '  return z;',
      '}',
    ],
  },
  {
    name: 'blank line before loops and around class methods',
    file: 'src/ui/spacing.ts',
    dense: [
      'export class C {',
      '  n = 0;',
      '  m = 1;',
      '  run(items: number[]): void {',
      '    this.n = 1;',
      '    for (const i of items) {',
      '      this.n += i;',
      '    }',
      '    this.m = 2;',
      '  }',
      '  stop(): void {',
      '    this.n = 0;',
      '  }',
      '}',
    ],
    spaced: [
      'export class C {',
      '  n = 0;',
      '  m = 1;',
      '',
      '  run(items: number[]): void {',
      '    this.n = 1;',
      '',
      '    for (const i of items) {',
      '      this.n += i;',
      '    }',
      '',
      '    this.m = 2;',
      '  }',
      '',
      '  stop(): void {',
      '    this.n = 0;',
      '  }',
      '}',
    ],
  },
];

describe('spacing rules', () => {
  it.each(rows)('$name', async ({ file, dense, spaced }) => {
    const [result] = await eslint.lintText(`${dense.join('\n')}\n`, { filePath: file });

    expect(result?.messages.filter((m) => m.fatal)).toEqual([]);
    expect(result?.output).toBe(`${spaced.join('\n')}\n`);
  });

  it('accepts code that is already spaced', async () => {
    const [result] = await eslint.lintText(`${rows[0]?.spaced.join('\n') ?? ''}\n`, {
      filePath: 'src/ui/spacing.ts',
    });

    expect(result?.output).toBeUndefined();
    expect(result?.messages.filter((m) => m.ruleId?.startsWith('@stylistic/'))).toEqual([]);
  });
});
