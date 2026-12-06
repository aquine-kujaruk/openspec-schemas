## Purpose

Judging what an agent is about to send to the repository's history before it commits or pushes: a file that enters history must have a place in the project, tool scratch output never enters it, and files the history already holds are never judged.

## ADDED Requirements

### Requirement: A commit or a push carries only files the project has a place for

`@by:agent`

When an agent is about to commit or push, the guard SHALL judge every file that would enter the history for the first time. It SHALL allow a file inside a product's roots or folder, inside a restricted area, inside a part of the harness, among the files the package names as every project's own (its manifest, its lockfiles and its instruction files), inside a committable area the project declares, or among the files the schema of an active change declares. It SHALL refuse any other file.

#### Scenario Outline: committing the new file `<path>` is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the committable areas `<areas>` the project declares <!-- committableAreas -->
- **WHEN** an agent is about to commit the new file `<path>` <!-- aboutToCommit -->
- **THEN** the commit is `<verdict>` <!-- commitVerdict -->

##### Examples:

  | roots | areas   | path                                         | verdict |
  | ----- | ------- | -------------------------------------------- | ------- |
  | src/* | none    | src/orders/domain/order.entity.ts            | allowed |
  | src/* | none    | openspec/changes/add-orders/plan.md          | allowed |
  | src/* | none    | pnpm-lock.yaml                               | allowed |
  | src/* | none    | checkout-screenshot.png                      | refused |
  | src/* | none    | notes/session-log.md                         | refused |
  | src/* | scripts | scripts/seed.ts                              | allowed |
  | src/* | none    | openspec/changes/add-orders/scratch-notes.md | refused |
  | src/* | none    | openspec/changes/no-such-change/plan.md      | refused |

### Requirement: Tool scratch output never enters the history

`@by:agent`

The guard SHALL refuse a file inside a place the package names as tool scratch output, wherever it sits, even inside a product's roots or a committable area, and SHALL refuse a file the project's ignore rules match that the command, or an earlier command, added by force. A committable area SHALL NOT open a place of scratch output.

#### Scenario Outline: committing `<path>` with the committable areas `<areas>` is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the committable areas `<areas>` the project declares <!-- committableAreas -->
- **WHEN** an agent is about to commit the new file `<path>` <!-- aboutToCommit -->
- **THEN** the commit is `<verdict>` <!-- commitVerdict -->

##### Examples:

  | roots  | areas           | path                                   | verdict |
  | ------ | --------------- | -------------------------------------- | ------- |
  | apps/* | none            | .playwright-cli/console-2026-12-06.log | refused |
  | apps/* | none            | .impeccable/critique.md                | refused |
  | apps/* | none            | apps/web/test-results/run/trace.zip    | refused |
  | apps/* | none            | apps/web/playwright-report/index.html  | refused |
  | apps/* | .playwright-cli | .playwright-cli/page.yml               | refused |

#### Scenario Outline: adding the ignored file `<path>` by force is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the project's ignore rules match `<path>` <!-- ignoredByProject -->
- **WHEN** an agent is about to add `<path>` by force and commit it <!-- aboutToForceCommit -->
- **THEN** the commit is `<verdict>` <!-- commitVerdict -->

##### Examples:

  | roots | path         | verdict |
  | ----- | ------------ | ------- |
  | src/* | .env         | refused |
  | src/* | dist/main.js | refused |

#### Scenario Outline: committing the ignored file `<path>` an earlier command staged by force is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the project's ignore rules match `<path>` <!-- ignoredByProject -->
- **AND** an earlier command staged `<path>` by force <!-- stagedByForce -->
- **WHEN** an agent is about to run `<command>` <!-- aboutToRun -->
- **THEN** the command is `<verdict>` <!-- commandVerdict -->

##### Examples:

  | roots | path                    | command         | verdict |
  | ----- | ----------------------- | --------------- | ------- |
  | src/* | src/generated/client.js | git commit -m x | refused |

### Requirement: Files the history already holds are never judged

`@by:agent`

The guard SHALL judge only files that would enter the history for the first time. A change to a file the history already holds, or its deletion, SHALL be allowed wherever the file sits, so generated files a project keeps in its history (replay caches, lockfiles, consolidated artifacts) pass as before.

#### Scenario Outline: committing a `<change>` to the tracked file `<path>` is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the history already holds `<path>` <!-- trackedFile -->
- **WHEN** an agent is about to commit a `<change>` to `<path>` <!-- aboutToCommitTracked -->
- **THEN** the commit is `<verdict>` <!-- commitVerdict -->

##### Examples:

  | roots  | change       | path                                 | verdict |
  | ------ | ------------ | ------------------------------------ | ------- |
  | apps/* | modification | apps/web/.e2e/cache/desk-replay.json | allowed |
  | apps/* | modification | pnpm-lock.yaml                       | allowed |
  | apps/* | modification | CONTRIBUTING.md                      | allowed |
  | apps/* | deletion     | notes/old-log.md                     | allowed |

### Requirement: A push carries only files a commit could carry

`@by:agent`

When an agent is about to push, the guard SHALL judge, by the rules of a commit, every file that the commits the remote lacks add to the history, including a file a later unpushed commit deletes, whoever made those commits, and SHALL refuse the push when it would refuse any of them. A command that both commits and pushes SHALL be judged as both.

#### Scenario Outline: pushing commits that add `<paths>` is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** local commits the remote lacks that add `<paths>` <!-- unpushedCommitsAdd -->
- **WHEN** an agent is about to push <!-- aboutToPush -->
- **THEN** the push is `<verdict>` <!-- pushVerdict -->

##### Examples:

  | roots | paths                                                    | verdict |
  | ----- | -------------------------------------------------------- | ------- |
  | src/* | src/orders/index.ts, openspec/changes/add-orders/plan.md | allowed |
  | src/* | src/orders/index.ts, .playwright-cli/console.log         | refused |

#### Scenario Outline: running `<command>` with unpushed commits that add `<paths>` is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** local commits the remote lacks that add `<paths>` <!-- unpushedCommitsAdd -->
- **WHEN** an agent is about to run `<command>` <!-- aboutToRun -->
- **THEN** the command is `<verdict>` <!-- commandVerdict -->

##### Examples:

  | roots | paths                       | command                      | verdict |
  | ----- | --------------------------- | ---------------------------- | ------- |
  | src/* | src/orders/index.ts         | git commit -m x && git push  | allowed |
  | src/* | .playwright-cli/console.log | git commit -m x && git push  | refused |
  | src/* | .playwright-cli/console.log | git push origin feature:main | refused |

### Requirement: A refused commit says what to do with each file

`@by:agent`

When the guard refuses a commit or a push, it SHALL name each refused file and say what to do with it: tool scratch output is deleted or left out of the commit, and a file of a kind the change needs is placed in a product or a declared area, or the person declares its place in the factory configuration. It SHALL tell the agent never to bypass the guard.

#### Scenario Outline: a refused commit of `<path>` tells the agent to `<advice>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **WHEN** an agent is about to commit the new file `<path>` <!-- aboutToCommit -->
- **THEN** the refusal names `<path>` and tells the agent to `<advice>` <!-- refusalAdvises -->

##### Examples:

  | roots | path                        | advice                                              |
  | ----- | --------------------------- | --------------------------------------------------- |
  | src/* | .playwright-cli/console.log | leave it out of the commit and delete it            |
  | src/* | notes/session-log.md        | ask the person to declare its place or leave it out |

### Requirement: A command that neither commits nor pushes is not judged

`@by:agent`

The guard SHALL allow, without reading the project, any command that does not commit or push. It SHALL read a command wrapped in a shell through its script, and when it cannot tell what a committing command stages, it SHALL judge every untracked file the ignore rules do not match. The person's own commits and pushes, made outside an agent, SHALL NOT pass through the guard.

#### Scenario Outline: the command `<command>` is `<verdict>` with `<stray>` stray file(s)

- **GIVEN** `<stray>` untracked file(s) outside every place <!-- strayFiles -->
- **WHEN** an agent is about to run `<command>` <!-- aboutToRun -->
- **THEN** the command is `<verdict>` <!-- commandVerdict -->

##### Examples:

  | stray | command                                      | verdict |
  | ----- | -------------------------------------------- | ------- |
  | 2     | git status                                   | allowed |
  | 2     | pnpm run check                               | allowed |
  | 2     | git add -A && git commit -m x                | refused |
  | 0     | git add -A && git commit -m x                | allowed |
  | 2     | bash -lc 'git add -A && git commit -m x'     | refused |
  | 2     | git -c user.name=x add -A && git commit -m x | refused |
  | 2     | git add $(cat list) && git commit -m x       | refused |
  | 2     | git commit -am x                             | allowed |
