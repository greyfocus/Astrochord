export interface InstalledPackage {
  name: string;
  version?: string;
  license?: unknown;
  licenses?: unknown;
  dev?: boolean;
}

export interface LicenceException {
  packages: string[];
  licence: string;
  adr: string;
  devOnly: boolean;
}

export interface LicencePolicy {
  allowed: string[];
  exceptions: LicenceException[];
}

/** An exception that no package in the lockfile needs. */
export interface StaleException {
  packages: string[];
  licence: string;
  /** `runtime-only`: a dev-only exception whose name matches are all runtime packages. */
  reason: 'unused' | 'runtime-only';
}

export interface LicenceViolation {
  name: string;
  version: string;
  found: string;
}

const KEYWORDS = new Set(['AND', 'OR', 'WITH']);

/**
 * Recursive descent over an SPDX expression: `or := and (OR and)*`,
 * `and := atom (AND atom)*`, `atom := '(' or ')' | id`. A `WITH` exception
 * makes the licence unknown, so it is never allowed.
 */
class ExpressionParser {
  private position = 0;
  private readonly tokens: string[];
  private readonly allowed: ReadonlySet<string>;

  constructor(tokens: string[], allowed: ReadonlySet<string>) {
    this.tokens = tokens;
    this.allowed = allowed;
  }

  /** Returns undefined when the expression is malformed. */
  parse(): boolean | undefined {
    const result = this.or();

    return this.position === this.tokens.length ? result : undefined;
  }

  private or(): boolean | undefined {
    let result = this.and();

    while (this.tokens[this.position] === 'OR') {
      this.position += 1;

      const right = this.and();

      result = result === undefined || right === undefined ? undefined : result || right;
    }

    return result;
  }

  private and(): boolean | undefined {
    let result = this.atom();

    while (this.tokens[this.position] === 'AND') {
      this.position += 1;

      const right = this.atom();

      result = result === undefined || right === undefined ? undefined : result && right;
    }

    return result;
  }

  /** Skips `WITH <exception>`; the licence is then unknown, so never allowed. */
  private withException(): boolean | undefined {
    const exception = this.tokens[this.position + 1];

    if (
      exception === undefined ||
      exception === '(' ||
      exception === ')' ||
      KEYWORDS.has(exception)
    ) {
      return undefined;
    }

    this.position += 2;

    return false;
  }

  private atom(): boolean | undefined {
    const token = this.tokens[this.position];

    if (token === undefined || token === ')' || KEYWORDS.has(token)) {
      return undefined;
    }

    this.position += 1;

    if (token === '(') {
      const inner = this.or();

      if (this.tokens[this.position] !== ')') {
        return undefined;
      }

      this.position += 1;

      return inner;
    }

    if (this.tokens[this.position] === 'WITH') {
      return this.withException();
    }

    return this.allowed.has(token);
  }
}

/** True when an SPDX expression is satisfied by the allowed licences. Malformed means false. */
export function isExpressionAllowed(expression: string, allowed: ReadonlySet<string>): boolean {
  const tokens = expression.match(/[()]|[^\s()]+/g) ?? [];

  return new ExpressionParser(tokens, allowed).parse() ?? false;
}

const entryText = (entry: unknown): string | undefined => {
  if (typeof entry === 'string') {
    return entry;
  }

  if (typeof entry === 'object' && entry !== null && 'type' in entry) {
    return typeof entry.type === 'string' ? entry.type : undefined;
  }

  return undefined;
};

/**
 * Every present field is read, and each entry must pass. An entry is undefined
 * when it is unreadable. An empty result means both fields are absent.
 */
const readLicences = (pkg: InstalledPackage): (string | undefined)[] => {
  const fromLicense = pkg.license === undefined ? [] : [entryText(pkg.license)];
  const fromLicenses =
    pkg.licenses === undefined
      ? []
      : Array.isArray(pkg.licenses) && pkg.licenses.length > 0
        ? pkg.licenses.map(entryText)
        : [undefined];

  return [...fromLicense, ...fromLicenses];
};

