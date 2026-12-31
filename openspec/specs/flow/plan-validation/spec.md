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

`@by:agent` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

Every checkbox in a plan is a task, and every task SHALL sit inside a phase. A task MAY name a workstream, and SHALL name one only when it writes product code inside it. When the change's schema has workstreams, a task that names one SHALL name one of them; when the schema has none, no task SHALL name a workstream. In a change that names several products, a task that names a workstream SHALL name its product too, `<product>/<workstream>`, and the workstream SHALL be one of that product's schema. Validation SHALL report the change as not ready when a task sits outside a phase, names a workstream the schema does not have, or names any in a schema that has none.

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

#### Scenario Outline: in a change of `<named>`, a task naming `<workstream>` makes it `<readiness>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a ready change that names the products `<named>` <!-- changeNamesProducts -->
- **AND** a task of its first phase names the workstream `<workstream>` <!-- firstPhaseNamesWorkstream -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | products                                  | named    | workstream          | readiness |
  | ----------------------------------------- | -------- | ------------------- | --------- |
  | api with clean-backend, web with clean-react | api, web | api/app-domain      | ready     |
  | api with clean-backend, web with clean-react | api, web | api/backend-framework | ready   |
  | api with clean-backend, web with clean-react | api, web | api/react-framework | not ready |
  | api with clean-backend, web with clean-react | api, web | app-domain          | not ready |
  | api with clean-backend, web with clean-react | api      | api/app-domain      | not ready |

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

### Requirement: A change names the declared products it builds

`@by:person` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

In a project with products, a change SHALL name the product it builds, or every product it builds when it crosses several. Validation SHALL report it not ready when it names no product, names one the project does not declare, names one twice, or is made with another schema than that of the first product it names. A change that names a legacy product SHALL name no other and SHALL be made with a schema that builds no product code. In a change of several products, the first one SHALL build code when any of them does, each one that builds code SHALL have at least one task of its workstreams, each delta spec SHALL sit under one of the products, and an architecture decision tagged `@product` SHALL name one of them; validation SHALL report the change not ready otherwise.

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

#### Scenario Outline: a `<schema>` change naming the products `<named>` is `<readiness>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a ready change that names the products `<named>` <!-- changeNamesProducts -->
- **AND** it was made with the schema `<schema>` <!-- changeMadeWith -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | products                                         | schema        | named           | readiness |
  | ------------------------------------------------ | ------------- | --------------- | --------- |
  | api with clean-backend, web with clean-react     | clean-backend | api, web        | ready     |
  | api with clean-backend, web with clean-react     | clean-react   | web, api        | ready     |
  | api with clean-backend, web with clean-react     | clean-react   | api, web        | not ready |
  | api with clean-backend, web with clean-react     | clean-backend | api, shop       | not ready |
  | api with clean-backend, web with clean-react     | clean-backend | api, api        | not ready |
  | api with clean-backend, contracts with spec-plan | clean-backend | api, contracts  | ready     |
  | api with clean-backend, contracts with spec-plan | spec-plan     | contracts, api  | not ready |
  | api with clean-backend, api-legacy marked legacy | clean-backend | api, api-legacy | not ready |

#### Scenario Outline: a change of `<named>` whose phases build `<built>`, with a delta spec at `<spec>` and a decision tagged `<tag>`, is `<readiness>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a ready change that names the products `<named>` <!-- changeNamesProducts -->
- **AND** its phases build `<built>`, its delta spec is `<spec>` and its decision is tagged `<tag>` <!-- changePartsOfProducts -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | products                                     | named    | built    | spec                  | tag           | readiness |
  | -------------------------------------------- | -------- | -------- | --------------------- | ------------- | --------- |
  | api with clean-backend, web with clean-react | api, web | api, web | api/orders/list-orders | @product:web | ready     |
  | api with clean-backend, web with clean-react | api, web | api, web | web/orders/show-orders | none         | ready     |
  | api with clean-backend, web with clean-react | api, web | api      | api/orders/list-orders | none         | not ready |
  | api with clean-backend, web with clean-react | api, web | api, web | orders/list-orders     | none         | not ready |
  | api with clean-backend, web with clean-react | api, web | api, web | api/orders/list-orders | @product:shop | not ready |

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

