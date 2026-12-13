export interface Manifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** Package name → reason it was approved. */
export interface ApprovalList {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

export interface ApprovalReport {
  unapproved: string[];
  stale: string[];
  /** Approved only under the other section. */
  misplaced: string[];
  /** Listed as a runtime dependency and as a dev dependency in the manifest. */
  duplicated: string[];
  /** Approved in both sections of the approval list. */
  doubleApproved: string[];
}

const names = (section: Record<string, string> | undefined): string[] => Object.keys(section ?? {});

const sorted = (names: Iterable<string>): string[] => [...names].sort();

/** Compares the direct dependencies in a manifest with the approval list (ADR 0013). */
export function checkApprovals(manifest: Manifest, approved: ApprovalList): ApprovalReport {
  const runtime = new Set([
    ...names(manifest.dependencies),
    ...names(manifest.optionalDependencies),
    ...names(manifest.peerDependencies),
  ]);
  const dev = new Set(names(manifest.devDependencies));
  const approvedRuntime = new Set(Object.keys(approved.dependencies));
  const approvedDev = new Set(Object.keys(approved.devDependencies));

  const duplicated = [...runtime].filter((name) => dev.has(name));
  const doubleApproved = [...approvedRuntime].filter((name) => approvedDev.has(name));
  const unapproved = new Set<string>();
  const misplaced = new Set<string>();

  for (const [installed, same, other] of [
    [runtime, approvedRuntime, approvedDev],
    [dev, approvedDev, approvedRuntime],
  ] as const) {
    for (const name of installed) {
      if (same.has(name)) {
        continue;
      }

      if (!other.has(name)) {
        unapproved.add(name);
      } else if (!duplicated.includes(name)) {
        misplaced.add(name);
      }
    }
  }

  const stale = [...approvedRuntime, ...approvedDev].filter(
    (name) => !runtime.has(name) && !dev.has(name),
  );

  return {
    unapproved: sorted(unapproved),
    stale: sorted(new Set(stale)),
    misplaced: sorted(misplaced),
    duplicated: sorted(duplicated),
    doubleApproved: sorted(doubleApproved),
  };
}
