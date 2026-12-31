# factory/maintenance/maintain-equipment Specification

## Purpose
Setting a project up after a built package is installed: the command pinned in the project, every packaged schema resolvable, and a report of what the flow needs and the project lacks. Setup repairs what the package owns and only reports what the project must supply.

## Requirements

### Requirement: Setup pins the command at the version the skills name

`@by:agent`

When setup runs with repair, the project SHALL depend on the command, as a development dependency recorded in its lockfile, at exactly the version the installed skills name. When it already does, setup SHALL leave the dependency as it is.

#### Scenario Outline: the command goes from `<before>` to `<after>` when the skills name `<skillsVersion>`

- **GIVEN** a project whose installed skills name the command version `<skillsVersion>` <!-- skillsNameCommandVersion -->
- **AND** the project depends on the command at `<before>` <!-- commandDependencyBefore -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** the project depends on the command at `<after>` <!-- commandDependencyAfter -->
- **AND** its lockfile records the command at `<after>` <!-- lockfileRecordsCommand -->

##### Examples:

  | skillsVersion | before | after |
  | ------------- | ------ | ----- |
  | 1.2.0         | none   | 1.2.0 |
  | 1.2.0         | 1.2.0  | 1.2.0 |
  | 1.3.0         | 1.2.0  | 1.3.0 |

### Requirement: Setup makes every packaged schema resolvable

`@by:agent`

After setup with repair, the project SHALL resolve every schema the installed package holds. When the project has no default schema, setup SHALL make the package's first schema the default; when it has one, setup SHALL keep it.

#### Scenario Outline: `<schema>` resolves and the default goes from `<defaultBefore>` to `<defaultAfter>`

- **GIVEN** a project with an installed package holding the schemas `<schemas>` <!-- installedPackageHolds -->
- **AND** the project's default schema is `<defaultBefore>` <!-- defaultSchemaBefore -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** the project resolves the schema `<schema>` to the installed package <!-- projectResolvesSchema -->
- **AND** the project's default schema is `<defaultAfter>` <!-- defaultSchemaAfter -->

##### Examples:

  | schemas                        | defaultBefore | schema          | defaultAfter  |
  | ------------------------------ | ------------- | --------------- | ------------- |
  | clean-cli                  | none          | clean-cli   | clean-cli |
  | clean-cli, legacy-to-specs | none          | legacy-to-specs | clean-cli |
  | clean-cli, legacy-to-specs | spec-driven   | legacy-to-specs | spec-driven   |

### Requirement: Setup without repair reports and changes nothing

