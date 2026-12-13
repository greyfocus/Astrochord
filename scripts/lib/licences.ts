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

/** An exception that no package in the lockfile uses. */
export interface StaleException {
  packages: string[];
  licence: string;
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

/** Lists the packages whose licence is not allowed by the policy. Unreadable means a violation. */
export function findLicenceViolations(
  packages: InstalledPackage[],
  policy: LicencePolicy,
): LicenceViolation[] {
  const violations: LicenceViolation[] = [];

  for (const pkg of packages) {
    const licences = readLicences(pkg);
    const allowed = new Set([...policy.allowed, ...excepted(pkg, policy.exceptions)]);
    const readable = licences.filter((licence) => licence !== undefined);
    const unreadable = readable.length < licences.length;

    if (
      licences.length > 0 &&
      !unreadable &&
      readable.every((l) => isExpressionAllowed(l, allowed))
    ) {
      continue;
    }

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

/** Lists the exceptions that match no package, so a leftover one cannot stay approved unnoticed. */
export function findStaleExceptions(
  packages: InstalledPackage[],
  policy: LicencePolicy,
): StaleException[] {
  return policy.exceptions
    .filter((exception) => !packages.some((pkg) => applies(exception, pkg)))
    .map(({ packages: names, licence }) => ({ packages: names, licence }));
}

/** One line for the command line. */
export function describeStaleException({ packages, licence }: StaleException): string {
  return `licences.policy.json: the ${licence} exception for ${packages.join(', ')} matches no package in the lockfile (stale exception); remove it`;
}
