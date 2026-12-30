# factory/audit/audit Specification

## Purpose
Review the judgement rules of the architecture (the reviewer rubric) with a calibrated decision model, apart from the binary verdict: `factory line audit` asks each rubric row as a yes/no question over the touched files, narrows every yes to the lines that carry it, and prints warnings with their certainty. It never fails the pipeline and never names a product.

## Requirements

### Requirement: review-apart-from-verdict · review exits zero and runs after the deterministic tools

`@by:agent`

`factory line audit` SHALL exit with status 0 whatever warnings it finds when its run is complete, SHALL NOT be part of `factory line check`, and in the harness order SHALL run after the deterministic tools, because a model call spends tokens that a deterministic finding makes unnecessary. An incomplete run exits with status 4.

#### Scenario Outline: the review prints `<warnings>` warnings and exits zero

- **GIVEN** a core whose touched files raise `<warnings>` rubric warnings <!-- touchedFilesRaise -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** it exits with status `<status>` <!-- exitStatus -->
- **AND** the output lists `<warnings>` warnings <!-- warningsListed -->

##### Examples:

  | warnings | status |
  | -------- | ------ |
  | 0        | 0      |
  | 3        | 0      |

### Requirement: review-needs-configured-key · review refuses to run without the configured key

`@by:agent`

`factory line audit` SHALL read the decision model's API key from the variable the harness configuration names in `.env`, and when the variable is absent SHALL print the variable's name and exit with status 2 without calling the model, so the caller can tell a review that did not run from one that found nothing.

#### Scenario Outline: a `<key>` key leads to `<outcome>`

- **GIVEN** the configured key variable is `<key>` <!-- keyVariableState -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** the outcome is `<outcome>` <!-- reviewOutcome -->

##### Examples:

  | key     | outcome                                   |
  | ------- | ----------------------------------------- |
  | present | the model is called and warnings print    |
  | absent  | the variable's name prints and status is 2 |

### Requirement: review-scopes-touched-files · review judges only the files touched since its last pass

`@by:agent`

