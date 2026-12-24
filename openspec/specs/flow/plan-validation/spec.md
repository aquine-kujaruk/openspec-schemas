# flow/plan-validation Specification

## Purpose

Validating a change: telling by rule, not by reading, whether its plan can be handed to the implementer and later to the archiver. A change is ready when no question is open, every durable block is tagged and its tag holds against the consolidated tree, and its tasks belong to the schema's workstreams.

## Requirements

### Requirement: A plan with an open question is not ready

Validation SHALL report a change as ready only when its plan lists no open question.

#### Scenario Outline: a plan listing `<open>` open question(s) is `<readiness>`

- **GIVEN** a change whose plan lists `<open>` open question(s) <!-- planListingOpenQuestions -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | open | readiness |
  | ---- | --------- |
  | 0    | ready     |
  | 1    | not ready |

### Requirement: Every durable block carries exactly one operation tag

Each architecture decision and each procedure in a plan SHALL carry exactly one of the operation tags `@adds`, `@modifies`, `@replaces`, `@renames`, `@removes`. Validation SHALL report the change as not ready, naming the block, when a block carries none or more than one.

#### Scenario Outline: the `<kind>` block `<slug>` with `<tagCount>` operation tag(s) makes the change `<readiness>`

- **GIVEN** a change whose plan has the `<kind>` block `<slug>` carrying `<tagCount>` operation tag(s) <!-- blockCarryingOperationTags -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<findings>` finding(s) name the block `<slug>` <!-- findingsNameBlock -->

##### Examples:

  | kind      | slug           | tagCount | readiness | findings |
  | --------- | -------------- | -------- | --------- | -------- |
  | decision  | money-in-cents | 1        | ready     | 0        |
  | decision  | money-in-cents | 0        | not ready | 1        |
  | decision  | money-in-cents | 2        | not ready | 1        |
  | procedure | prod-logs      | 0        | not ready | 1        |

### Requirement: An operation tag holds against the consolidated tree

A block tagged `@adds` SHALL name a slug the consolidated tree does not have. A block tagged `@modifies`, `@replaces`, `@renames` or `@removes` SHALL name a slug the consolidated tree has. Validation SHALL report the change as not ready when a tag does not hold.

#### Scenario Outline: `<tag>` on `<slug>` against the consolidated decisions `<consolidated>` is `<readiness>`

- **GIVEN** the consolidated decisions `<consolidated>` <!-- consolidatedDecisions -->
- **AND** a change whose plan has the decision block `<slug>` tagged `<tag>` <!-- decisionBlockTagged -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | consolidated   | slug             | tag                      | readiness |
  | -------------- | ---------------- | ------------------------ | --------- |
  | none           | money-in-cents   | @adds                    | ready     |
  | money-in-cents | money-in-cents   | @adds                    | not ready |
  | money-in-cents | money-as-decimal | @replaces:money-in-cents | ready     |
  | none           | money-as-decimal | @replaces:money-in-cents | not ready |
  | money-in-cents | money-in-cents   | @modifies:money-in-cents | ready     |
  | none           | no-router        | @removes:no-router       | not ready |

### Requirement: An operation on a standing block records the origin it saw

A block tagged `@modifies`, `@replaces`, `@renames` or `@removes` SHALL record, as its base, the origin the consolidated block it names carried when the plan was written. Validation SHALL report the change as not ready when the base is absent or is no longer the origin that block carries.

#### Scenario Outline: `<tag>` with base `<base>` on a block of origin `<origin>` is `<readiness>`

- **GIVEN** the consolidated decision `<slug>` of origin `<origin>` <!-- consolidatedDecisionOfOrigin -->
- **AND** a change whose plan has the decision block `<slug>` tagged `<tag>` with base `<base>` <!-- decisionBlockTaggedWithBase -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | slug           | origin                 | tag                      | base                 | readiness |
  | -------------- | ---------------------- | ------------------------ | -------------------- | --------- |
  | money-in-cents | 2026-11-01-add-money   | @modifies:money-in-cents | 2026-11-01-add-money | ready     |
  | money-in-cents | 2026-11-08-add-refunds | @modifies:money-in-cents | 2026-11-01-add-money | not ready |
  | money-in-cents | 2026-11-01-add-money   | @removes:money-in-cents  | none                 | not ready |

### Requirement: A decision says where it applies and what enforces it

Each architecture decision that adds, modifies, replaces or renames SHALL carry the tags `@area`, `@topic`, `@applies` and `@enforced`. Validation SHALL report the change as not ready, naming the missing tag, when one is absent.

#### Scenario Outline: a decision block lacking `<missing>` makes the change not ready

- **GIVEN** a change whose plan has the decision block `<slug>` lacking the tag `<missing>` <!-- decisionBlockLackingTag -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** the finding names the missing tag `<missing>` <!-- findingNamesMissingTag -->

##### Examples:

  | slug           | missing   | readiness |
  | -------------- | --------- | --------- |
  | money-in-cents | @applies  | not ready |
  | money-in-cents | @enforced | not ready |
  | money-in-cents | @area     | not ready |
  | money-in-cents | @topic    | not ready |

### Requirement: A procedure says its purpose and its environments

Each procedure that adds, modifies, replaces or renames SHALL carry the tags `@purpose`, `@topic` and `@env`. The purpose SHALL be one of `setup`, `access`, `diagnose`, `operate`. Validation SHALL report the change as not ready, naming the missing tag, when one is absent.

#### Scenario Outline: a procedure block lacking `<missing>` makes the change not ready

- **GIVEN** a change whose plan has the procedure block `<slug>` lacking the tag `<missing>` <!-- procedureBlockLackingTag -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** the finding names the missing tag `<missing>` <!-- findingNamesMissingTag -->

##### Examples:

  | slug      | missing  | readiness |
  | --------- | -------- | --------- |
  | prod-logs | @purpose | not ready |
  | prod-logs | @env     | not ready |
  | prod-logs | @topic   | not ready |

#### Scenario Outline: a procedure of purpose `<purpose>` makes the change `<readiness>`

- **GIVEN** a change whose plan has the procedure block `<slug>` of purpose `<purpose>` <!-- procedureBlockOfPurpose -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | slug      | purpose  | readiness |
  | --------- | -------- | --------- |
  | prod-logs | diagnose | ready     |
  | prod-logs | setup    | ready     |
  | prod-logs | misc     | not ready |

### Requirement: A procedure holds where a secret is kept, never the secret

A procedure SHALL name where a credential is kept and SHALL NOT contain a credential. Validation SHALL report the change as not ready, naming the procedure, when a step holds a value shaped like a credential.

#### Scenario Outline: a procedure step holding `<content>` makes the change `<readiness>`

- **GIVEN** a change whose plan has the procedure block `<slug>` with a step holding `<content>` <!-- procedureStepHolding -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | slug      | content                         | readiness |
  | --------- | ------------------------------- | --------- |
  | prod-logs | the name of the secret's store  | ready     |
  | prod-logs | a value shaped like an access key | not ready |

### Requirement: Every task belongs to one workstream of the schema

`@by:agent` [`@origin:2026-12-01-tasks-woven-into-the-plan`](https://github.com/aquine-kujaruk/openspec-schemas/issues/301)

`@by:agent`

Every checkbox in a plan is a task, and every task SHALL sit inside a phase. A task MAY name a workstream, and SHALL name one only when it writes product code inside it. When the change's schema has workstreams, a task that names one SHALL name one of them; when the schema has none, no task SHALL name a workstream. Validation SHALL report the change as not ready when a task sits outside a phase, names a workstream the schema does not have, or names any in a schema that has none.

#### Scenario Outline: a task naming `<workstream>` placed `<placement>` makes the change `<readiness>`

- **GIVEN** a change whose schema has the workstreams `<workstreams>` <!-- schemaWorkstreams -->
- **AND** its plan has a task naming the workstream `<workstream>` placed `<placement>` <!-- taskNamingWorkstreamPlaced -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | workstreams                                                  | workstream | placement       | readiness |
  | ------------------------------------------------------------ | ---------- | --------------- | --------- |
  | app-domain, infrastructure, adapters, modules, backend-framework | app-domain | inside a phase  | ready     |
  | app-domain, infrastructure, adapters, modules, backend-framework | react-ui   | inside a phase  | not ready |
  | app-domain, infrastructure, adapters, modules, backend-framework | app-domain | outside a phase | not ready |
  | app-domain, infrastructure, adapters, modules, backend-framework | none       | inside a phase  | ready     |
  | none                                                         | none       | inside a phase  | ready     |
  | none                                                         | app-domain | inside a phase  | not ready |
  | none                                                         | none       | outside a phase | not ready |

### Requirement: A change without delta specs says so

A change SHALL either hold at least one delta spec or be marked as changing no behaviour, and never both. Validation SHALL report the change as not ready otherwise.

#### Scenario Outline: `<deltaSpecs>` delta spec(s) with the no-behaviour mark `<marked>` is `<readiness>`

- **GIVEN** a change holding `<deltaSpecs>` delta spec(s) whose no-behaviour mark is `<marked>` <!-- changeDeltaSpecsAndMark -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | deltaSpecs | marked | readiness |
  | ---------- | ------ | --------- |
  | 1          | absent | ready     |
  | 0          | set    | ready     |
  | 0          | absent | not ready |
  | 1          | set    | not ready |

### Requirement: A change names one declared product of its schema

`@by:agent` [`@origin:2026-12-01-legacy-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/287)

