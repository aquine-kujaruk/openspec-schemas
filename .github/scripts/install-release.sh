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
apm install
apm compile
pnpm add -w -D "./.claude/skills/setup/assets/factory-$version.tgz"
pnpm exec factory equipment inspect --fix

git add apm.yml apm.lock.yaml AGENTS.md package.json pnpm-lock.yaml .claude .agents .codex
git commit -m "chore(deps): install factory $version [skip ci]"
git push origin HEAD:main
