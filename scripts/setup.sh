#!/bin/sh
# Sets up the project for any agent or person.
# A fresh Linux machine also needs the system libraries for the browsers:
# run `npx playwright install --with-deps chromium webkit` once, as root.
set -eu

npm ci
npx playwright install chromium webkit