`factory line audit` SHALL judge only the core files changed since the pass it last recorded, and when no pass is recorded, or the recorded pass judged under another rubric (a row's question or folders changed), SHALL judge every core file; a file untouched since a pass that cleared it under the same rubric is not sent to the model again.

#### Scenario Outline: `<touched>` touched files after `<previous>` are judged

- **GIVEN** the last recorded pass is `<previous>` <!-- lastRecordedPass -->
- **AND** `<touched>` core files changed since then <!-- filesTouchedSince -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** `<judged>` files are sent to the model <!-- filesJudged -->

##### Examples:

  | previous | touched | judged |
  | -------- | ------- | ------ |
  | none     | 2       | all    |
  | recorded | 2       | 2      |
  | recorded | 0       | 0      |
  | recorded under another rubric | 0 | all |

### Requirement: review-narrows-to-lines · review narrows every finding from files to lines

`@by:agent`

For every rubric row answered yes over a set of files, `factory line audit` SHALL ask again over the classes, methods and interfaces of each answering file, split with the AST, and SHALL keep narrowing the answering span until it reports line ranges; a file MAY yield several ranges for one row.

#### Scenario Outline: a row found in `<unit>` is reported as `<ranges>` ranges

- **GIVEN** a file whose `<unit>` carries a rubric finding <!-- unitCarriesFinding -->
- **WHEN** `factory line audit` narrows the finding <!-- reviewNarrows -->
- **THEN** the output reports `<ranges>` line ranges for that file <!-- rangesReported -->

##### Examples:

  | unit                   | ranges |
  | ---------------------- | ------ |
  | one method             | 1      |
  | two methods            | 2      |
  | the whole class header | 1      |

### Requirement: review-finding-names-row-and-certainty · every review warning names its row, certainty, file and lines

`@by:agent`

Every warning `factory line audit` prints from a model verdict SHALL carry the rubric row id, the model's probability for that row, the file path and the line range. A model verdict below the configured certainty threshold SHALL print nothing. An inventory warning SHALL carry its row id and the context path.

#### Scenario Outline: probability `<probability>` against threshold `<threshold>` prints `<printed>`

- **GIVEN** the certainty threshold is `<threshold>` <!-- certaintyThreshold -->
- **AND** the model answers `<probability>` for row `<row>` on a span <!-- modelAnswers -->
- **WHEN** `factory line audit` reports <!-- reviewReports -->
- **THEN** the warning printed is `<printed>` <!-- warningPrinted -->

##### Examples:

  | row | probability | threshold | printed                                      |
  | --- | ----------- | --------- | -------------------------------------------- |
  | S09 | 0.93        | 0.85      | S09 p=0.93 at the file and lines of the span |
  | S09 | 0.60        | 0.85      | nothing                                      |
  | S05 | 0.85        | 0.85      | S05 p=0.85 at the file and lines of the span |

### Requirement: review-rows-are-generic · rubric questions name no product

`@by:agent`

Every rubric row `factory line audit` asks SHALL be a generic yes/no question about the architecture (a technology named in the domain, a domain object built by a repository) and SHALL NOT name a library, a provider or a business concept of one product, so the same command serves every application built with the package.

#### Scenario Outline: the row `<row>` worded as `<wording>` is `<verdict>`

- **GIVEN** a rubric row `<row>` worded `<wording>` <!-- rowWorded -->
- **WHEN** the rubric is loaded <!-- rubricLoaded -->
- **THEN** the row is `<verdict>` <!-- rowVerdict -->

##### Examples:

  | row | wording                                                        | verdict  |
  | --- | -------------------------------------------------------------- | -------- |
  | S09 | this domain file names a technology, library or provider       | accepted |
  | S09 | this domain file names the payment provider of the product     | rejected |

### Requirement: review-asks-core-and-schema-rows · review asks the rows of the core and the rows of the schema

`@by:agent`

`factory line audit` SHALL ask the rubric rows of the product's schema: the rows of the core the schema names, then the rows the schema adds. A schema that adds no row SHALL be asked the core's rows alone, and a row id SHALL belong to one rubric only.

#### Scenario Outline: a product of `<schema>` is asked the rows `<asked>`

- **GIVEN** a core whose rubric has the rows `<coreRows>` <!-- coreRubricRows -->
- **AND** the schema `<schema>` names that core and adds the rows `<schemaRows>` <!-- schemaAddsRows -->
- **WHEN** `factory line audit` runs over a product of `<schema>` <!-- reviewRunsOverProductOf -->
- **THEN** the rows asked are `<asked>` <!-- rowsAsked -->

##### Examples:

  | coreRows | schema        | schemaRows | asked              |
  | -------- | ------------- | ---------- | ------------------ |
  | S05, S06 | clean-cli | none       | S05, S06           |
  | S05, S06 | clean-react   | S01, S02   | S05, S06, S01, S02 |

### Requirement: review-judges-declared-modules · review judges the modules the product declares

`@by:person`

`factory line audit` SHALL select the core files under the modules the product's configuration declares, the same modules the deterministic tools read, and SHALL NOT keep a modules setting of its own, so that moving a product's code never leaves the review looking elsewhere.

#### Scenario Outline: modules declared at `<modules>` judge `<judged>` of `<count>` files

- **GIVEN** the product declares its modules at `<modules>` <!-- productDeclaresModules -->
- **AND** `<count>` core files sit under `<folder>` <!-- coreFilesUnder -->
- **AND** no pass is recorded <!-- noPassRecorded -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** `<judged>` files are sent to the model <!-- filesJudged -->

##### Examples:

  | modules   | folder  | count | judged |
  | --------- | ------- | ----- | ------ |
  | factory/* | factory | 3     | 3      |
  | src/*     | src     | 3     | 3      |

### Requirement: review-reports-incomplete · a review that judged nothing or skipped a row says so

`@by:agent`

`factory line audit` SHALL report the run incomplete and exit with status 4, naming each cause, when the folders its rows ask select no core file of a product that has core files, when a rubric row is rejected as not generic, or when a call to the decision model fails, so that a review that judged nothing is never read as a clean pass.

#### Scenario Outline: `<selected>` selected files and `<rejected>` rejected rows leave the review `<outcome>`

- **GIVEN** a product with `<count>` core files <!-- productWithCoreFiles -->
- **AND** the asked folders select `<selected>` of them <!-- foldersSelect -->
- **AND** the rubric has `<rejected>` rejected rows <!-- rubricRejectedRows -->
- **AND** the decision model `<model>` <!-- decisionModelState -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** the audit outcome is `<outcome>` <!-- auditOutcomeIs -->
- **AND** it exits with status `<status>` <!-- exitStatus -->

##### Examples:

  | count | selected | rejected | model   | outcome                          | status |
  | ----- | -------- | -------- | ------- | -------------------------------- | ------ |
  | 3     | 3        | 0        | answers | complete                         | 0      |
  | 3     | 0        | 0        | answers | incomplete: no core file selected | 4      |
  | 3     | 3        | 1        | answers | incomplete: a row was rejected   | 4      |
  | 3     | 3        | 0        | fails   | incomplete: the model failed     | 4      |

### Requirement: review-inventories-domain-entities · a bounded context with a domain has an entity

`@by:person`

When the clean core's inventory row S27 is active, `factory line audit` SHALL warn once at the path of each bounded context with domain files and no entity file. It SHALL use the current inventory even when the last recorded pass cleared all surviving files. The inventory warning SHALL NOT send source to the decision model.

#### Scenario: deleting the last entity raises an inventory warning

- **GIVEN** an audit passed with an entity and other domain files in a context <!-- contextHasAuditedEntity -->
- **WHEN** the last entity is deleted and the audit runs again <!-- lastEntityDeleted -->
- **THEN** the audit warns at the context path without submitting unchanged source again <!-- contextWarnedFromInventory -->

### Requirement: review-proposes-domain-service-owner · an ownership warning proposes a domain object

`@by:person`

A model warning for a domain service outside `shared` SHALL propose a domain object to own its logic. When the service identifies an existing owner in its context, the proposal SHALL name it.

#### Scenario: a domain service refers to its owner in the context

- **GIVEN** the rubric flags a service referencing an existing local entity <!-- serviceReferencesOwner -->
- **WHEN** the audit runs <!-- reviewRuns -->
- **THEN** the domain service warning proposes the entity <!-- ownershipWarningNamesEntity -->

### Requirement: review-full-pass · a full review judges every file of the declared modules

`@by:person` [`@origin:2026-11-30-domain-rules-catch-corruption`](https://github.com/aquine-kujaruk/openspec-schemas/issues/251)

`factory line audit --full` SHALL judge every core file of the modules the product declares, whatever the recorded pass, and SHALL record the pass as any review does.

#### Scenario Outline: with the last pass `<previous>` and `<touched>` touched files, `--full` judges `<judged>` files

- **GIVEN** the last recorded pass is `<previous>` <!-- lastRecordedPass -->
- **AND** `<touched>` core files changed since then <!-- filesTouchedSince -->
- **WHEN** `factory line audit --full` runs <!-- fullReviewRuns -->
- **THEN** `<judged>` files are sent to the model <!-- filesJudged -->

##### Examples:

  | previous | touched | judged |
  | -------- | ------- | ------ |
  | recorded | 0       | all    |
  | recorded | 2       | all    |

### Requirement: review-gives-checklist · a warning says where the corruption hides

`@by:person` [`@origin:2026-11-30-domain-rules-catch-corruption`](https://github.com/aquine-kujaruk/openspec-schemas/issues/251)

A rubric row MAY carry a checklist: the signs, in code, of the corruption its question asks about. The review SHALL send the checklist to the model with the question, and every warning of that row SHALL print it under the finding, so that the agent fixing it knows where to look.

#### Scenario: a warning of a row with a checklist prints it

- **GIVEN** a rubric row with a checklist that flags a file <!-- rowWithChecklistFlags -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** the warning prints the row's checklist under the finding <!-- warningPrintsChecklist -->

### Requirement: review-reads-row-kinds · the review treats a row by the kind it declares, never by its id

`@by:person` [`@origin:2026-11-30-factory-knows-no-schema`](https://github.com/aquine-kujaruk/openspec-schemas/issues/255)

A rubric row MAY declare a kind in its `Kind` column: `entity-schema` (asked only of a schema that defines an entity, which the row's checklist or the core's layout names), `inventory` (judged across a context's files, reporting a context with a domain and no entity), or `ownership` (its warning proposes a domain object of the context to own the logic). The review SHALL apply each behaviour to every row of that kind, whatever its id, and SHALL treat a row with no kind as a plain per-file question. Which folder holds the domain and which suffix marks an entity SHALL be read from the core the product is built with, not from the review.

#### Scenario Outline: a row `<id>` of kind `<kind>` is treated as `<treatment>`

- **GIVEN** a rubric row `<id>` declaring the kind `<kind>` <!-- rubricRowOfKind -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** the row is treated as `<treatment>` <!-- rowTreatedAs -->

##### Examples:

  | id  | kind          | treatment                                          |
  | --- | ------------- | -------------------------------------------------- |
  | X01 | inventory     | an inventory of contexts without an entity         |
  | X02 | entity-schema | a question asked only of entity schemas            |
  | X03 | ownership     | a warning that proposes an owning domain object    |
  | X04 | none          | a plain per-file question                          |

### Requirement: review-names-unreachable-model · a review the model did not answer names the cause

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @by:person -->

When the decision model does not answer a review, `factory line audit` SHALL report the review as incomplete, SHALL print the cause by name and SHALL exit with a status other than 0: a key the model refused, with the variable that holds it; an allowance that is used up; or a model that gave no answer, with its status. It SHALL NOT print the key, and SHALL NOT record the pass, so the same files are judged again.

#### Scenario Outline: a review whose model `<model>` prints `<printed>` and is `<outcome>`

- **GIVEN** a product with two files touched since its last review <!-- twoFilesTouched -->
- **AND** the decision model `<model>` <!-- decisionModelDoes -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** it prints `<printed>` <!-- reviewPrints -->
- **AND** the review is `<outcome>` <!-- reviewIs -->
- **AND** the pass is `<pass>` <!-- passIs -->

##### Examples:

  | model                      | printed                                   | outcome    | pass         |
  | -------------------------- | ----------------------------------------- | ---------- | ------------ |
  | answers every question     | its warnings                              | complete   | recorded     |
  | refuses the key            | the key refused and OPEN_CODE_API_KEY     | incomplete | not recorded |
  | is out of allowance        | the allowance used up                     | incomplete | not recorded |
  | gives no answer            | no answer and the status                  | incomplete | not recorded |
