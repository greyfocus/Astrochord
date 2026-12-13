import type { ApprovalList, Manifest } from './dependencies.ts';
import type { LicenceException, LicencePolicy } from './licences.ts';

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: unknown): value is string => typeof value === 'string' && value !== '';

const isTexts = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText);

const fail = (file: string, field: string, expected: string): never => {
  throw new Error(`${file}: "${field}" must be ${expected}`);
};

const FILE = 'licences.policy.json';

const parseException = (value: unknown, index: number): LicenceException => {
  const where = `exceptions[${String(index)}]`;

  if (!isRecord(value)) {
    return fail(FILE, where, 'an object');
  }

  const { packages, licence, adr, devOnly } = value;

  if (!isTexts(packages) || packages.length === 0) {
    return fail(FILE, `${where}.packages`, 'a non-empty array of non-empty strings');
  }

  if (!isText(licence)) {
    return fail(FILE, `${where}.licence`, 'a non-empty string');
  }

  if (typeof adr !== 'string' || !/^\d{4}$/.test(adr)) {
    return fail(FILE, `${where}.adr`, 'a four-digit ADR number');
  }

  if (typeof devOnly !== 'boolean') {
    return fail(FILE, `${where}.devOnly`, 'true or false');
  }

  return { packages, licence, adr, devOnly };
};

/** Checks the shape of licences.policy.json; throws an Error naming the bad field. */
export function parseLicencePolicy(value: unknown): LicencePolicy {
  if (!isRecord(value)) {
    return fail(FILE, 'file', 'an object');
  }

  const { allowed, exceptions } = value;

  if (!isTexts(allowed)) {
    return fail(FILE, 'allowed', 'an array of non-empty strings');
  }

  if (!Array.isArray(exceptions)) {
    return fail(FILE, 'exceptions', 'an array');
  }

  return { allowed, exceptions: exceptions.map(parseException) };
}

const APPROVALS = 'dependencies.approved.json';

const parseSection = (value: unknown, section: string): Record<string, string> => {
  if (!isRecord(value)) {
    return fail(APPROVALS, section, 'an object of name to reason');
  }

  const reasons: Record<string, string> = {};

  for (const [name, reason] of Object.entries(value)) {
    if (typeof reason !== 'string' || !/\(ADR \d{4}/.test(reason)) {
      return fail(APPROVALS, `${section}.${name}`, 'a reason citing an ADR, e.g. "Why (ADR 0004)"');
    }

    reasons[name] = reason;
  }

  return reasons;
};

/** Checks the shape of dependencies.approved.json; throws an Error naming the bad field. */
export function parseApprovalList(value: unknown): ApprovalList {
  if (!isRecord(value)) {
    return fail(APPROVALS, 'file', 'an object');
  }

  return {
    dependencies: parseSection(value.dependencies, 'dependencies'),
    devDependencies: parseSection(value.devDependencies, 'devDependencies'),
  };
}

const MANIFEST_SECTIONS = [
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies',
] as const;

/** Checks the four dependency sections of package.json; each is absent or name to version. */
export function parseManifest(value: unknown): Manifest {
  if (!isRecord(value)) {
    return fail('package.json', 'file', 'an object');
  }

  const manifest: Manifest = {};

  for (const section of MANIFEST_SECTIONS) {
    const entries = value[section];

    if (entries === undefined) {
      continue;
    }

    if (!isRecord(entries) || !Object.values(entries).every((v) => typeof v === 'string')) {
      return fail('package.json', section, 'an object of name to version');
    }

    manifest[section] = entries as Record<string, string>;
  }

  return manifest;
}