`@by:person` [`@origin:2026-12-25-crossings-of-any-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/427)

In a change whose schema declares a spike workstream, each block under `## Screens` SHALL carry the tag `@approved`, valued with the date it was approved or with `declined` when the person declined to see it, SHALL name the page the implementation will build (`@page`), and SHALL name its spike (`@spike`), an HTML file under the change's `spikes/` folder that exists. A plan with a task of the spike workstream SHALL list at least one screen, unless every target of each such task is an end-to-end file, folder or command: a path with an `e2e` segment, a `*.e2e.ts` file, `e2e.config.ts` or `factory gauge run e2e`. In a change of several products, each product with such a task SHALL list a screen of its own, whose page sits in that product's folder, and no screen SHALL name a page outside the products of the change. Validation SHALL report the change as not ready, naming the screen, the product or the tag, otherwise. A change whose schema declares no spike workstream SHALL NOT be asked for screens.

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

#### Scenario Outline: a change of `<named>` that builds screens of `<built>` and lists screens under `<listed>` is `<readiness>`

- **GIVEN** a project with several servers, several web products, an app and a product that serves nothing <!-- projectOfEveryKind -->
- **AND** a ready change that names the products `<named>` <!-- changeNamesProducts -->
- **AND** it builds screens of `<built>` and lists an approved screen under each of `<listed>` <!-- screensOfProducts -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | named                  | built                  | listed                                  | readiness |
  | ---------------------- | ---------------------- | --------------------------------------- | --------- |
  | web, admin             | web, admin             | apps/web, apps/admin                    | ready     |
  | web, admin             | web, admin             | apps/web                                | not ready |
  | web, admin             | web                    | apps/web                                | ready     |
  | api, web, admin        | web, admin             | apps/admin                              | not ready |
  | api, web, admin, store | web, admin, store      | apps/web, apps/admin, apps/store        | ready     |
  | api, web, admin, store | web, admin, store      | apps/web, apps/store                    | not ready |
  | web, mobile            | web                    | apps/web, apps/mobile                   | ready     |
  | api, web               | web                    | apps/web, apps/admin                    | not ready |

### Requirement: Every decision names who took it

`@by:person` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

Each architecture decision, procedure and screen of the plan, and each requirement a delta spec of the change adds or modifies SHALL carry exactly one of `@by:person` and `@by:agent`; a requirement carries it as the first line of its text. In the prose of a plan a decision the person took ends with `@by:person`, and one that carries no tag is the agent's; a line under a `## Decisions` heading MAY therefore carry none, but SHALL NOT carry both or another value. Validation SHALL report the change as not ready, naming the decision, while one that must carry a tag carries neither, or any carries both or another value.

#### Scenario Outline: a `<kind>` tagged `<by>` makes the change `<readiness>`

- **GIVEN** a change whose `<kind>` `<name>` is tagged `<by>` <!-- decisionOfKindTaggedBy -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | kind                  | name              | by                    | readiness |
  | --------------------- | ----------------- | --------------------- | --------- |
  | line under Decisions  | money-in-cents    | @by:person            | ready     |
  | line under Decisions  | money-in-cents    | @by:agent             | ready     |
  | line under Decisions  | money-in-cents    | none                  | ready     |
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

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @by:person -->

Validation SHALL ask the decision model, for each architecture decision tagged `@by:agent`, whether its basis holds: for `@basis:no-fork`, that no option the decision weighs changes what the product can do or for whom (where the data lives, local or online, on which devices or for how many people, which outside services it needs, what it costs); for `@basis:precedent:<slug>`, that the consolidated decision it names settles the same kind of choice. Each answer SHALL be recorded in the change with the model that gave it and the text it judged, and the same text SHALL NOT be asked again. Validation SHALL report the change as not ready, naming the decision and telling the agent to ask the person, while the model is less than 70 % sure the basis holds. While the model could not be asked, with or without its key, the change SHALL be reported not ready.

#### Scenario Outline: a decision tagged `<basis>` with the key `<key>` and a model sure at `<confidence>` is `<readiness>`

- **GIVEN** the decision model key is `<key>` <!-- decisionModelKey -->
- **AND** an architecture decision `money-in-cents` tagged `@by:agent <basis>` whose basis the decision model holds at `<confidence>` <!-- agentDecisionJudgedAt -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | basis                      | key        | confidence  | readiness |
  | -------------------------- | ---------- | ----------- | --------- |
  | @basis:no-fork             | configured | 0.95        | ready     |
  | @basis:no-fork             | configured | 0.70        | ready     |
  | @basis:no-fork             | configured | 0.69        | not ready |
  | @basis:no-fork             | configured | 0.60        | not ready |
  | @basis:no-fork             | configured | unreachable | not ready |
  | @basis:no-fork             | absent     | unreachable | not ready |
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

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @by:person -->

Validation SHALL ask the decision model, for each task, whether it is one step a verifier can check against the repository on its own: it changes one file, one object or one command's behaviour, or runs one command, and says what is true once it is done. Each answer SHALL be recorded in the change with the model that gave it and the text it judged, and the same text SHALL NOT be asked again. Validation SHALL list as advice, naming the task and telling the agent to split it, every task the model is less than 90 % sure of. The advice SHALL NOT make the change not ready. While the model could not be asked, with or without its key, the change SHALL be reported not ready, with no advice for the tasks it did not judge.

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
  | configured | unreachable | not ready | 0      |
  | absent     | unreachable | not ready | 0      |

### Requirement: A decision's spike is a file the change holds

`@by:agent` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

A decision of the plan tagged `@spike`, wherever its text tells it, SHALL name a file under the change's `spikes/` folder that exists, in any medium. Validation SHALL report the change as not ready, naming the spike, otherwise.

#### Scenario Outline: a decision whose spike `<spike>` makes the change `<readiness>`

- **GIVEN** a change whose decision, told in `<told>`, names the spike `<path>` that `<spike>` <!-- decisionSpike -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | told             | path                | spike                   | readiness |
  | ---------------- | ------------------- | ----------------------- | --------- |
  | the plan's text  | spikes/success.mp3  | exists                  | ready     |
  | a phase's text   | spikes/status.html  | exists                  | ready     |
  | a phase's text   | spikes/map.png      | is named but missing    | not ready |
  | the plan's text  | ../other/status.png | lies outside the change | not ready |
  | the plan's text  | none                | is not named            | ready     |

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

### Requirement: A change has at most one phase per workstream

`@by:person` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

The tasks of a phase that name a workstream SHALL all name the same one, and no two phases of a plan SHALL name the same workstream. A phase whose tasks name none MAY stand beside them. Validation SHALL report the change as not ready otherwise, naming the workstream: before the approval it SHALL say that two phases of one workstream are two changes, and after it that they join, because the approval fixed the number of changes. In a change of several products, the same workstream of two products SHALL count as two.

#### Scenario Outline: a plan whose phases name `<first>` and `<second>` makes the change `<readiness>`

- **GIVEN** a change whose first phase has tasks of `<first>` and whose second phase has tasks of `<second>` <!-- phasesNamingWorkstreams -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<findings>` finding(s) of the rule `one-phase-per-workstream` are listed <!-- onePhasePerWorkstreamFindings -->

##### Examples:

  | first                      | second     | readiness | findings |
  | -------------------------- | ---------- | --------- | -------- |
  | app-domain                 | modules    | ready     | 0        |
  | app-domain                 | none       | ready     | 0        |
  | none                       | none       | ready     | 0        |
  | app-domain                 | app-domain | not ready | 1        |
  | app-domain, infrastructure | modules    | not ready | 1        |

#### Scenario Outline: in a change of two products, phases that name `<first>` and `<second>` make it `<readiness>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a ready change that names the products `<named>` <!-- changeNamesProducts -->
- **AND** its phases name `<first>` and `<second>` <!-- productPhasesNaming -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | products                                     | named    | first          | second                         | readiness |
  | -------------------------------------------- | -------- | -------------- | ------------------------------ | --------- |
  | api with clean-backend, web with clean-react | api, web | api/app-domain | web/app-domain                 | ready     |
  | api with clean-backend, web with clean-react | api, web | api/app-domain | web/app-domain, web/adapters   | not ready |

#### Scenario Outline: two phases of one workstream in a plan approved `<approved>` are told to `<advice>`

- **GIVEN** a change whose first phase has tasks of `<first>` and whose second phase has tasks of `<second>` <!-- phasesNamingWorkstreams -->
- **AND** the plan records its approval as `<approved>` <!-- planApproved -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the finding of the rule `one-phase-per-workstream` says to `<advice>` <!-- onePhasePerWorkstreamAdvises -->

##### Examples:

  | first      | second     | approved   | advice           |
  | ---------- | ---------- | ---------- | ---------------- |
  | app-domain | app-domain | none       | split the change |
  | app-domain | app-domain | 2026-11-12 | join them        |

### Requirement: A change of several products carries the walk of its crossing

`@by:person` [`@origin:2026-12-25-crossings-of-any-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/427)

A product of a change runs unless its settings leave its `entry` empty, whatever its schema or its platform. When two or more of the products a change names run, each of them SHALL be named in the `@product` of a procedure tagged `@topic:local-walk` whose `@env` names `local` and which is not `@probed:declined`: `@product:api,web` names two. One procedure or several MAY name them. Validation SHALL report the change as not ready otherwise, naming each product left out and the procedure to add. A product a procedure names SHALL be one the project declares. A change with fewer than two products that run SHALL NOT be asked for a walk. When every procedure that names a product names no other of the change that runs, validation SHALL advise it, and SHALL NOT report the change as not ready for it.

#### Scenario Outline: a change of `<named>` with a walk `<walk>` is `<readiness>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a ready change that names the products `<named>` <!-- changeNamesProducts -->
- **AND** its plan carries only the walk procedure `<walk>` <!-- planOnlyWalkProcedure -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | products                                     | named    | walk                                                                  | readiness |
  | -------------------------------------------- | -------- | --------------------------------------------------------------------- | --------- |
  | api with clean-backend, web with clean-react | api, web | tagged @topic:local-walk @env:local @product:api,web                  | ready     |
  | api with clean-backend, web with clean-react | api, web | tagged @topic:local-walk @env:local                                   | not ready |
  | api with clean-backend, web with clean-react | api, web | absent                                                                | not ready |
  | api with clean-backend, web with clean-react | api, web | tagged @topic:local-walk @env:prod @product:api,web                   | not ready |
  | api with clean-backend, web with clean-react | api, web | tagged @topic:local-walk @env:local @product:api,web @probed:declined | not ready |
  | api with clean-backend, web with clean-react | api, web | tagged @topic:local-walk @env:local @product:api,web,shop             | not ready |
  | api with clean-backend, web with clean-react, admin with clean-react | api, web | tagged @topic:local-walk @env:local @product:api,web,admin | ready |
  | api with clean-backend, web with clean-react | api      | absent                                                                | ready     |

#### Scenario Outline: in a change of `<named>` whose walks prove `<walks>`, validation leaves out `<left>`

- **GIVEN** a project with several servers, several web products, an app and a product that serves nothing <!-- projectOfEveryKind -->
- **AND** a ready change that names the products `<named>` <!-- changeNamesProducts -->
- **AND** each of its walks proves the products `<walks>` <!-- walksProve -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** validation names the products `<left>` as left out of every walk <!-- productsLeftOut -->

##### Examples:

  | named                                                      | walks                                            | left           |
  | ---------------------------------------------------------- | ------------------------------------------------ | -------------- |
  | api, web, admin                                            | api, web                                         | admin          |
  | api, web, admin                                            | api, web, admin                                  | none           |
  | api, web, admin                                            | api, web + api, admin                            | none           |
  | web, admin                                                 | web                                              | admin          |
  | web, admin                                                 | web, admin                                       | none           |
  | api, notifier                                              | none                                             | api, notifier  |
  | api, notifier                                              | api, notifier                                    | none           |
  | api, mobile                                                | none                                             | api, mobile    |
  | api, mobile                                                | api, mobile                                      | none           |
  | mobile, kiosk                                              | mobile                                           | kiosk          |
  | api, contracts                                             | none                                             | none           |
  | api, web, contracts                                        | api, web                                         | none           |
  | api, billing, notifier, web, admin, store, mobile          | api, web, admin, store + api, billing, notifier  | mobile         |
  | api, billing, notifier, web, admin, store, mobile          | api, billing, notifier, web, admin, store, mobile | none          |

#### Scenario Outline: in a change of `<named>` whose walks prove `<walks>`, validation advises on `<alone>`

- **GIVEN** a project with several servers, several web products, an app and a product that serves nothing <!-- projectOfEveryKind -->
- **AND** a ready change that names the products `<named>` <!-- changeNamesProducts -->
- **AND** each of its walks proves the products `<walks>` <!-- walksProve -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** validation advises that the products `<alone>` are proved alone <!-- productsProvedAlone -->

##### Examples:

  | named           | walks                 | readiness | alone    |
  | --------------- | --------------------- | --------- | -------- |
  | api, web        | api + web             | ready     | api, web |
  | api, web, admin | api, web + admin      | ready     | admin    |
  | api, web, admin | api, web + api, admin | ready     | none     |

### Requirement: A change too large for one slice is split or says what makes it one

`@by:person` [`@origin:2026-12-26-slices-are-counted`](https://github.com/aquine-kujaruk/openspec-schemas/issues/456)

Validation SHALL report a change as not ready when, in one product it builds, its plan has 85 tasks or more or the change holds 9 delta specs or more, unless a sentence of the plan above its phases ends with `@one-slice`. A change that names fewer than two products SHALL be counted whole. In a change of several products, the tasks of a product SHALL be those of the phases that name it and its delta specs those under its folder, and the phases that name no product SHALL be counted together. The finding SHALL name what it counted. Before the approval it SHALL say to split the change or to say what makes it one, and after it only to say what makes it one, because the approval fixed the number of changes.

#### Scenario Outline: a change of `<tasks>` task(s) and `<specs>` delta spec(s) whose plan `<declares>` is reported `<readiness>`

- **GIVEN** a ready change made with `<schema>` whose plan has `<tasks>` task(s) and which holds `<specs>` delta spec(s) <!-- changeOfSize -->
- **AND** its plan `<declares>` <!-- planDeclaresOneSlice -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<findings>` finding(s) of the rule `change-is-one-slice` are listed <!-- oneSliceFindings -->

##### Examples:

  | schema        | tasks | specs | declares                                         | readiness | findings |
  | ------------- | ----- | ----- | ------------------------------------------------ | --------- | -------- |
  | spec-plan     | 17    | 2     | says nothing                                     | ready     | 0        |
  | spec-plan     | 84    | 8     | says nothing                                     | ready     | 0        |
  | spec-plan     | 85    | 2     | says nothing                                     | not ready | 1        |
  | spec-plan     | 17    | 9     | says nothing                                     | not ready | 1        |
  | spec-plan     | 85    | 0     | says nothing                                     | not ready | 1        |
  | clean-backend | 201   | 14    | says nothing                                     | not ready | 1        |
  | clean-react   | 201   | 14    | says nothing                                     | not ready | 1        |
  | clean-backend | 201   | 14    | ends a sentence above its phases with @one-slice | ready     | 0        |
  | clean-backend | 201   | 14    | writes @one-slice only inside a phase            | not ready | 1        |
  | clean-backend | 201   | 14    | writes @one-slice only in a code span            | not ready | 1        |

#### Scenario Outline: in a change that names `<named>`, `<tasks>` task(s) and `<specs>` delta spec(s) make it `<readiness>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a ready change that names the products `<named>` <!-- changeNamesProducts -->
- **AND** its phases hold `<tasks>` task(s) and it holds `<specs>` delta spec(s) <!-- sizesByProduct -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** the rule `change-is-one-slice` names `<group>` <!-- oneSliceNames -->

##### Examples:

  | products                                                               | named            | tasks                                     | specs                              | readiness | group      |
  | ---------------------------------------------------------------------- | ---------------- | ----------------------------------------- | ---------------------------------- | --------- | ---------- |
  | api with clean-backend, web with clean-react                           | api              | 90 of api                                 | 2 of api                           | not ready | api        |
  | api with clean-backend, web with clean-react                           | api, web         | 60 of api and 60 of web                   | 5 of api and 5 of web              | ready     | nothing    |
  | api with clean-backend, web with clean-react                           | api, web         | 90 of api and 20 of web                   | 2 of api and 2 of web              | not ready | api        |
  | api with clean-backend, web with clean-react                           | api, web         | 20 of api and 20 of web                   | 3 of api and 9 of web              | not ready | web        |
  | api with clean-backend, web with clean-react                           | api, web         | 40 of api, 40 of web and 90 of no product | 2 of api and 2 of web              | not ready | no product |
  | api with clean-backend, web with clean-react, worker with clean-backend | api, web, worker | 60 of api, 60 of web and 60 of worker     | 5 of api, 5 of web and 5 of worker | ready     | nothing    |

#### Scenario Outline: a change too large for one slice in a plan approved `<approved>` is told to `<advice>`

- **GIVEN** a ready change made with `<schema>` whose plan has `<tasks>` task(s) and which holds `<specs>` delta spec(s) <!-- changeOfSize -->
- **AND** the plan records its approval as `<approved>` <!-- planApproved -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the finding of the rule `change-is-one-slice` says to `<advice>` <!-- oneSliceAdvises -->

##### Examples:

  | schema        | tasks | specs | approved   | advice                                    |
  | ------------- | ----- | ----- | ---------- | ----------------------------------------- |
  | clean-backend | 201   | 14    | none       | split the change or say what makes it one |
  | clean-backend | 201   | 14    | 2026-11-12 | say what makes it one                     |

### Requirement: A decision, a procedure or a screen stands in the phase that uses it

`@by:person` [`@origin:2026-12-26-plan-form-is-checked`](https://github.com/aquine-kujaruk/openspec-schemas/issues/478)

Validation SHALL report a change as not ready when its plan has phases and a decision, a procedure or a screen stands outside them. In a plan with no phase, they SHALL stand in sections of their own.

#### Scenario Outline: a `<kind>` in `<place>` of a plan `<phases>` is reported `<readiness>`

- **GIVEN** a ready change whose plan is `<phases>` and holds a `<kind>` in `<place>` <!-- blockStandsIn -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | kind      | place                | phases         | readiness |
  | --------- | -------------------- | -------------- | --------- |
  | decision  | a phase              | with phases    | ready     |
  | decision  | a section of its own | with phases    | not ready |
  | procedure | a section of its own | with phases    | not ready |
  | screen    | a section of its own | with phases    | not ready |
  | decision  | a section of its own | with no phases | ready     |

### Requirement: What stands before the phases is short and says no how

`@by:person` [`@origin:2026-12-26-plan-form-is-checked`](https://github.com/aquine-kujaruk/openspec-schemas/issues/478)

Validation SHALL report a change as not ready when the text of its plan before the phases, open questions aside, has more than 800 words, a block of code that is not a drawing, or the name of a file outside a link.

#### Scenario Outline: a plan whose text holds `<content>` is reported `<readiness>`

- **GIVEN** a ready change whose plan holds `<content>` before its phases <!-- planTextHolding -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | content              | readiness |
  | -------------------- | --------- |
  | 800 words            | ready     |
  | 801 words            | not ready |
  | a drawing in Mermaid | ready     |
  | a signature          | not ready |
  | the name of a file   | not ready |
  | a link to a file     | ready     |

### Requirement: A test comes before what it proves

`@by:person` [`@origin:2026-12-26-plan-form-is-checked`](https://github.com/aquine-kujaruk/openspec-schemas/issues/478)

Validation SHALL report a change as not ready when a task of a phase writes product code and the task that writes its test comes after it in that phase. In a phase that holds end-to-end tests, the first one SHALL come before the first product code. A task whose object has no test of its own SHALL NOT be asked for one.

#### Scenario Outline: `<first>` before `<second>` in a phase of `<workstream>` is reported `<readiness>`

- **GIVEN** a ready change with a phase of `<workstream>` that writes `<first>` and then `<second>` <!-- phaseWritesInOrder -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | workstream        | first                            | second                       | readiness |
  | ----------------- | -------------------------------- | ---------------------------- | --------- |
  | app-domain        | order.entity.test.ts             | order.entity.ts              | ready     |
  | app-domain        | order.entity.ts                  | order.entity.test.ts         | not ready |
  | app-domain        | list-orders.use-case.ts          | list-orders.feature.steps.ts | not ready |
  | app-domain        | order.repository-interface.ts    | list-orders.feature.steps.ts | ready     |
  | infrastructure    | order.repository-implementation.ts | order-repository.test.ts   | not ready |
  | adapters          | order.adapter.ts                 | order-adapter.test.ts        | not ready |
  | backend-framework | orders.e2e.ts                    | orders.controller.ts         | ready     |
  | backend-framework | orders.controller.ts             | orders.e2e.ts                | not ready |

### Requirement: Every task follows its context

`@by:person` [`@origin:2026-12-26-plan-form-is-checked`](https://github.com/aquine-kujaruk/openspec-schemas/issues/478)

Validation SHALL report a change as not ready when a task has no text before it in its phase, or stands after more than three others with no text between them.

#### Scenario Outline: a phase with `<tasks>` task(s) in a row after `<text>` is reported `<readiness>`

- **GIVEN** a ready change with a phase of `<tasks>` task(s) in a row after `<text>` <!-- tasksInRow -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | tasks | text        | readiness |
  | ----- | ----------- | --------- |
  | 4     | a paragraph | ready     |
  | 5     | a paragraph | not ready |
  | 1     | no text     | not ready |

### Requirement: A link of a change leads somewhere

`@by:person` [`@origin:2026-12-26-plan-form-is-checked`](https://github.com/aquine-kujaruk/openspec-schemas/issues/478)

Validation SHALL report a change as not ready when its plan or a delta spec links a file that does not exist or a heading its plan does not have.

#### Scenario Outline: a plan that links `<target>` is reported `<readiness>`

- **GIVEN** a ready change whose plan links `<target>` <!-- planLinksTarget -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | target                       | readiness |
  | ---------------------------- | --------- |
  | a delta spec it holds        | ready     |
  | a delta spec it does not hold | not ready |
  | the heading of a phase       | ready     |
  | a heading it does not have   | not ready |
  | an address of the web        | ready     |

### Requirement: A screen is seen without opening its spike

`@by:person` [`@origin:2026-12-26-plan-form-is-checked`](https://github.com/aquine-kujaruk/openspec-schemas/issues/478)

Validation SHALL report a change as not ready when a screen of its plan embeds no picture the change holds, unless the person declined to see that screen.

#### Scenario Outline: a screen approved `<approved>` with `<picture>` is reported `<readiness>`

- **GIVEN** a ready web change whose screen is approved `<approved>` and embeds `<picture>` <!-- screenEmbeds -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | approved   | picture                       | readiness |
  | ---------- | ----------------------------- | --------- |
  | 2026-11-16 | a picture the change holds    | ready     |
  | 2026-11-16 | a picture that does not exist | not ready |
  | 2026-11-16 | no picture                    | not ready |
  | declined   | no picture                    | ready     |

### Requirement: The decision model refuses only a fault it is sure of

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @by:person -->

Validation SHALL ask the decision model, for each text of a phase and the tasks right after it, whether the text gives something to understand first and whether a task needs the real code of another phase. It SHALL refuse only when the model is sure of the fault, SHALL advise when it is not sure, and SHALL NOT refuse for an answer that did not come while the model answered. Without its key the model is not reached, and the change SHALL be reported not ready.

#### Scenario Outline: with the key `<key>`, `<question>` answered `<answer>` is reported `<readiness>`

- **GIVEN** the key of the decision model is `<key>` <!-- decisionModelKey -->
- **AND** a ready change whose text is asked `<question>` and the model answers `<answer>` <!-- textJudged -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<advice>` advice about its form is listed <!-- formAdvice -->

##### Examples:

  | key        | question                     | answer | readiness | advice |
  | ---------- | ---------------------------- | ------ | --------- | ------ |
  | configured | does the text explain        | 1.00   | ready     | 0      |
  | configured | does the text explain        | 0.40   | ready     | 1      |
  | configured | does the text explain        | 0.20   | not ready | 0      |
  | configured | does a task wait for a phase | 0.10   | ready     | 0      |
  | configured | does a task wait for a phase | 0.80   | ready     | 1      |
  | configured | does a task wait for a phase | 0.90   | not ready | 0      |
  | configured | does the text explain        | none   | ready     | 1      |
  | missing    | does the text explain        | none   | not ready | 0      |

### Requirement: The decision model is not asked where the form allows it

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:agent -->

Validation SHALL NOT ask the decision model about the task that closes a phase, about a task marked `@unchanged`, or whether a phase that waits for others in its route waits for another.

#### Scenario Outline: `<part>` is asked `<asked>`

- **GIVEN** the key of the decision model is `<key>` <!-- decisionModelKey -->
- **AND** a ready change of two phases that holds `<part>` <!-- phasePart -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the questions asked about that part are `<asked>` <!-- questionsAsked -->

##### Examples:

  | key        | part                           | asked                                                |
  | ---------- | ------------------------------ | ---------------------------------------------------- |
  | configured | a task of the first phase      | does the text explain, does a task wait for a phase |
  | configured | a task of the last phase       | does the text explain                                |
  | configured | the closing task of a phase    | nothing                                              |
  | configured | a task marked @unchanged       | nothing                                              |

### Requirement: A hidden tag is read like a visible one

From the plan [2026-12-27-phases-breathe](https://github.com/aquine-kujaruk/openspec-schemas/issues/529). <!-- @origin:2026-12-27-phases-breathe @by:person -->

Validation SHALL read the tags of an HTML comment that holds only tags as if they were in sight, wherever a plan or a delta spec carries a tag. A comment that holds anything else SHALL give no tag.

#### Scenario Outline: a `<carrier>` that writes its tags `<written>` is reported `<readiness>`

- **GIVEN** a ready change whose `<carrier>` writes its tags `<written>` <!-- carrierWritesTags -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | carrier               | written                       | readiness |
  | --------------------- | ----------------------------- | --------- |
  | architecture decision | in a comment                  | ready     |
  | architecture decision | in sight                      | ready     |
  | architecture decision | in a comment with other words | not ready |
  | procedure             | in a comment                  | ready     |
  | procedure             | in a comment with other words | not ready |
  | added requirement     | in a comment                  | ready     |
  | added requirement     | in a comment with other words | not ready |
  | sentence that makes a large change one | in a comment | ready     |
  | sentence that makes a large change one | in a comment with other words | not ready |

### Requirement: A new plan shows no tag

From the plan [2026-12-27-phases-breathe](https://github.com/aquine-kujaruk/openspec-schemas/issues/529). <!-- @origin:2026-12-27-phases-breathe @by:person -->

Validation SHALL report a change as not ready when its plan was created on 2026-12-28 or later and the plan or a delta spec has a tag in sight. A tag named inside a code span or a block of code, or on the line above a requirement the spec removes, SHALL NOT count. A plan created before that day SHALL be left as it is.

#### Scenario Outline: a plan created on `<created>` with a tag `<written>` in `<place>` is reported `<readiness>`

- **GIVEN** a ready change whose plan was created on `<created>` <!-- planCreatedOn -->
- **AND** it has a tag `<written>` in `<place>` <!-- tagWrittenIn -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | created    | written        | place                     | readiness |
  | ---------- | -------------- | ------------------------- | --------- |
  | 2026-12-28 | in sight       | an architecture decision  | not ready |
  | 2026-12-28 | in a comment   | an architecture decision  | ready     |
  | 2026-12-28 | in sight       | a sentence of the plan    | not ready |
  | 2026-12-28 | in a comment   | a sentence of the plan    | ready     |
  | 2026-12-28 | in a code span | a sentence of the plan    | ready     |
  | 2026-12-28 | in sight       | a requirement             | not ready |
  | 2026-12-28 | in a comment   | a requirement             | ready     |
  | 2026-12-28 | in sight       | the line above a removed requirement | ready |
  | 2026-12-27 | in sight       | an architecture decision  | ready     |
  | 2026-12-27 | in sight       | a requirement             | ready     |

### Requirement: A phase of a new plan comes in short pieces

From the plan [2026-12-27-phases-breathe](https://github.com/aquine-kujaruk/openspec-schemas/issues/529). <!-- @origin:2026-12-27-phases-breathe @by:person -->

Validation SHALL report a change as not ready when its plan was created on 2026-12-28 or later and a phase has a paragraph of more than 80 words, or a task or an item of a list of more than 50. The address of a link, a tag, a table and a block of code SHALL NOT count. A plan created before that day SHALL be left as it is.

#### Scenario Outline: a plan created on `<created>` with a `<piece>` of `<words>` words in a phase is reported `<readiness>`

- **GIVEN** a ready change whose plan was created on `<created>` <!-- planCreatedOn -->
- **AND** a phase of it has a `<piece>` of `<words>` words <!-- phasePieceOfWords -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | created    | piece               | words | readiness |
  | ---------- | ------------------- | ----- | --------- |
  | 2026-12-28 | paragraph           | 80    | ready     |
  | 2026-12-28 | paragraph           | 81    | not ready |
  | 2026-12-28 | paragraph of several lines | 81 | not ready |
  | 2026-12-28 | task                | 50    | ready     |
  | 2026-12-28 | task                | 51    | not ready |
  | 2026-12-28 | item of a list      | 51    | not ready |
  | 2026-12-28 | step of a procedure | 51    | not ready |
  | 2026-12-28 | block of code       | 81    | ready     |
  | 2026-12-28 | table               | 81    | ready     |
  | 2026-12-27 | paragraph           | 81    | ready     |

### Requirement: A plan is not ready while a judgement it needs was not made

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @by:person -->

When validation needs the decision model and cannot reach it, it SHALL report the change as not ready with one finding of the rule `decision-model-answers`. The finding SHALL name the cause: the variable that is not set, a key the model refused, an allowance that is used up, or a model that gave no answer. It SHALL say how many judgements were not made. Validation SHALL NOT need the model for a text whose answer the change already keeps, nor for a plan that holds nothing to judge.

#### Scenario Outline: a plan with `<toJudge>` text(s) to judge, `<kept>` of them kept, and the decision model `<model>` is `<readiness>` naming `<named>`

- **GIVEN** a ready change whose plan holds `<toJudge>` text(s) the decision model judges <!-- planHoldsTextsToJudge -->
- **AND** the change keeps the answer of `<kept>` of them <!-- changeKeepsAnswers -->
- **AND** the decision model is `<model>` <!-- decisionModelIs -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** the finding of the decision model names `<named>` <!-- outageFindingNames -->

##### Examples:

  | toJudge | kept | model                         | readiness | named                                     |
  | ------- | ---- | ----------------------------- | --------- | ----------------------------------------- |
  | 3       | 0    | answering                     | ready     | nothing                                   |
  | 3       | 0    | without its key               | not ready | OPEN_CODE_API_KEY and 3 judgements        |
  | 3       | 1    | without its key               | not ready | OPEN_CODE_API_KEY and 2 judgements        |
  | 3       | 3    | without its key               | ready     | nothing                                   |
  | 0       | 0    | without its key               | ready     | nothing                                   |
  | 3       | 0    | refusing the key              | not ready | the key refused and 3 judgements          |
  | 3       | 0    | out of allowance              | not ready | the allowance used up and 3 judgements    |
  | 3       | 0    | not answering                 | not ready | no answer and 3 judgements                |

### Requirement: The drawing of a plan draws the waits of its phases

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

In a change whose phases name workstreams, validation SHALL report it as not ready when a drawing of its plan and its route disagree on whether one phase waits for another, directly or through others: a solid arrow, or a chain of them, from one phase to another says that the second waits for the first. The finding SHALL name the wait the drawing lacks, or the arrow no wait backs. A plan with no drawing of its phases SHALL NOT be reported by this rule.

#### Scenario Outline: a drawing with the arrows `<arrows>` is reported `<readiness>`

- **GIVEN** a ready change whose phases are 1 `app-domain`, 2 `backend-framework` and 3 `modules`, and whose plan draws `<arrows>` <!-- threePhasePlanDraws -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | arrows                            | readiness |
  | --------------------------------- | --------- |
  | P1 --> P2, P2 --> P3              | ready     |
  | P1 --> P2, P1 --> P3, P2 --> P3   | ready     |
  | P1 --> P3, P2 --> P3              | not ready |
  | P1 --> P2                         | not ready |
  | P1 --> P2, P2 --> P3, P3 --> P1   | not ready |
  | P1 -.-> P2, P2 --> P3             | not ready |
  | no drawing                        | ready     |

### Requirement: A dotted arrow of the drawing is a signature its phase links

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:agent -->

Validation SHALL report a change as not ready when a drawing of its plan has a dotted arrow from one phase to another and the text of the second links nothing of the first.

#### Scenario Outline: a dotted arrow from phase 1 to phase 2, whose text links `<linked>`, is reported `<readiness>`

- **GIVEN** a ready change whose phases are 1 `app-domain`, 2 `backend-framework` and 3 `modules`, and whose plan draws `<arrows>` <!-- threePhasePlanDraws -->
- **AND** the text of phase 2 links `<linked>` <!-- phaseTwoLinks -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | arrows                                                  | linked                  | readiness |
  | ------------------------------------------------------- | ----------------------- | --------- |
  | P1 --> P2, P2 --> P3, P1 -. the repository .-> P2       | the heading of phase 1  | ready     |
  | P1 --> P2, P2 --> P3, P1 -. the repository .-> P2       | a section of phase 1    | ready     |
  | P1 --> P2, P2 --> P3, P1 -. the repository .-> P2       | nothing of phase 1      | not ready |

### Requirement: Only a phase that joins others says what it waits for

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

A phase MAY carry, under its heading, one line `**Waits for**` that links the heading of each phase it waits for, or says `nothing`. Validation SHALL report the change as not ready when that line stands in a phase whose workstream waits for no other in the topology of its schema, when it links something that is no phase of the plan, or when the waits of the plan make a circle. The finding SHALL name the phase and the repair.

#### Scenario Outline: the phase of `<phase>` with the line `<line>` makes the change `<readiness>`

- **GIVEN** a ready change of the products `api` and `web` whose phases are, in order, `api/app-domain`, `api/modules`, `web/app-domain`, `web/modules` and one that names no workstream <!-- readyCrossingChangeWithFivePhases -->
- **AND** the phase `<phase>` carries the line `<line>` <!-- phaseCarriesWaitLine -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | phase                      | line                                  | readiness |
  | -------------------------- | ------------------------------------- | --------- |
  | web/modules                | none                                  | ready     |
  | web/modules                | Waits for api/modules                 | ready     |
  | web/app-domain             | Waits for api/modules                 | not ready |
  | web/modules                | Waits for a section of api/modules    | not ready |
  | the one with no workstream | Waits for nothing                     | ready     |

#### Scenario Outline: the lines `<first>` and `<second>` together make the change `<readiness>`

- **GIVEN** a ready change of the products `api` and `web` whose phases are, in order, `api/app-domain`, `api/modules`, `web/app-domain`, `web/modules` and one that names no workstream <!-- readyCrossingChangeWithFivePhases -->
- **AND** the phase `api/modules` carries the line `<first>` and the phase `web/modules` the line `<second>` <!-- twoPhasesCarryWaitLines -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | first                 | second                | readiness |
  | --------------------- | --------------------- | --------- |
  | none                  | Waits for api/modules | ready     |
  | Waits for web/modules | Waits for api/modules | not ready |

### Requirement: A phase is written after the phases it waits for

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:agent -->

Validation SHALL report a change as not ready when a phase of its plan is written before a phase it waits for, so that the order of the plan is an order in which it can be built.

#### Scenario Outline: a plan whose phases are written `<order>` is reported `<readiness>`

- **GIVEN** a change whose phases build, in this order, `<order>` <!-- phasesWrittenInOrder -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | order                                  | readiness |
  | -------------------------------------- | --------- |
  | app-domain, backend-framework, modules | ready     |
  | infrastructure, app-domain, modules    | ready     |
  | backend-framework, app-domain, modules | not ready |
  | app-domain, modules, backend-framework | not ready |

### Requirement: A change keeps no stage in its metadata

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:agent -->

Validation SHALL report a change as not ready while its `.openspec.yaml` holds `x-stage`, which releases before this one wrote there, and SHALL say to delete that line and start the phase again.

#### Scenario Outline: a change whose metadata holds `<held>` is reported `<readiness>`

- **GIVEN** a ready change whose `.openspec.yaml` holds `<held>` <!-- metadataHolds -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<findings>` finding(s) of the rule `stage-state-left-the-change` are listed <!-- stageStateFindings -->

##### Examples:

  | held                         | readiness | findings |
  | ---------------------------- | --------- | -------- |
  | no stage                     | ready     | 0        |
  | x-stage: "Phase 1: The core" | not ready | 1        |

### Requirement: The verdict of an earlier release is not read from a change

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

Validation SHALL report a change as not ready while its metadata holds `x-verified`, the verdict an earlier release recorded there, and the finding SHALL say to remove the line and to verify the change again.

#### Scenario Outline: a change whose metadata holds `<metadata>` is reported `<readiness>`

- **GIVEN** a ready change whose metadata holds `<metadata>` <!-- readyChangeWithMetadata -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | metadata                 | readiness |
  | ------------------------ | --------- |
  | no verdict               | ready     |
  | x-verified with a digest | not ready |

### Requirement: A change is not ready while the project declares a checkpoint badly

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:agent -->

Validation SHALL report a change as not ready while a checkpoint the project declares has a fault, so that no change reaches its verification with a checkpoint that cannot run. The finding SHALL name the checkpoint, the fault and that the configuration is the person's to correct.

#### Scenario Outline: with a project checkpoint that `<declared>`, a change is reported `<readiness>`

- **GIVEN** a ready change in a project whose configuration declares a checkpoint that `<declared>` <!-- projectCheckpointThat -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | declared                                    | readiness |
  | ------------------------------------------- | --------- |
  | names a command and reads the code          | ready     |
  | waits for a checkpoint nobody declares      | not ready |
  | has the name of a checkpoint of the package | not ready |
  | names no command                            | not ready |