`@by:agent`

In a project with products, validation SHALL report a change not ready when it names no product, names a product the project does not declare, or names a product whose schema is not the change's schema. A change that names a legacy product SHALL be made with a schema that builds no product code, and validation SHALL report it not ready otherwise.

#### Scenario Outline: a `<schema>` change naming `<named>` is `<readiness>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change made with the schema `<schema>` that names the product `<named>` <!-- changeNamesProduct -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | products                                                 | schema        | named      | readiness |
  | -------------------------------------------------------- | ------------- | ---------- | --------- |
  | api with clean-backend, contracts with spec-plan             | clean-backend     | api        | ready     |
  | api with clean-backend, contracts with spec-plan             | spec-plan     | contracts  | ready     |
  | api with clean-backend, contracts with spec-plan             | spec-plan     | api        | not ready |
  | api with clean-backend, contracts with spec-plan             | clean-backend     | web        | not ready |
  | api with clean-backend, contracts with spec-plan             | clean-backend     | none       | not ready |
  | api with clean-backend, api-legacy marked legacy             | spec-plan     | api-legacy | ready     |
  | api with clean-backend, api-legacy marked legacy             | clean-backend     | api-legacy | not ready |

### Requirement: Linked changes name each other

[`@origin:2026-11-15-products-per-folder`](https://github.com/aquine-kujaruk/openspec-schemas/issues/94)

A change MAY link the other changes of its intention. Validation SHALL report a change not ready when a change it links does not exist, active or archived, or does not link it back.

#### Scenario Outline: `<change>` linking `<linked>`, which links `<back>`, is `<readiness>`

- **GIVEN** the change `<change>` links the changes `<linked>` <!-- changeLinks -->
- **AND** the change `<linked>` links back the changes `<back>` <!-- linkedChangeLinksBack -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | change         | linked         | back           | readiness |
  | -------------- | -------------- | -------------- | --------- |
  | add-orders-api | add-orders-web | add-orders-api | ready     |
  | add-orders-api | add-orders-web | none           | not ready |
  | add-orders-api | missing-change | none           | not ready |

### Requirement: An access procedure records that it was probed

[`@origin:2026-11-16-probe-resources-while-planning`](https://github.com/aquine-kujaruk/openspec-schemas/issues/112)

Each procedure of purpose `access` that adds, modifies, replaces or renames SHALL carry the tag `@probed`, valued with the date of the probe or with `declined` when the person declined the call. Validation SHALL report the change as not ready, naming the tag, when an access procedure lacks it or carries another value. A procedure of any other purpose SHALL NOT need it.

#### Scenario Outline: a procedure of purpose `<purpose>` probed `<probed>` makes the change `<readiness>`

- **GIVEN** a change whose plan has the procedure block `<slug>` of purpose `<purpose>` probed `<probed>` <!-- procedureBlockOfPurposeProbed -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | slug            | purpose  | probed     | readiness |
  | --------------- | -------- | ---------- | --------- |
  | invoices-access | access   | 2026-11-16 | ready     |
  | invoices-access | access   | declined   | ready     |
  | invoices-access | access   | none       | not ready |
  | invoices-access | access   | yesterday  | not ready |
  | prod-logs       | diagnose | none       | ready     |

### Requirement: Every screen a web change lists is approved

`@by:agent` [`@origin:2026-12-24-e2e-proves-the-server`](https://github.com/aquine-kujaruk/openspec-schemas/issues/369)

In a change whose schema declares a spike workstream, each block under `## Screens` SHALL carry the tag `@approved`, valued with the date it was approved or with `declined` when the person declined to see it, SHALL name the page the implementation will build (`@page`), and SHALL name its spike (`@spike`), an HTML file under the change's `spikes/` folder that exists. A plan with a task of the spike workstream SHALL list at least one screen, unless every target of each such task is an end-to-end file, folder or command: a path with an `e2e` segment, a `*.e2e.ts` file, `e2e.config.ts` or `factory gauge run e2e`. Validation SHALL report the change as not ready, naming the screen or the tag, otherwise. A change whose schema declares no spike workstream SHALL NOT be asked for screens.

#### Scenario Outline: a `<schema>` change with a screen approved `<approved>` and `<tasks>` spike task(s) is `<readiness>`

- **GIVEN** a change made with the schema `<schema>` <!-- changeWithSchema -->
- **AND** its plan has the screen `<screen>` approved `<approved>` <!-- planScreenApproved -->
- **AND** the screen's spike `<spike>` <!-- screenSpike -->
- **AND** its plan has `<tasks>` task(s) of the spike workstream <!-- planSpikeTasks -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | schema        | screen      | approved   | spike                   | tasks | readiness |
  | ------------- | ----------- | ---------- | ----------------------- | ----- | --------- |
  | clean-react   | orders-list | 2026-11-16 | exists                  | 1     | ready     |
  | clean-react   | orders-list | declined   | exists                  | 1     | ready     |
  | clean-react   | orders-list | none       | exists                  | 1     | not ready |
  | clean-react   | orders-list | yesterday  | exists                  | 1     | not ready |
  | clean-react   | orders-list | 2026-11-16 | is named but missing    | 1     | not ready |
  | clean-react   | orders-list | 2026-11-16 | is not named            | 1     | not ready |
  | clean-react   | orders-list | 2026-11-16 | lies outside the change | 1     | not ready |
  | clean-react   | no screen   | none       | is not named            | 1     | not ready |
  | clean-react   | no screen   | none       | is not named            | 0     | ready     |

#### Scenario Outline: a `<schema>` change with no screen whose spike task is `<task>` is `<readiness>`

- **GIVEN** a change made with the schema `<schema>` <!-- changeWithSchema -->
- **AND** its plan has the task `<task>` of the spike workstream <!-- planSpikeTask -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | schema      | task                                                                | readiness |
  | ----------- | ------------------------------------------------------------------- | --------- |
  | clean-react | write the journey `src/desk/test/e2e/morning.e2e.ts`                | ready     |
  | clean-react | move `test/e2e/desk` to `src/desk/test/e2e`                         | ready     |
  | clean-react | in `e2e.config.ts`, name the tests as `src/*/test/e2e/**/*.e2e.ts`  | ready     |
  | clean-react | run `pnpm exec factory gauge run e2e --product web`                 | ready     |
  | clean-react | build `OrdersListPage`                                              | not ready |
  | clean-react | write `src/desk/test/e2e/morning.e2e.ts` and build `OrdersListPage` | not ready |

### Requirement: Every decision names who took it

`@by:person` [`@origin:2026-11-27-architecture-decisions-reach-the-person`](https://github.com/aquine-kujaruk/openspec-schemas/issues/175)

Each line under the plan's Decisions, each architecture decision, procedure and screen of the plan, and each requirement a delta spec of the change adds or modifies SHALL carry exactly one of `@by:person` and `@by:agent`; a requirement carries it as the first line of its text. Validation SHALL report the change as not ready, naming the decision, while one carries neither, both, or another value.

#### Scenario Outline: a `<kind>` tagged `<by>` makes the change `<readiness>`

- **GIVEN** a change whose `<kind>` `<name>` is tagged `<by>` <!-- decisionOfKindTaggedBy -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | kind                  | name              | by                    | readiness |
  | --------------------- | ----------------- | --------------------- | --------- |
  | line under Decisions  | money-in-cents    | @by:person            | ready     |
  | line under Decisions  | money-in-cents    | @by:agent             | ready     |
  | line under Decisions  | money-in-cents    | none                  | not ready |
  | line under Decisions  | money-in-cents    | @by:person @by:agent  | not ready |
  | line under Decisions  | money-in-cents    | @by:someone           | not ready |
  | architecture decision | money-in-cents    | @by:person            | ready     |
  | architecture decision | money-in-cents    | none                  | not ready |
  | procedure             | prod-logs         | @by:agent             | ready     |
  | procedure             | prod-logs         | none                  | not ready |
  | screen                | orders-list       | @by:person            | ready     |
  | screen                | orders-list       | none                  | not ready |
  | added requirement     | Orders are listed | @by:agent             | ready     |
  | added requirement     | Orders are listed | none                  | not ready |
  | modified requirement  | Orders are listed | @by:person            | ready     |
  | modified requirement  | Orders are listed | none                  | not ready |

### Requirement: A change is ready only once the person approved its plan

`@by:agent` [`@origin:2026-11-17-approve-then-implement`](https://github.com/aquine-kujaruk/openspec-schemas/issues/119)

The plan SHALL record the person's approval as `approved_at` in its front matter, valued with the date of the approval. Validation SHALL report the change as not ready, naming the approval, while the plan records none or records a value that is not a date.

#### Scenario Outline: a plan approved `<approved>` makes the change `<readiness>`

- **GIVEN** a change whose plan is approved `<approved>` <!-- planApproved -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | approved   | readiness |
  | ---------- | --------- |
  | 2026-11-17 | ready     |
  | none       | not ready |
  | yesterday  | not ready |

### Requirement: An architecture decision the agent took states its basis

`@by:person` [`@origin:2026-11-27-agent-decisions-state-their-basis`](https://github.com/aquine-kujaruk/openspec-schemas/issues/172)

An architecture decision tagged `@by:agent` SHALL carry exactly one `@basis`: `@basis:precedent:<slug>` when a consolidated decision, named by its slug, already settled the same kind of choice, or `@basis:no-fork` when no option it weighs changes what the product can do or for whom. Validation SHALL report the change as not ready, naming the decision, while one carries no basis, several, another value, or a precedent that names no consolidated decision. An architecture decision tagged `@by:person` SHALL NOT need a basis.

#### Scenario Outline: an architecture decision tagged `<tags>` against the consolidated decisions `<consolidated>` is `<readiness>`

- **GIVEN** the consolidated decisions `<consolidated>` <!-- consolidatedDecisions -->
- **AND** an architecture decision `money-in-cents` tagged `<tags>` <!-- architectureDecisionTagged -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | tags                                                | consolidated | readiness |
  | --------------------------------------------------- | ------------ | --------- |
  | @by:person                                          | none         | ready     |
  | @by:agent                                           | none         | not ready |
  | @by:agent @basis:no-fork                            | none         | ready     |
  | @by:agent @basis:precedent:rounding                 | rounding     | ready     |
  | @by:agent @basis:precedent:rounding                 | none         | not ready |
  | @by:agent @basis:hunch                              | none         | not ready |
  | @by:agent @basis:no-fork @basis:precedent:rounding  | rounding     | not ready |

### Requirement: The decision model judges the basis of an agent's architecture decision

`@by:person` [`@origin:2026-11-27-agent-decisions-state-their-basis`](https://github.com/aquine-kujaruk/openspec-schemas/issues/172)

When the project configures the key of its decision model, validation SHALL ask that model, for each architecture decision tagged `@by:agent`, whether its basis holds: for `@basis:no-fork`, that no option the decision weighs changes what the product can do or for whom (where the data lives, local or online, on which devices or for how many people, which outside services it needs, what it costs); for `@basis:precedent:<slug>`, that the consolidated decision it names settles the same kind of choice. Each answer SHALL be recorded in the change with the model that gave it and the text it judged, and the same text SHALL NOT be asked again. Validation SHALL report the change as not ready, naming the decision and telling the agent to ask the person, while the model is less than 90 % sure the basis holds, or while it could not be asked. Without the key, validation SHALL NOT ask it.

#### Scenario Outline: a decision tagged `<basis>` with the key `<key>` and a model sure at `<confidence>` is `<readiness>`

- **GIVEN** the decision model key is `<key>` <!-- decisionModelKey -->
- **AND** an architecture decision `money-in-cents` tagged `@by:agent <basis>` whose basis the decision model holds at `<confidence>` <!-- agentDecisionJudgedAt -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | basis                      | key        | confidence  | readiness |
  | -------------------------- | ---------- | ----------- | --------- |
  | @basis:no-fork             | configured | 0.95        | ready     |
  | @basis:no-fork             | configured | 0.60        | not ready |
  | @basis:no-fork             | configured | unreachable | not ready |
  | @basis:no-fork             | absent     | unreachable | ready     |
  | @basis:precedent:rounding  | configured | 0.92        | ready     |
  | @basis:precedent:rounding  | configured | 0.40        | not ready |

#### Scenario Outline: a decision tagged `<basis>` judged at `<confidence>` is asked `<asked>` when its text `<text>`

- **GIVEN** the decision model key is `<key>` <!-- decisionModelKey -->
- **AND** an architecture decision `money-in-cents` tagged `@by:agent <basis>` whose basis the decision model holds at `<confidence>` <!-- agentDecisionJudgedAt -->
- **AND** the change validated once <!-- changeValidatedOnce -->
- **AND** the decision's text `<text>` <!-- decisionTextAfterJudgement -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the decision model was asked `<asked>` <!-- decisionModelAsked -->

##### Examples:

  | key        | basis          | confidence | text    | asked |
  | ---------- | -------------- | ---------- | ------- | ----- |
  | configured | @basis:no-fork | 0.95       | stays   | once  |
  | configured | @basis:no-fork | 0.95       | changes | twice |

### Requirement: Every task names what it changes

`@by:person` [`@origin:2026-11-29-plan-tasks-small-and-checkable`](https://github.com/aquine-kujaruk/openspec-schemas/issues/223)

Every task SHALL name, in backticks, at least one thing a verifier can find: a file or folder path, a symbol, or a command. A phase's last task SHALL name the command that verifies the phase. Validation SHALL report the change as not ready when a task names nothing in backticks, or when the last task of a phase names no command.

#### Scenario Outline: a task written `<task>` as `<position>` makes the change `<readiness>`

- **GIVEN** a change whose plan has a phase whose `<position>` task is `<task>` <!-- phaseTaskAt -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | position | task                                                                         | readiness |
  | -------- | ---------------------------------------------------------------------------- | --------- |
  | first    | app-domain: write `RestrictedAreaValueObject` with `covers(path)`            | ready     |
  | first    | app-domain: model the plant and its lines                                    | not ready |
  | last     | app-domain: verify the phase: `pnpm run test -- test/unit/change-control`    | ready     |
  | last     | app-domain: verify the phase                                                 | not ready |

### Requirement: The decision model judges whether each task is one checkable step

`@by:person` [`@origin:2026-11-30-task-judgement-advises`](https://github.com/aquine-kujaruk/openspec-schemas/issues/269)

When the project configures the key of its decision model, validation SHALL ask that model, for each task, whether it is one step a verifier can check against the repository on its own: it changes one file, one object or one command's behaviour, or runs one command, and says what is true once it is done. Each answer SHALL be recorded in the change with the model that gave it and the text it judged, and the same text SHALL NOT be asked again. Validation SHALL list as advice, naming the task and telling the agent to split it, every task the model is less than 90 % sure of, or could not be asked about. The advice SHALL NOT make the change not ready. Without the key, validation SHALL NOT ask it.

#### Scenario Outline: a task the decision model holds at `<confidence>` with the key `<key>` is `<readiness>`

- **GIVEN** the decision model key is `<key>` <!-- decisionModelKey -->
- **AND** a task `app-domain: write the five sagas` that the decision model holds as one checkable step at `<confidence>` <!-- taskJudgedAt -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<advice>` advice is listed <!-- adviceListed -->

##### Examples:

  | key        | confidence  | readiness | advice |
  | ---------- | ----------- | --------- | ------ |
  | configured | 0.95        | ready     | 0      |
  | configured | 0.40        | ready     | 1      |
  | configured | unreachable | ready     | 1      |
  | absent     | unreachable | ready     | 0      |

### Requirement: A decision's spike is a file the change holds

`@by:agent` [`@origin:2026-11-30-decisions-are-multimodal`](https://github.com/aquine-kujaruk/openspec-schemas/issues/247)

A line under the plan's Decisions tagged `@spike` SHALL name a file under the change's `spikes/` folder that exists, in any medium. Validation SHALL report the change as not ready, naming the decision, otherwise.

#### Scenario Outline: a decision whose spike `<spike>` makes the change `<readiness>`

- **GIVEN** a change whose decision names the spike `<path>` that `<spike>` <!-- decisionSpike -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | path                | spike                   | readiness |
  | ------------------- | ----------------------- | --------- |
  | spikes/success.mp3  | exists                  | ready     |
  | spikes/status.html  | exists                  | ready     |
  | spikes/map.png      | is named but missing    | not ready |
  | ../other/status.png | lies outside the change | not ready |
  | none                | is not named            | ready     |

### Requirement: A change holds only the files its schema declares

`@by:person` [`@origin:2026-12-01-artifacts-are-declared`](https://github.com/aquine-kujaruk/openspec-schemas/issues/272)

Every file of an open change SHALL be one its schema declares, as an artifact or as a record a phase writes. Validation SHALL report the change as not ready, naming each undeclared file and telling the agent to ask the person where it belongs.

#### Scenario Outline: a change holding `<file>` is `<readiness>`

- **GIVEN** a change that holds the file `<file>` <!-- changeHoldsFile -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | file                      | readiness |
  | ------------------------- | --------- |
  | .openspec.yaml            | ready     |
  | spikes/orders.html        | ready     |
  | feedback.json             | ready     |
  | notes.md                  | not ready |
  | gate.json                 | not ready |
  | judgements.json           | not ready |
  | evidence.md               | not ready |

### Requirement: Every delta spec is proved by one phase

`@by:person` [`@origin:2026-12-05-proves-names-the-change-spec`](https://github.com/aquine-kujaruk/openspec-schemas/issues/320)

Each phase of a plan MAY name, on a `**Proves**` line, the delta specs of the change it makes pass, each as its path under the change's `specs/` folder without `/spec.md`. In a change of a product, a name MAY leave out the product, because the change has one: `<module>/<use-case>` names the same delta spec as `<product>/<module>/<use-case>`. Every delta spec of a change that has phases SHALL be proved by exactly one phase, and a phase SHALL name only delta specs the change holds. Validation SHALL report the change as not ready otherwise, naming the spec. It SHALL report the names of one phase that match no delta spec in one finding, which says how a delta spec is named.

#### Scenario Outline: a delta spec proved by `<phases>` phase(s) makes the change `<readiness>`

- **GIVEN** a change whose delta spec `<spec>` is proved by `<phases>` phase(s) <!-- phaseProves -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | spec         | phases | readiness |
  | ------------ | ------ | --------- |
  | orders/list  | 1      | ready     |
  | orders/list  | 0      | not ready |
  | orders/list  | 2      | not ready |

#### Scenario Outline: a change of `<named>` whose phase proves `<proves>` is `<readiness>` with `<findings>` finding(s)

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change made with the schema `<schema>` that names the product `<named>` <!-- changeNamesProduct -->
- **AND** its delta spec `<spec>` and a phase whose `**Proves**` line reads `<proves>` <!-- deltaSpecAndProvesLine -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<findings>` finding(s) of the rule `specs-proved` are listed <!-- specsProvedFindings -->

##### Examples:

  | products               | schema    | named | spec                            | proves                                    | readiness | findings |
  | ---------------------- | --------- | ----- | ------------------------------- | ----------------------------------------- | --------- | -------- |
  | api with spec-plan     | spec-plan | api   | api/calibration/receive-session | api/calibration/receive-session           | ready     | 0        |
  | api with spec-plan     | spec-plan | api   | api/calibration/receive-session | calibration/receive-session               | ready     | 0        |
  | api with spec-plan     | spec-plan | api   | api/calibration/receive-session | calibration/ship-session                  | not ready | 2        |
  | api with spec-plan     | spec-plan | api   | api/calibration/receive-session | nothing: this phase changes no behaviour  | not ready | 2        |

### Requirement: A task that leaves its files unchanged names the command that checks it

`@by:agent` [`@origin:2026-12-05-tasks-say-what-they-leave-unchanged`](https://github.com/aquine-kujaruk/openspec-schemas/issues/322)

A task MAY end with the tag `@unchanged` when it may leave every file it names as it is: a check, a read or a run. Such a task SHALL name in backticks a command that a verifier can run. Validation SHALL report the change as not ready when a task tagged `@unchanged` names no command, and SHALL judge a task the same way whether it is ticked or not.

#### Scenario Outline: a task `<task>` that is ticked `<ticked>` makes the change `<readiness>`

- **GIVEN** a change whose plan has a phase whose `<position>` task is `<task>` <!-- phaseTaskAt -->
- **AND** that task is ticked: `<ticked>` <!-- phaseTaskTicked -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | position | task                                                                                    | ticked | readiness |
  | -------- | --------------------------------------------------------------------------------------- | ------ | --------- |
  | first    | app-domain: check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged | no     | ready     |
  | first    | app-domain: check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged | yes    | ready     |
  | first    | app-domain: check that `src/orders/adapter.ts` reads both traces @unchanged             | no     | not ready |
  | first    | app-domain: check that `src/orders/adapter.ts` reads both traces @unchanged             | yes    | not ready |
  | first    | app-domain: delete `src/desk/system-map.stub.ts`, which nothing reads                   | no     | ready     |
  | first    | app-domain: delete `src/desk/system-map.stub.ts`, which nothing reads                   | yes    | ready     |

### Requirement: A removed requirement holds only its name

`@by:person` [`@origin:2026-12-05-validate-removed-requirements`](https://github.com/aquine-kujaruk/openspec-schemas/issues/324)

A requirement a delta spec lists under `## REMOVED Requirements` SHALL hold only its `### Requirement:` heading, with its tags on a line above the heading. Verify cannot read a delta spec whose removed requirement holds any text under its heading: a reason, a migration note, a comment, a scenario or a tag line. Validation SHALL report the change as not ready for each removed requirement that holds text, naming the requirement and the delta spec and saying that a REMOVED requirement holds only its name, and SHALL judge the requirements a delta spec adds or modifies as before.

#### Scenario Outline: a removed requirement `<name>` written `<written>` makes the change `<readiness>`

- **GIVEN** a delta spec that removes the requirement `<name>`, written `<written>` <!-- deltaSpecRemovingRequirement -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<findings>` finding(s) of the rule `removed-requirement-holds-only-its-name` name `<name>` and say that a REMOVED requirement holds only its name <!-- removedRequirementFindings -->

##### Examples:

  | name          | written                                                     | readiness | findings |
  | ------------- | ----------------------------------------------------------- | --------- | -------- |
  | List orders   | with its heading alone                                      | ready     | 0        |
  | List orders   | with a tag line above its heading                           | ready     | 0        |
  | List orders   | with a reason under its heading                             | not ready | 1        |
  | List orders   | with a reason and a migration under its heading             | not ready | 1        |
  | List orders   | with a tag line under its heading                           | not ready | 1        |
  | List orders   | with a comment under its heading                            | not ready | 1        |
  | List orders   | with a scenario under its heading                           | not ready | 1        |
  | List orders   | with a reason, after an added requirement                   | not ready | 1        |
  | Cancel orders | with a reason, after a removed requirement that holds none  | not ready | 1        |

### Requirement: A web change that lists screens carries the walk of the app

`@by:person` [`@origin:2026-12-06-clean-react-pages`](https://github.com/aquine-kujaruk/openspec-schemas/issues/329)

In a change whose schema declares a spike workstream, a plan that lists at least one screen SHALL carry a procedure tagged `@topic:local-walk` whose `@env` names `local`. Validation SHALL report the change as not ready otherwise, naming the procedure to add. A plan that lists no screen, and a change whose schema declares no spike workstream, SHALL NOT be asked for it.

#### Scenario Outline: a `<schema>` change with `<screens>` screen(s) and a walk `<walk>` is `<readiness>`

- **GIVEN** a change made with the schema `<schema>` <!-- changeWithSchema -->
- **AND** its plan lists `<screens>` approved screen(s) <!-- planScreens -->
- **AND** its plan carries a walk procedure `<walk>` <!-- planWalkProcedure -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | schema        | screens | walk                                  | readiness |
  | ------------- | ------- | ------------------------------------- | --------- |
  | clean-react   | 1       | tagged @topic:local-walk @env:local   | ready     |
  | clean-react   | 2       | tagged @topic:local-walk @env:local   | ready     |
  | clean-react   | 1       | absent                                | not ready |
  | clean-react   | 1       | tagged @topic:local-walk @env:prod    | not ready |
  | clean-react   | 1       | tagged @topic:local-run @env:local    | not ready |
  | clean-react   | 0       | absent                                | ready     |
  | clean-backend | 0       | absent                                | ready     |
