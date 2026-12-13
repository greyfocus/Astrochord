#!/bin/sh
# Claude Code convenience (ADR 0016, ADR 0019): after Claude edits a file,
# add the required blank lines and format it, then report any lint error
# that can't be fixed automatically. The rules live in ESLint and Prettier;
# this hook only runs them earlier.
set -u

file=$(node -e '
  let s = "";
  process.stdin.on("data", (c) => (s += c));
  process.stdin.on("end", () => {
    const input = JSON.parse(s).tool_input ?? {};
    process.stdout.write(input.file_path ?? "");
  });
')

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
[ -f "$file" ] || exit 0

case "$file" in
  *.ts | *.js | *.svelte) ;;
  *.json | *.md | *.css | *.html | *.yml | *.yaml)
    npx prettier --write --ignore-unknown --log-level warn "$file" >/dev/null 2>&1
    exit 0
    ;;
  *) exit 0 ;;
esac


if ! out=$(npx eslint --fix --no-warn-ignored --max-warnings 0 "$file" 2>&1); then
  printf '%s\n' "ESLint errors remain in $file after --fix:" "$out" >&2
  npx prettier --write --log-level warn "$file" >/dev/null 2>&1
  exit 2
fi

npx prettier --write --log-level warn "$file" >/dev/null 2>&1
exit 0
