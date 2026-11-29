# release

### Decision: main-owns-release-version · Merges drive releases

@origin:2026-11-28-automate-semantic-releases @applies:repository @enforced:release-workflow @by:person

The release job SHALL derive versions from Conventional Commits on main and publish the source and package refs at a shared version. The source ref SHALL be `v<version>` and the package ref SHALL be `packages-v<version>`.

**Why** One automated sequence keeps the manifest, source tag and installable packages aligned.

### Decision: runs-on-last-release · The repository builds the next release under the last one

@origin:2026-11-29-factory-runs-on-its-last-release @applies:repository,ci @enforced:self-install-test,equipment-inspect @by:person

The repository SHALL install its own last published package with APM, as any project does, and SHALL commit what the installation writes. `pnpm exec factory` SHALL run that release, which drives the skills, guards and gates. What checks the code under construction SHALL run the working tree. After each release, the repository SHALL install that release before the next change is planned.

**Why** With no installation on `main`, the agent that built the last change worked without skills, a write guard or a completion gate, and the person saw rules skipped (capture 20261129-120647, 00:24). A guard run from the working tree can be edited by the change it judges.
