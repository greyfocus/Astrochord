import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  describeStaleException,
  describeViolation,
  findLicenceViolations,
  findStaleExceptions,
} from './lib/licences.ts';
import { lockfileToPackages } from './lib/lockfile.ts';
import { parseLicencePolicy } from './lib/policy.ts';

const root = resolve(import.meta.dirname, '..');
const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(resolve(root, file), 'utf8')) as unknown;

try {
  // The lockfile lists every platform's packages and needs no install.
  const policy = parseLicencePolicy(readJson('licences.policy.json'));
  const packages = lockfileToPackages(readJson('package-lock.json'));
  const violations = findLicenceViolations(packages, policy);
  const stale = findStaleExceptions(packages, policy);

  for (const violation of violations) {
    console.error(describeViolation(violation));
  }

  for (const exception of stale) {
    console.error(describeStaleException(exception));
  }

  if (violations.length > 0) {
    console.error(
      `${String(violations.length)} package(s) outside the licence policy (ADR 0013, ADR 0015).`,
    );
  }

  if (violations.length > 0 || stale.length > 0) {
    process.exitCode = 1;
  } else {
    console.log(`Checked ${String(packages.length)} packages: all licences allowed.`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
