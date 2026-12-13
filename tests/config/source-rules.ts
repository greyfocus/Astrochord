export interface SourceFile {
  path: string;
  empty: boolean;
}

// Layers that must stay framework-free: no components, no runes files.
const FRAMEWORK_FREE = ['src/core/', 'src/playback/'];

const dotSegments = (path: string): string[] => path.split('/').filter((s) => s.startsWith('.'));

function problemWith({ path, empty }: SourceFile): string | undefined {
  const dots = dotSegments(path);
  const isGitkeep = dots.length === 1 && path.endsWith('/.gitkeep');

  if (isGitkeep) {
    return empty ? undefined : `${path}: a .gitkeep must be empty`;
  }

  if (dots.length > 0) {
    // Vitest's per-file threshold globs skip dot-folders, so code there would escape coverage.
    return `${path}: dot-files and dot-folders are forbidden (only an empty .gitkeep is allowed)`;
  }

  if (!/\.(ts|svelte)$/.test(path)) {
    return `${path}: src holds only .ts and .svelte files (ADR 0006.4)`;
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
