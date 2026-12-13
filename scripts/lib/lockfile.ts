import type { InstalledPackage } from './licences.ts';
import { isRecord } from './policy.ts';

const LOCKFILE_VERSION = 3;

const MODULES = 'node_modules/';

const nameFromKey = (key: string): string => {
  const at = key.lastIndexOf(MODULES);

  if (at === -1) {
    throw new Error(
      `package-lock.json: cannot name entry "${key}"; it has no name or node_modules/`,
    );
  }

  return key.slice(at + MODULES.length);
};

// npm's lockfile records only `license`: arborist turns legacy `{type}` objects
// into strings and drops the old `licenses` array. The legacy shapes are handled
// in licences.ts, but they are not reached from this path.
const toPackage = (key: string, entry: Record<string, unknown>): InstalledPackage => {
  const name = typeof entry.name === 'string' ? entry.name : nameFromKey(key);

  return {
    name,
    ...(typeof entry.version === 'string' ? { version: entry.version } : {}),
    ...(entry.license === undefined ? {} : { license: entry.license }),
    ...(entry.licenses === undefined ? {} : { licenses: entry.licenses }),
    // devOptional counts as runtime, which fails closed.
    dev: entry.dev === true,
  };
};

/**
 * Lists every package in a version 3 package-lock.json, for every platform,
 * without needing an install. Skips the root and links. Throws an Error for
 * anything else it cannot read.
 */
export function lockfileToPackages(lock: unknown): InstalledPackage[] {
  if (!isRecord(lock)) {
    throw new Error('package-lock.json is not an object');
  }

  if (lock.lockfileVersion !== LOCKFILE_VERSION) {
    throw new Error(`package-lock.json: lockfileVersion must be ${String(LOCKFILE_VERSION)}`);
  }

  if (!isRecord(lock.packages)) {
    throw new Error('package-lock.json: "packages" must be an object');
  }

  const packages: InstalledPackage[] = [];

  for (const [key, entry] of Object.entries(lock.packages)) {
    if (key === '') {
      continue;
    }

    if (!isRecord(entry)) {
      throw new Error(`package-lock.json: entry "${key}" must be an object`);
    }

    if (entry.link !== true) {
      packages.push(toPackage(key, entry));
    }
  }

  if (packages.length === 0) {
    throw new Error('package-lock.json lists no packages besides the root');
  }

  return packages;
}
