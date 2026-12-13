import { hasDotSegment } from './walk.ts';

export interface SourceFile {
  path: string;
}

// Files that hold code. Vitest's per-file threshold globs skip dot-files and
// dot-folders, so code in such a position would escape coverage.
const CODE_FILE = /\.(ts|mts|cts|tsx|js|mjs|cjs|jsx|svelte)$/;

// Layers that must stay framework-free: no components, no runes files.
const FRAMEWORK_FREE = ['src/core/', 'src/playback/'];

function problemWith({ path }: SourceFile): string | undefined {
  if (hasDotSegment(path)) {
    return CODE_FILE.test(path)
      ? `${path}: code must not sit in a dot-file or dot-folder; coverage cannot see it`
      : undefined;
  }

  if (!/\.(ts|svelte)$/.test(path)) {
    return `${path}: src holds only .ts and .svelte files (ADR 0006.4)`;
  }

  if (path.endsWith('.d.ts')) {
    return `${path}: no .d.ts files in src; skipLibCheck leaves them unchecked (write a .ts file)`;
  }

  if (FRAMEWORK_FREE.some((layer) => path.startsWith(layer)) && /\.svelte(\.ts)?$/.test(path)) {
    return `${path}: core and playback are framework-free; no .svelte or .svelte.ts files (ADR 0006.1)`;
  }

  return undefined;
}

/** What is wrong with the files under src, one message per file. */
export function sourceFileProblems(files: SourceFile[]): string[] {
  return files.flatMap((file) => problemWith(file) ?? []);
}
