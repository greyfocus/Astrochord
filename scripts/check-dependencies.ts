import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkApprovals, describeInexact, findInexactVersions } from './lib/dependencies.ts';
import { parseApprovalList, parseManifest } from './lib/policy.ts';

const root = resolve(import.meta.dirname, '..');
const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(resolve(root, file), 'utf8')) as unknown;

try {
  const manifest = parseManifest(readJson('package.json'));
  const report = checkApprovals(
    manifest,
    parseApprovalList(readJson('dependencies.approved.json')),
  );
  const problems = [
    ...report.unapproved.map(
      (name) =>
        `${name}: needs owner approval, then an entry with a reason in dependencies.approved.json (ADR 0013)`,
    ),
    ...report.misplaced.map(
      (name) =>
        `${name}: is approved under the other section; move its entry in dependencies.approved.json`,
    ),
    ...report.stale.map(
      (name) =>
        `${name}: is approved but not in package.json; remove it from dependencies.approved.json`,
    ),
    ...report.duplicated.map(
      (name) => `${name}: is both a runtime and a dev dependency in package.json; keep one`,
    ),
    ...report.doubleApproved.map(
      (name) => `${name}: is approved in both sections of dependencies.approved.json; keep one`,
    ),
    ...findInexactVersions(manifest).map(describeInexact),
  ];

  for (const problem of problems) {
    console.error(problem);
  }

  if (problems.length > 0) {
    process.exitCode = 1;
  } else {
    console.log('Dependencies match dependencies.approved.json.');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
