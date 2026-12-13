#!/bin/sh
# Sets up the project for any agent or person.
# A fresh Linux machine also needs the system libraries for the browsers:
# run `npx playwright install --with-deps chromium webkit` once, as root,
# after this script, so the Playwright version locked in package-lock.json
# is the one that installs them.
set -eu

cd "$(dirname "$0")/.."

# Fail before `npm ci` on an old Node, with a message that says what to do.
required=$(sed 's/^v//; s/\..*//' .nvmrc)
found=$(node -p 'process.versions.node')

if [ "${found%%.*}" -lt "$required" ]; then
  echo "setup.sh: Node $required or newer is required (.nvmrc), but this is Node $found." >&2
  echo "Switch with \`nvm use\` or install Node $required, then run this script again." >&2
  exit 1
fi

npm ci
npx playwright install chromium webkit