`@by:agent` [`@origin:2026-12-04-checks-run-their-tool`](https://github.com/aquine-kujaruk/openspec-schemas/issues/307)

When setup runs without repair, it SHALL report each thing the flow needs and the project lacks, SHALL exit with status 1 when it reports any, and SHALL change no file of the project.

#### Scenario Outline: a project lacking `<requirement>` is reported and left as it was

- **GIVEN** a project lacking `<requirement>` <!-- projectLacking -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->
- **AND** `<changedFiles>` file(s) of the project changed <!-- projectFilesChanged -->

##### Examples:

  | requirement        | report  | status | changedFiles |
  | ------------------ | ------- | ------ | ------------ |
  | the pinned command | missing | 1      | 0            |
  | a schema link      | missing | 1      | 0            |
  | a test runner      | missing | 1      | 0            |
  | a type checker     | missing | 1      | 0            |
  | the type definitions | missing | 1    | 0            |

### Requirement: Setup repairs only what the package owns

From the plan [2026-12-30-only-claude](https://github.com/aquine-kujaruk/openspec-schemas/issues/558). <!-- @origin:2026-12-30-only-claude @by:agent -->

When setup runs with repair, it SHALL repair the pinned command, the schema links, the consolidated roots and the scratch ignore block, and SHALL still report as missing what the project must supply itself: its test runner, its type checker and the type definitions the package declares.

#### Scenario Outline: `<requirement>` is `<report>` after setup with repair

- **GIVEN** a project lacking `<requirement>` <!-- projectLacking -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | requirement              | report   | status |
  | ------------------------ | -------- | ------ |
  | the pinned command       | repaired | 0      |
  | a schema link            | repaired | 0      |
  | the consolidated roots   | repaired | 0      |
  | the scratch ignore block | repaired | 0      |
  | a test runner            | missing  | 1      |
  | a type checker           | missing  | 1      |
  | the type definitions     | missing  | 1      |

### Requirement: Skills and command of different versions are reported as drift

`@by:agent`

When the installed skills name a version of the command other than the one the project depends on, setup without repair SHALL report the drift naming both versions.

#### Scenario Outline: skills at `<skillsVersion>` and the command at `<before>` are reported as drift

- **GIVEN** a project whose installed skills name the command version `<skillsVersion>` <!-- skillsNameCommandVersion -->
- **AND** the project depends on the command at `<before>` <!-- commandDependencyBefore -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports the drift from `<before>` to `<skillsVersion>` <!-- reportsDrift -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | skillsVersion | before | status |
  | ------------- | ------ | ------ |
  | 1.3.0         | 1.2.0  | 1      |

### Requirement: Every agent the package names has the flow

From the plan [2026-12-30-only-claude](https://github.com/aquine-kujaruk/openspec-schemas/issues/558). <!-- @origin:2026-12-30-only-claude @by:person -->

The project SHALL have the phase skills, the flow instruction and the guards in the place Claude Code reads each of them. Setup SHALL report each of those it does not find, and SHALL ask for none of them in the place of another agent.

#### Scenario Outline: `<piece>` missing for `<agent>` is reported

- **GIVEN** a project with an installed package naming the agents `<agents>` <!-- installedPackageNamesAgents -->
- **AND** the project lacks `<piece>` for the agent `<agent>` <!-- projectLacksPieceForAgent -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<piece>` as missing for the agent `<agent>` <!-- reportsPieceMissingForAgent -->

##### Examples:

  | agents | piece                | agent  |
  | ------ | -------------------- | ------ |
  | claude | the phase skills     | claude |
  | claude | the flow instruction | claude |
  | claude | the guards           | claude |

### Requirement: Setup notes a key a runbook needs and the environment lacks

`@by:agent`

Setup SHALL report as a note each key that a consolidated procedure names in its keys and that neither the process environment nor the project's `.env` holds, naming the procedure. A note SHALL NOT change the exit status. Setup SHALL NOT repair a missing key.

#### Scenario Outline: the key `<key>` of `<slug>`, `<presence>`, is reported `<report>` without repair

- **GIVEN** a consolidated procedure `<slug>` needing the key `<key>` <!-- runbookNeedsKey -->
- **AND** the key `<key>` is `<presence>` <!-- keyPresence -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | slug            | key              | presence           | requirement          | report       | status |
  | --------------- | ---------------- | ------------------ | -------------------- | ------------ | ------ |
  | invoices-access | INVOICES_API_KEY | absent             | the key of a runbook | note         | 0      |
  | invoices-access | INVOICES_API_KEY | in .env            | the key of a runbook | not reported | 0      |
  | invoices-access | INVOICES_API_KEY | in the environment | the key of a runbook | not reported | 0      |

#### Scenario Outline: the key `<key>` of `<slug>`, `<presence>`, is reported `<report>` after repair

- **GIVEN** a consolidated procedure `<slug>` needing the key `<key>` <!-- runbookNeedsKey -->
- **AND** the key `<key>` is `<presence>` <!-- keyPresence -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | slug            | key              | presence | requirement          | report | status |
  | --------------- | ---------------- | -------- | -------------------- | ------ | ------ |
  | invoices-access | INVOICES_API_KEY | absent   | the key of a runbook | note   | 0      |

### Requirement: Setup reports the end-to-end tools a web product lacks

From the plan [2026-12-30-only-claude](https://github.com/aquine-kujaruk/openspec-schemas/issues/558). <!-- @origin:2026-12-30-only-claude @by:person -->

For each product whose platform is `web`, setup SHALL report as `missing` each end-to-end package the package pins (`e2e`, `@e2e-dev/web`, `@e2e-dev/acp` and `@agentclientprotocol/claude-agent-acp`, which starts Claude Code for the steps) that the project does not declare at that version, naming the version, and SHALL report a Node older than the tool needs. A product of any other platform SHALL NOT be asked for them. Setup SHALL NOT install them.

#### Scenario Outline: a `<platform>` product whose project declares `<declared>` is reported `<report>`

- **GIVEN** a product of platform `<platform>` <!-- productOfPlatform -->
- **AND** the project declares `<declared>` <!-- projectDeclaresPackages -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | platform | declared                                                                                         | requirement         | report       | status |
  | -------- | ------------------------------------------------------------------------------------------------ | ------------------- | ------------ | ------ |
  | web      | nothing                                                                                          | the end-to-end tool | missing      | 1      |
  | web      | e2e@0.22.0, @e2e-dev/web@0.15.4, @e2e-dev/acp@0.1.0, @agentclientprotocol/claude-agent-acp@0.120.1 | the end-to-end tool | not reported | 0      |
  | web      | e2e@0.22.0, @e2e-dev/web@0.15.4, @e2e-dev/acp@0.1.0                                              | the end-to-end tool | missing      | 1      |
  | web      | e2e@0.23.1, @e2e-dev/web@0.15.4, @e2e-dev/acp@0.1.0, @agentclientprotocol/claude-agent-acp@0.120.1 | the end-to-end tool | missing      | 1      |
  | node     | nothing                                                                                          | the end-to-end tool | not reported | 0      |

### Requirement: Setup flags a runbook that runs what the project no longer has

`@by:agent`

Setup SHALL report as `suspect` each consolidated procedure whose inline or fenced code runs a package script, a binary or a file the project does not have, naming the procedure, its file, the command and what is missing. It SHALL judge a script run through `pnpm run`, `pnpm`, `npm run` or `yarn` against the scripts of the root's and every product's `package.json`, a binary run through `pnpm exec` or `npx` against their installed binaries, and a file run by relative path or given to `node`, `tsx`, `bash` or `sh` against the repository. It SHALL NOT judge a package fetched at a version (`npx <package>@<version>`, `pnpm dlx`), nor any other tool. A suspect SHALL NOT change the exit status, and setup SHALL NOT repair it.

#### Scenario Outline: a runbook that runs `<command>` where the project holds `<holding>` is reported `<report>`

- **GIVEN** a consolidated procedure `<slug>` whose steps run `<command>` <!-- runbookRuns -->
- **AND** the project holds `<holding>` <!-- projectHolds -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | slug       | command                       | holding                         | requirement       | report       | status |
  | ---------- | ----------------------------- | ------------------------------- | ----------------- | ------------ | ------ |
  | local-run  | pnpm run start                | the script dev                  | a suspect runbook | suspect      | 0      |
  | local-run  | pnpm run dev                  | the script dev                  | a suspect runbook | not reported | 0      |
  | local-run  | pnpm dev                      | the script dev                  | a suspect runbook | not reported | 0      |
  | local-run  | pnpm exec react-scripts start | the binary vite                 | a suspect runbook | suspect      | 0      |
  | local-run  | pnpm exec vite                | the binary vite                 | a suspect runbook | not reported | 0      |
  | local-run  | npx create-vite@5.5.0 web     | nothing                         | a suspect runbook | not reported | 0      |
  | seed-local | node scripts/seed.mjs         | the file scripts/load.mjs       | a suspect runbook | suspect      | 0      |
  | seed-local | ./scripts/seed.sh             | the file scripts/seed.sh        | a suspect runbook | not reported | 0      |
  | prod-logs  | kubectl logs deploy/api       | nothing                         | a suspect runbook | not reported | 0      |

#### Scenario Outline: a runbook that runs `<command>` is still reported `<report>` after repair

- **GIVEN** a consolidated procedure `<slug>` whose steps run `<command>` <!-- runbookRuns -->
- **AND** the project holds `<holding>` <!-- projectHolds -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | slug      | command        | holding        | requirement       | report  | status |
  | --------- | -------------- | -------------- | ----------------- | ------- | ------ |
  | local-run | pnpm run start | the script dev | a suspect runbook | suspect | 0      |

### Requirement: Setup reports the rules an update changed and the project breaks

`@by:person` [`@origin:2026-11-28-doctor-reports-changed-rules`](https://github.com/aquine-kujaruk/openspec-schemas/issues/195)

When the installed package's rules ledger differs from the one the project last passed, setup SHALL report as `outdated` each added or changed deterministic rule the project's code breaks, naming the rule and its files, SHALL note each changed rule the project passes and each removed rule, and SHALL exit with status 1 while any rule is `outdated`. Repair SHALL NOT clear an `outdated` rule; a passing check SHALL record the new ledger and end the report.

#### Scenario Outline: a rule that is `<change>` and that the code `<state>` is reported `<report>`

- **GIVEN** a project that last passed its check under a ledger where rule `<rule>` was `<before>` <!-- recordedLedger -->
- **AND** the installed package's ledger has rule `<rule>` `<change>` <!-- installedLedger -->
- **AND** the project's code `<state>` rule `<rule>` <!-- codeAgainstRule -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | rule          | before  | change    | state    | requirement   | report       | status |
  | ------------- | ------- | --------- | -------- | ------------- | ------------ | ------ |
  | code-breathes | absent  | added     | breaks   | code-breathes | outdated     | 1      |
  | code-breathes | absent  | added     | passes   | code-breathes | note         | 0      |
  | code-breathes | present | changed   | breaks   | code-breathes | outdated     | 1      |
  | code-breathes | present | unchanged | breaks   | code-breathes | not reported | 0      |
  | code-breathes | present | removed   | passes   | code-breathes | note         | 0      |

#### Scenario Outline: an outdated rule is still `<report>` after repair

- **GIVEN** a project that last passed its check under a ledger where rule `<rule>` was `<before>` <!-- recordedLedger -->
- **AND** the installed package's ledger has rule `<rule>` `<change>` <!-- installedLedger -->
- **AND** the project's code `<state>` rule `<rule>` <!-- codeAgainstRule -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | rule          | before | change | state  | requirement   | report   | status |
  | ------------- | ------ | ------ | ------ | ------------- | -------- | ------ |
  | code-breathes | absent | added  | breaks | code-breathes | outdated | 1      |

### Requirement: Setup notes each legacy product while it stands

`@by:person` [`@origin:2026-12-01-legacy-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/287)

For each product `factory.config.ts` marks as legacy, setup SHALL print a note that names the product, says that no check runs over it, and says that its migration ends by deleting it or by keeping it on purpose while it serves production. The note SHALL NOT change the exit status, and setup SHALL NOT repair it.

#### Scenario Outline: setup with the products `<products>` notes `<note>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it notes `<note>` <!-- setupNotes -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | products                                                   | note                                | status |
  | ---------------------------------------------------------- | ----------------------------------- | ------ |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | the product api-legacy is legacy    | 0      |
  | api at apps/api, worker at apps/worker                     | nothing about a legacy product      | 0      |

### Requirement: Setup keeps tool scratch output out of the history through the project's ignore file

`@by:agent` [`@origin:2026-12-06-commit-guard`](https://github.com/aquine-kujaruk/openspec-schemas/issues/332)

The project's ignore file SHALL hold, as one marked section the package owns, every place the package names as tool scratch output. Setup without repair SHALL report the section as missing when the file lacks it, and as drift when it differs from the package's list. Setup with repair SHALL write the section, creating the file when the project has none, SHALL keep every line the project wrote outside it, and running it again SHALL NOT add the section a second time.

#### Scenario Outline: an ignore file with `<ownLines>` own line(s) and a `<section>` section holds `<copies>` current section(s)

- **GIVEN** a project whose ignore file holds `<ownLines>` line(s) of its own <!-- ignoreFileWithOwnLines -->
- **AND** its scratch ignore block is `<section>` <!-- scratchBlockIs -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** the ignore file holds the current scratch ignore block `<copies>` time(s) <!-- ignoreFileHoldsScratchBlock -->
- **AND** the ignore file holds `<ownLinesAfter>` line(s) of the project's own <!-- ignoreFileOwnLines -->

##### Examples:

  | ownLines | section  | copies | ownLinesAfter |
  | -------- | -------- | ------ | ------------- |
  | 0        | absent   | 1      | 0             |
  | 4        | absent   | 1      | 4             |
  | 4        | current  | 1      | 4             |
  | 4        | outdated | 1      | 4             |

#### Scenario Outline: `<requirement>` in a `<section>` state is reported as `<report>`

- **GIVEN** a project whose ignore file holds `<ownLines>` line(s) of its own <!-- ignoreFileWithOwnLines -->
- **AND** its scratch ignore block is `<section>` <!-- scratchBlockIs -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->

##### Examples:

  | ownLines | section  | requirement              | report  |
  | -------- | -------- | ------------------------ | ------- |
  | 4        | absent   | the scratch ignore block | missing |
  | 4        | outdated | the scratch ignore block | drift   |

### Requirement: The working copy of a change in GitHub stays out of the history

`@by:agent` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

In a project whose artifacts live in GitHub, the section of the ignore file the package owns SHALL also hold the plan, the delta specs and the records of open changes, and SHALL NOT hold their spikes or the archive. In a project whose artifacts live in the local folder it SHALL hold none of them.

#### Scenario Outline: with artifacts in `<place>`, `<file>` is `<tracked>`

- **GIVEN** a project whose artifacts live in `<place>` <!-- artifactsLiveIn -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** the file `<file>` is `<tracked>` <!-- fileIsTracked -->

##### Examples:

  | place            | file                                                 | tracked          |
  | ---------------- | ---------------------------------------------------- | ---------------- |
  | GitHub           | openspec/changes/add-orders/plan.md                  | ignored          |
  | GitHub           | openspec/changes/add-orders/specs/orders/list/spec.md | ignored         |
  | GitHub           | openspec/changes/add-orders/spikes/orders.html       | in the history   |
  | GitHub           | openspec/changes/archive/2026-12-01-add-orders/plan.md | in the history |
  | the local folder | openspec/changes/add-orders/plan.md                  | in the history   |

### Requirement: Setup reports a checkout that cannot reach the decision model

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @by:person -->

Setup SHALL report as `missing`, under `the key of the decision model`, each variable the project configures for its decision model that neither the process environment nor the project's `.env` holds, and SHALL exit with status 1. It SHALL report it once, and SHALL NOT also note it as the key of a runbook. When the checkout holds `OPENAI_API_KEY` and not that variable, the finding SHALL say that the decision model moved and SHALL name the upgrade guide. When the project's configuration names `OPENAI_API_KEY` as that variable, the finding SHALL say to remove that line. Setup SHALL NOT repair a missing key.

#### Scenario Outline: a project that configures `<variable>` and holds `<held>` has the key of the decision model reported `<report>`, saying `<detail>`

- **GIVEN** a project whose decision model reads its key from `<variable>` <!-- decisionModelReadsFrom -->
- **AND** the checkout holds `<held>` <!-- checkoutHoldsKeys -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** it reports `the key of the decision model` as `<report>` <!-- reportsDecisionModelKeyAs -->
- **AND** the finding says `<detail>` <!-- findingSays -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | variable          | held                                   | report       | detail                          | status |
  | ----------------- | -------------------------------------- | ------------ | ------------------------------- | ------ |
  | OPEN_CODE_API_KEY | OPEN_CODE_API_KEY in .env              | not reported | nothing                         | 0      |
  | OPEN_CODE_API_KEY | OPEN_CODE_API_KEY in the environment   | not reported | nothing                         | 0      |
  | OPEN_CODE_API_KEY | no key                                 | missing      | where the key is set            | 1      |
  | OPEN_CODE_API_KEY | OPENAI_API_KEY in .env                 | missing      | the model moved, and the guide  | 1      |
  | OPENAI_API_KEY    | OPENAI_API_KEY in .env                 | missing      | the line of the configuration   | 1      |

### Requirement: Setup brings the environment file of the original checkout into a worktree

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @by:person -->

In a checkout that is a worktree of another and holds no `.env`, while the original checkout holds one, setup SHALL report `the environment file of a worktree` as `missing`, and with repair SHALL copy that file into the checkout, with its mode. Setup SHALL NOT write over a `.env` the checkout holds, SHALL NOT print what the file holds, and SHALL report nothing in the original checkout itself.

#### Scenario Outline: in `<checkout>` whose own .env is `<own>` and whose original checkout has `<original>`, the file is reported `<report>` and repair leaves `<repaired>`

- **GIVEN** setup runs in `<checkout>` <!-- setupRunsIn -->
- **AND** its own .env is `<own>` <!-- ownEnvironmentFile -->
- **AND** the original checkout has `<original>` <!-- originalEnvironmentFile -->
- **WHEN** setup runs without repair, and then with it <!-- runSetupThenRepair -->
- **THEN** it reports `the environment file of a worktree` as `<report>` <!-- reportsEnvironmentFileAs -->
- **AND** repair leaves `<repaired>` <!-- repairLeaves -->

##### Examples:

  | checkout              | own                | original   | report       | repaired                       |
  | --------------------- | ------------------ | ---------- | ------------ | ------------------------------ |
  | a worktree            | absent             | a .env     | missing      | a copy of the original's .env  |
  | a worktree            | a file of its own  | a .env     | not reported | its own file as it was         |
  | a worktree            | absent             | no .env    | not reported | no .env                        |
  | the original checkout | absent             | no .env    | not reported | no .env                        |

### Requirement: Setup reports what is left of an agent the package no longer installs for

From the plan [2026-12-30-only-claude](https://github.com/aquine-kujaruk/openspec-schemas/issues/558). <!-- @origin:2026-12-30-only-claude @by:person -->

The package installs for Claude Code alone. In a project that an earlier release installed for another agent, setup SHALL report as `drift`, under `a retired agent`, each thing of that agent the package or its package manager wrote and the project still holds: the agent among the targets of the package manager's manifest, the flow instruction's section in the agent's instruction file, the skills the package manager deployed for it, its guards that call the command, and a guards file that holds no guard. Setup SHALL NOT report a file in those places that neither of them wrote.

#### Scenario Outline: a project that still holds `<leftover>` has `<requirement>` reported `<report>`

- **GIVEN** a project that an earlier release installed for the agent `codex` <!-- projectInstalledForRetiredAgent -->
- **AND** the project still holds `<leftover>` <!-- projectStillHolds -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | leftover                                         | requirement     | report       | status |
  | ------------------------------------------------ | --------------- | ------------ | ------ |
  | the target codex in apm.yml                      | a retired agent | drift        | 1      |
  | the flow instruction's section in AGENTS.md      | a retired agent | drift        | 1      |
  | deployed skills under .agents/skills             | a retired agent | drift        | 1      |
  | guards under .codex that call the command        | a retired agent | drift        | 1      |
  | a .codex/hooks.json that holds no guard          | a retired agent | drift        | 1      |
  | a file of its own under .codex                   | a retired agent | not reported | 0      |
  | a skill of its own under .agents/skills          | a retired agent | not reported | 0      |
  | nothing of that agent                            | a retired agent | not reported | 0      |

### Requirement: Setup with repair removes only what the package wrote for a retired agent

From the plan [2026-12-30-only-claude](https://github.com/aquine-kujaruk/openspec-schemas/issues/558). <!-- @origin:2026-12-30-only-claude @by:person -->

When setup runs with repair, it SHALL take the retired agent out of the targets of the package manager's manifest, SHALL remove the flow instruction's section from the agent's instruction file and SHALL remove a guards file of that agent that holds no guard, with its folder when nothing else is in it. It SHALL keep every line and every file the project wrote, and SHALL remove an instruction file only when the section was all it held. It SHALL NOT delete what the package manager deployed: it SHALL go on reporting it, saying that installing the package again removes it.

#### Scenario Outline: `<leftover>` is `<report>` after setup with repair

- **GIVEN** a project that an earlier release installed for the agent `codex` <!-- projectInstalledForRetiredAgent -->
- **AND** the project still holds `<leftover>` <!-- projectStillHolds -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | leftover                                    | requirement     | report   | status |
  | ------------------------------------------- | --------------- | -------- | ------ |
  | the target codex in apm.yml                 | a retired agent | repaired | 0      |
  | the flow instruction's section in AGENTS.md | a retired agent | repaired | 0      |
  | a .codex/hooks.json that holds no guard     | a retired agent | repaired | 0      |
  | deployed skills under .agents/skills        | a retired agent | drift    | 1      |
  | guards under .codex that call the command   | a retired agent | drift    | 1      |

#### Scenario Outline: an instruction file with `<ownLines>` own line(s) is `<fileAfter>` after the repair

- **GIVEN** a project that an earlier release installed for the agent `codex` <!-- projectInstalledForRetiredAgent -->
- **AND** its instruction file holds the flow instruction's section and `<ownLines>` line(s) of its own <!-- retiredInstructionFileWithOwnLines -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** that file is `<fileAfter>` <!-- retiredInstructionFileIs -->
- **AND** that file holds the flow instruction `<copies>` time(s) <!-- instructionFileHoldsFlowInstruction -->
- **AND** that file holds `<ownLinesAfter>` line(s) of the project's own <!-- instructionFileOwnLines -->

##### Examples:

  | ownLines | fileAfter | copies | ownLinesAfter |
  | -------- | --------- | ------ | ------------- |
  | 3        | present   | 0      | 3             |
  | 0        | absent    | 0      | 0             |

#### Scenario Outline: `<ownFile>` of the project is `<fileAfter>` after the repair

- **GIVEN** a project that an earlier release installed for the agent `codex` <!-- projectInstalledForRetiredAgent -->
- **AND** the project still holds `<leftover>` <!-- projectStillHolds -->
- **AND** the project wrote `<ownFile>` <!-- projectWroteFile -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** the file `<ownFile>` is `<fileAfter>` <!-- projectFileIs -->

##### Examples:

  | leftover                                | ownFile                          | fileAfter |
  | --------------------------------------- | -------------------------------- | --------- |
  | a .codex/hooks.json that holds no guard | .codex/config.toml               | present   |
  | deployed skills under .agents/skills    | .agents/skills/deploy/SKILL.md   | present   |

### Requirement: Setup reports an end-to-end configuration that runs its steps on another agent

From the plan [2026-12-30-only-claude](https://github.com/aquine-kujaruk/openspec-schemas/issues/558). <!-- @origin:2026-12-30-only-claude @by:person -->

For each product whose platform is `web`, setup SHALL report as `missing`, under `the end-to-end tool`, an end-to-end configuration whose steps run on an agent other than Claude Code, naming the file and the executor to use. Setup SHALL NOT change that file, with or without repair. A configuration that names no executor SHALL NOT be reported.

#### Scenario Outline: a web product whose end-to-end steps run on `<executor>` is reported `<report>`

- **GIVEN** a product of platform `web` <!-- webProduct -->
- **AND** its end-to-end configuration runs its steps on `<executor>` <!-- e2eConfigurationRunsOn -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->
- **AND** `<changedFiles>` file(s) of the project changed <!-- projectFilesChanged -->

##### Examples:

  | executor    | requirement         | report       | status | changedFiles |
  | ----------- | ------------------- | ------------ | ------ | ------------ |
  | codex       | the end-to-end tool | missing      | 1      | 0            |
  | claudeCode  | the end-to-end tool | not reported | 0      | 0            |
  | no executor | the end-to-end tool | not reported | 0      | 0            |

### Requirement: Setup reports what an earlier release left of the kept check of a module, and a clone that lacks history

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

Setup SHALL report as `drift`, under `module packages`, each `vite.config.ts` of a module that holds the kept check an earlier release generated. Setup with repair SHALL remove a file that is exactly what the package generated, and SHALL leave and name a file that was edited by hand. It SHALL report as `drift`, under `history`, a clone that lacks commits of its history, since what they attest cannot be read, and its repair SHALL fetch them. It SHALL report nothing for a product no commit attests yet. It SHALL NOT ask a project for the workspace tool.

#### Scenario Outline: a project that holds `<leftover>` has `<requirement>` reported `<report>`, and repair leaves it `<repaired>`

- **GIVEN** a project of one product with module packages whose module billing holds `<leftover>` <!-- projectHoldsLeftover -->
- **WHEN** setup runs without repair, and then with it <!-- runSetupThenRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** repair leaves it `<repaired>` <!-- repairLeaves -->

##### Examples:

  | leftover                                                  | requirement     | report       | repaired       |
  | --------------------------------------------------------- | --------------- | ------------ | -------------- |
  | the vite.config.ts an earlier release generated           | module packages | drift        | removed        |
  | a vite.config.ts edited by hand                           | module packages | drift        | left and named |
  | a clone made with only its last commit                    | history         | drift        | fetched whole  |
  | its whole history and no vite.config.ts                   | history         | not reported | as it was      |
  | no commit that attests anything and no vite.config.ts     | module packages | not reported | as it was      |
  | no declaration of vite-plus and no vite.config.ts         | the workspace tool | not reported | as it was   |

### Requirement: Setup writes the builders and the saved workflows, and reports one that is absent or changed

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

Setup SHALL expect, where Claude Code reads agent types, one builder per workstream of each product the project declares, named `factory-<product>-<workstream>`, or `factory-<workstream>` when it declares none, and the builders `factory-step`, `factory-seams` and `factory-phase`; and, where Claude Code reads saved workflows, each workflow the installed package carries. Each SHALL be the text the installed command carries. A builder SHALL be written with the first model `implement.models` names for it, in this order: the entry of its product and workstream, `<product>/<workstream>`; the entry of its workstream, or of its kind for `factory-seams` and `factory-phase`; the entry `default`. It SHALL be written with no model when none of them names one, so that it runs on the model of the session that starts it, and an entry left empty SHALL count as absent. `factory-step` SHALL be written with the model its entry `step` names, or else the one `default` names, and with no model otherwise. Setup SHALL write no model an order names. Setup SHALL report one that is absent as `missing` and one that differs as `drift`, under `the builders` or `the saved workflows`, and SHALL report as `drift` a file named `factory-…` there that the package does not ship. Setup with repair SHALL write each and remove the last, and SHALL touch no other file of those folders.

#### Scenario Outline: a project with `<products>` that holds `<held>` has `<requirement>` reported `<report>`, and repair leaves `<repaired>`

- **GIVEN** a project of the schema `clean-backend` with `<products>` and an installed package <!-- projectWithProductsInstalled -->
- **AND** it holds `<held>` <!-- projectHoldsHarnessFiles -->
- **WHEN** setup runs without repair, and then with it <!-- runSetupThenRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** repair leaves `<repaired>` <!-- repairLeaves -->

##### Examples:

  | products            | held                                                        | requirement         | report       | repaired                                   |
  | ------------------- | ----------------------------------------------------------- | ------------------- | ------------ | ------------------------------------------ |
  | no product declared | no builder and no workflow                                  | the builders        | missing      | factory-app-domain and the others written  |
  | no product declared | no builder and no workflow                                  | the saved workflows | missing      | factory-implement written                  |
  | the product api     | every builder, named factory-app-domain and the like        | the builders        | missing      | factory-api-app-domain and the others written |
  | no product declared | every builder, factory-step edited by hand                  | the builders        | drift        | factory-step written again                 |
  | no product declared | every builder and a file factory-old.md                     | the builders        | drift        | factory-old.md removed                     |
  | no product declared | every builder, the workflow and its own agent reviewer.md   | the builders        | not reported | reviewer.md as it was                      |

#### Scenario Outline: a project with `<products>` whose `implement.models` holds `<models>` has the builder `<builder>` written with `<model>`

- **GIVEN** a project with `<products>` whose configuration holds `<models>` in `implement.models` <!-- projectHoldsModels -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** the builder `<builder>` is written with `<model>` <!-- builderWrittenWithModel -->

##### Examples:

  | products            | models                                                   | builder                | model              |
  | ------------------- | -------------------------------------------------------- | ---------------------- | ------------------ |
  | no product declared | nothing                                                  | factory-app-domain     | no line of a model |
  | no product declared | app-domain: sonnet                                       | factory-app-domain     | the model sonnet   |
  | no product declared | default: opus                                            | factory-app-domain     | the model opus     |
  | no product declared | default: opus, app-domain: sonnet                        | factory-app-domain     | the model sonnet   |
  | no product declared | default: opus, app-domain left empty                     | factory-app-domain     | the model opus     |
  | no product declared | app-domain left empty                                    | factory-app-domain     | no line of a model |
  | the product api     | default: opus, app-domain: sonnet, api/app-domain: haiku | factory-api-app-domain | the model haiku    |
  | the product api     | default: opus, app-domain: sonnet                        | factory-api-app-domain | the model sonnet   |
  | the product api     | default: opus                                            | factory-api-app-domain | the model opus     |
  | no product declared | default: opus                                            | factory-seams          | the model opus     |
  | no product declared | seams: sonnet                                            | factory-seams          | the model sonnet   |
  | no product declared | nothing                                                  | factory-step           | no line of a model |
  | no product declared | default: opus                                            | factory-step           | the model opus     |
  | no product declared | step: sonnet                                             | factory-step           | the model sonnet   |

### Requirement: Setup reports a Claude Code the builders cannot run on

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

Setup SHALL report as `missing`, under `Claude Code`, a Claude Code on the path older than the version the installed package names, with that version. It SHALL report nothing when no Claude Code is on the path.

#### Scenario Outline: with Claude Code `<found>` on the path and `<needed>` needed, setup reports `<report>`

- **GIVEN** an installed package that needs Claude Code `<needed>` <!-- packageNeedsClaudeCode -->
- **AND** the path holds Claude Code `<found>` <!-- pathHoldsClaudeCode -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports Claude Code as `<report>` <!-- reportsClaudeCodeAs -->

##### Examples:

  | needed  | found    | report                    |
  | ------- | -------- | ------------------------- |
  | 2.1.271 | 2.1.358  | not reported              |
  | 2.1.271 | 2.1.271  | not reported              |
  | 2.1.271 | 2.1.200  | missing, naming 2.1.271   |
  | 2.1.271 | nothing  | not reported              |

### Requirement: Setup reports what a build left behind and what still builds by hand

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

Setup SHALL report as `drift`, under `phase checkouts`, each checkout of a phase whose change the project no longer holds open or whose phase is merged, and setup with repair SHALL put it away, keeping a branch that holds work. It SHALL report nothing for the checkout of a phase that is being built. It SHALL report as `suspect` each procedure and each rule of the project's own whose text tells an agent to run `factory stage start`, `factory stage merge` or `git worktree add` for a phase.

#### Scenario Outline: a project that holds `<left>` has it reported `<report>`, and repair leaves `<repaired>`

- **GIVEN** a project with an installed package and every builder written <!-- projectWithEveryBuilder -->
- **AND** it holds `<left>` <!-- projectHoldsLeft -->
- **WHEN** setup runs without repair, and then with it <!-- runSetupThenRepair -->
- **THEN** it is reported `<report>` <!-- leftReported -->
- **AND** repair leaves `<repaired>` <!-- repairLeaves -->

##### Examples:

  | left                                                              | report       | repaired                        |
  | ----------------------------------------------------------------- | ------------ | ------------------------------- |
  | the checkout of phase 2 of a change that is archived              | drift        | no checkout, its branch kept    |
  | the checkout of a merged phase, holding nothing                   | drift        | no checkout and no branch       |
  | the checkout of a phase that is being built                       | not reported | as it was                       |
  | a procedure whose step runs git worktree add for a phase          | suspect      | as it was                       |
  | a rule of its own that says to run factory stage start by hand    | suspect      | as it was                       |
  | the flow instruction the package installs                         | not reported | as it was                       |

### Requirement: Setup reports what verification in stages lacks

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

Setup SHALL expect, beside the builders, the agent types `factory-finder`, `factory-refuter` and `factory-walker`, and SHALL report and repair them as it does a builder. It SHALL report as `missing`, under `a checkpoint`, each checkpoint the project declares badly, with its fault and the repair, and SHALL exit with status 1; repair SHALL NOT touch the configuration, which is the person's. It SHALL note a variable a declared checkpoint needs and the environment lacks.

#### Scenario Outline: a project where `<state>` has `<requirement>` reported `<report>`, and repair leaves it `<repaired>`

- **GIVEN** a project of one `clean-backend` product where `<state>` <!-- projectWhereState -->
- **WHEN** setup runs without repair, and then with it <!-- runSetupThenRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** repair leaves it `<repaired>` <!-- repairLeaves -->

##### Examples:

  | state                                                        | requirement         | report       | repaired      |
  | ------------------------------------------------------------ | ------------------- | ------------ | ------------- |
  | everything of verification is as setup writes it             | the builders        | not reported | as it was     |
  | the agent type factory-finder is absent                      | the builders        | missing      | written again |
  | the agent type factory-walker was edited by hand             | the builders        | drift        | written again |
  | the saved workflow factory-verify is absent                  | the saved workflows | missing      | written again |
  | the configuration declares a checkpoint that waits for an unknown one | a checkpoint | missing    | as it was     |
  | the configuration declares a checkpoint named certificates   | a checkpoint        | missing      | as it was     |
  | a declared checkpoint needs SCAN_TOKEN, which is unset       | SCAN_TOKEN          | note         | as it was     |