const matchesPattern = (pattern: string, name: string): boolean =>
  pattern.endsWith('-*')
    ? name.startsWith(pattern.slice(0, -1)) && name.length > pattern.length - 1
    : name === pattern;

const applies = (exception: LicenceException, pkg: InstalledPackage): boolean =>
  (!exception.devOnly || pkg.dev === true) &&
  exception.packages.some((pattern) => matchesPattern(pattern, pkg.name));

/** The licences this package may use beyond the allowlist, through exceptions. */
const excepted = (pkg: InstalledPackage, exceptions: LicenceException[]): string[] =>
  exceptions.filter((exception) => applies(exception, pkg)).map((exception) => exception.licence);

/** True when the package has no licence reading that the given allowed set accepts. */
const isViolation = (pkg: InstalledPackage, allowed: ReadonlySet<string>): boolean => {
  const licences = readLicences(pkg);
  const readable = licences.filter((licence) => licence !== undefined);
  const unreadable = readable.length < licences.length;

  return (
    licences.length === 0 || unreadable || !readable.every((l) => isExpressionAllowed(l, allowed))
  );
};

/** Lists the packages whose licence is not allowed by the policy. Unreadable means a violation. */
export function findLicenceViolations(
  packages: InstalledPackage[],
  policy: LicencePolicy,
): LicenceViolation[] {
  const violations: LicenceViolation[] = [];

  for (const pkg of packages) {
    const allowed = new Set([...policy.allowed, ...excepted(pkg, policy.exceptions)]);

    if (!isViolation(pkg, allowed)) {
      continue;
    }

    const licences = readLicences(pkg);
    const readable = licences.filter((licence) => licence !== undefined);
    const unreadable = readable.length < licences.length;
    const found = unreadable ? 'unreadable' : readable.join(', ') || 'none';

    violations.push({ name: pkg.name, version: pkg.version ?? 'unknown', found });
  }

  return violations;
}

/** One line for the command line, with a hint when the licence field is missing or unreadable. */
export function describeViolation({ name, version, found }: LicenceViolation): string {
  const hint =
    found === 'none' || found === 'unreadable'
      ? " (the lockfile has no usable license field; check the package's own package.json)"
      : '';

  return `${name}@${version}: ${found}${hint}`;
}

/** An exception is used when it alone lets a package through that the allowlist rejects. */
const isUsed = (exception: LicenceException, packages: InstalledPackage[], base: Set<string>) =>
  packages.some(
    (pkg) =>
      applies(exception, pkg) &&
      isViolation(pkg, base) &&
      !isViolation(pkg, new Set([...base, exception.licence])),
  );

/** A dev-only exception whose name matches are all runtime packages, which it never covers. */
const matchesOnlyRuntime = (exception: LicenceException, packages: InstalledPackage[]) => {
  const named = packages.filter((pkg) =>
    exception.packages.some((pattern) => matchesPattern(pattern, pkg.name)),
  );

  return exception.devOnly && named.length > 0 && named.every((pkg) => pkg.dev !== true);
};

/** Lists the exceptions that no package needs, so a leftover one cannot stay approved unnoticed. */
export function findStaleExceptions(
  packages: InstalledPackage[],
  policy: LicencePolicy,
): StaleException[] {
  const base = new Set(policy.allowed);

  return policy.exceptions
    .filter((exception) => !isUsed(exception, packages, base))
    .map((exception) => ({
      packages: exception.packages,
      licence: exception.licence,
      reason: matchesOnlyRuntime(exception, packages)
        ? ('runtime-only' as const)
        : ('unused' as const),
    }));
}

/** One line for the command line. */
export function describeStaleException({ packages, licence, reason }: StaleException): string {
  const why =
    reason === 'runtime-only'
      ? 'matches only runtime packages, which a dev-only exception does not cover'
      : 'is not needed by any package in the lockfile';

  return `licences.policy.json: the ${licence} exception for ${packages.join(', ')} ${why} (stale exception); remove it`;
}
