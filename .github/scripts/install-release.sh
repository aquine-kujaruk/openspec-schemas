#!/usr/bin/env bash
# Installs in this repository the release the workflow just published, as any project installs it,
# so the next change is built under that release's skills, guards and gates.
set -euo pipefail

version=$(node -p 'require("./package.json").version')
pinned=$(sed -nE 's|.*openspec-schemas/backend#packages-v([0-9]+\.[0-9]+\.[0-9]+).*|\1|p' apm.yml)

if [[ "$version" == "$pinned" ]]; then
  echo "apm.yml already installs $version"
  exit 0
fi

if [[ -z "$(git ls-remote --tags origin "refs/tags/packages-v$version")" ]]; then
  echo "packages-v$version is not published: nothing to install"
  exit 0
fi

sed -i "s|openspec-schemas/backend#packages-v$pinned|openspec-schemas/backend#packages-v$version|" apm.yml
apm install --force
apm compile
node -e '
  const { readFileSync, writeFileSync } = require("node:fs");
  const manifest = JSON.parse(readFileSync("package.json", "utf8"));
  manifest.devDependencies.factory = `file:.claude/skills/setup/assets/factory-${process.argv[1]}.tgz`;
  writeFileSync("package.json", JSON.stringify(manifest, null, 2) + "\n");
' "$version"
# The new tarball pin requires a lockfile update even in CI.
pnpm_config_frozen_lockfile=false pnpm install
# A fresh checkout has no schema links, so `gauge make` emitted each schema as a folder: remove those
# folders (never a link) so `equipment inspect --fix` links the schemas of the installed command.
if [[ -d openspec/schemas ]]; then
  find openspec/schemas -mindepth 1 -maxdepth 1 -type d -exec rm -rf {} +
fi
# This workflow has no key of the decision model and judges nothing, so that one finding does not stop it.
if ! report=$(pnpm exec factory equipment inspect --fix); then
  if ! grep -qE '^missing: the key of the decision model' <<<"$report" ||
    grep -E '^(missing|drift|outdated)' <<<"$report" | grep -qv '^missing: the key of the decision model'; then
    echo "$report"
    exit 1
  fi
fi
echo "$report"

git add apm.yml apm.lock.yaml AGENTS.md package.json pnpm-lock.yaml .claude .agents .codex
git commit -m "chore(deps): install factory $version [skip ci]"
git push origin HEAD:main
