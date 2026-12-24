# repository/release Specification

## Purpose
Releasing the packages: every package the repository builds is published together at the repository's version, under one ref a project installs from.

## Requirements

### Requirement: A release publishes every package under the ref of its version

`@by:agent` [`@origin:2026-11-17-publish-from-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/136)

A release SHALL build every package the repository has a manifest for and SHALL publish them together under the ref `packages-v<version>`, `<version>` being the repository's version, each package in a folder named after it that holds the package as a build gives it. A release SHALL leave every ref published before it as it was. When the ref of its version is already published, the release SHALL publish nothing and SHALL exit with status 1, naming the ref.

#### Scenario Outline: releasing version `<version>` when `<published>` is published gives `<ref>` holding `<packages>`

- **GIVEN** a repository at version `<version>` with the package manifests `<manifests>` <!-- repositoryAtVersion -->
- **AND** the releases `<published>` are already published <!-- releasesPublished -->
- **WHEN** the packages are released <!-- releasePackages -->
- **THEN** the ref `<ref>` holds the packages `<packages>` <!-- refHoldsPackages -->
- **AND** the releases `<published>` are as they were <!-- releasesUnchanged -->
- **AND** the release exits with status `<status>` <!-- releaseExitStatus -->

##### Examples:

  | version | manifests                    | published        | ref              | packages                     | status |
  | ------- | ---------------------------- | ---------------- | ---------------- | ---------------------------- | ------ |
  | 0.12.0  | backend, frontend, fullstack | none             | packages-v0.12.0 | backend, frontend, fullstack | 0      |
  | 0.12.0  | backend, frontend, fullstack | packages-v0.11.0 | packages-v0.12.0 | backend, frontend, fullstack | 0      |
  | 0.12.0  | backend                      | packages-v0.11.0 | packages-v0.12.0 | backend                      | 0      |
  | 0.12.0  | backend, frontend, fullstack | packages-v0.12.0 | packages-v0.12.0 | as published before          | 1      |

### Requirement: A released package names its version

`@by:agent` [`@origin:2026-11-17-publish-from-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/136)

Each package a release publishes SHALL name the version of its release in its manifest and SHALL carry the command at that same version.

#### Scenario Outline: every package released at `<version>` names `<named>` and carries the command `<command>`

- **GIVEN** a repository at version `<version>` with the package manifests `<manifests>` <!-- repositoryAtVersion -->
- **AND** the releases `<published>` are already published <!-- releasesPublished -->
- **WHEN** the packages are released <!-- releasePackages -->
- **THEN** every released package names the version `<named>` <!-- releasedPackagesNameVersion -->
- **AND** every released package carries the command at `<command>` <!-- releasedPackagesCommand -->

##### Examples:

  | version | manifests         | published | named  | command |
  | ------- | ----------------- | --------- | ------ | ------- |
  | 0.12.0  | backend           | none      | 0.12.0 | 0.12.0  |
  | 0.12.0  | backend, frontend | none      | 0.12.0 | 0.12.0  |

### Requirement: Main determines the next package release

`@by:person` [`@origin:2026-11-28-automate-semantic-releases`](https://github.com/aquine-kujaruk/openspec-schemas/issues/183)

A merge to the primary branch SHALL derive the next version from the changes since the last source release. A fix SHALL increment the patch, a feature SHALL increment the minor version and a breaking change SHALL increment the major version. A merge with documentation changes alone SHALL leave the released version unchanged. A release SHALL identify one version in the tagged source, the tagged manifest and every package it publishes.

#### Scenario Outline: Merging `<change>` after `<previous>` yields `<result>`

- **GIVEN** the latest source release is `<previous>` <!-- latestSourceRelease -->
- **WHEN** a change classified as `<change>` is merged to the primary branch <!-- classifiedChangeMerged -->
- **THEN** the release outcome is `<result>` <!-- automaticReleaseOutcome -->

##### Examples:

  | previous | change        | result                              |
  | 0.17.0   | fix           | v0.17.1 and packages-v0.17.1        |
  | 0.17.0   | feature       | v0.18.0 and packages-v0.18.0        |
  | 0.17.0   | breaking      | v1.0.0 and packages-v1.0.0          |
  | 0.17.0   | documentation | the released version stays at 0.17.0 |
