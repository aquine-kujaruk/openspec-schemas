# packaging

### Decision: declare-do-not-carry · A package declares what lives elsewhere

[@origin:2026-11-14-declare-packaged-skills](https://github.com/aquine-kujaruk/openspec-schemas/issues/82) @applies:repository @enforced:build-spec

A resource that lives in another repository at a version SHALL reach a project by being declared in the built package, with that version, for the agent package manager to install. The repository and the built package SHALL hold no copy of it.

**Why** A copy has no version of its own and grows the package; a declaration is locked by the agent package manager to one commit and is updated by changing one number.

**Alternatives** Copying from the pinned tool when the package is built, as before: one install with no network, at the price of a second copy of every skill. Keeping the copies in this repository with a lock file: more to maintain for the same content.

**Consequences** Installing a package needs to reach the repositories of its tools. A tool must tag each version it publishes as `v<version>`.

### Decision: release-from-github · Packages are released from GitHub at the repository's version and installed with one command

[@origin:2026-11-17-publish-from-github](https://github.com/aquine-kujaruk/openspec-schemas/issues/136) @applies:repository,toolkit @enforced:release-spec,install-spec @by:person

A release SHALL publish every package the repository builds, together, under the ref `packages-v<version>` of this repository's GitHub, each package in a folder named after it at that ref, and SHALL never rewrite a ref it already published. A project SHALL be able to install a package with one command run in its root, the installer, which SHALL install the latest released version unless one is named, for the agents asked, and SHALL pin the command and run setup.

**Why** The person wants installing to be "apretar un botón y ya"; until now a package installed only from a local build of this repository, in four steps.

### Decision: rules-ledger-travels-with-package · A package names its rules and a project records the ones it passed

[@origin:2026-11-28-doctor-reports-changed-rules](https://github.com/aquine-kujaruk/openspec-schemas/issues/195) @applies:factory,tools,packages @enforced:maintain-equipment-acceptance @by:person

A built package SHALL carry the ledger of its rules, each id with the hash of its definition and its cases, and a project SHALL record the ledger it last passed. Setup SHALL report every added or changed rule the project breaks as `outdated`, until the project's check passes again.

**Why** An update that adds a rule otherwise reaches a project as an unexplained red check, and the agent cannot tell an old debt from a new standard.
