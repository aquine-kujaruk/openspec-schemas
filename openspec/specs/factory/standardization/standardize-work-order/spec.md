# factory/standardization/standardize-work-order Specification

## Purpose
Archiving changes: a verified change has its spec deltas merged, what its plan declares applied to the consolidated decisions and procedures, and is then kept as immutable history. Archiving applies what was decided while planning; it decides nothing and asks nothing.

## Requirements

### Requirement: The plan's tags are applied to the consolidated decisions

`@by:agent`

Archiving SHALL apply, to the consolidated decisions, the operation each decision block of the plan is tagged with: `@adds` adds the block, `@modifies` replaces the block of the same slug, `@replaces` removes the named block and adds the new one, `@renames` gives the named block its new slug, `@removes` removes the named block. It SHALL do so without asking the person anything.

#### Scenario Outline: `<tag>` on `<slug>` turns the decisions `<before>` into `<after>`

- **GIVEN** the consolidated decisions `<before>` <!-- consolidatedDecisionsBefore -->
- **AND** a verified change `<change>` whose plan has the decision block `<slug>` tagged `<tag>` <!-- verifiedChangeDecisionTagged -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the consolidated decisions are `<after>` <!-- consolidatedDecisionsAfter -->
- **AND** the person was asked `<asked>` question(s) <!-- questionsAsked -->

##### Examples:

  | before                    | change       | slug             | tag                      | date       | after            | asked |
  | ------------------------- | ------------ | ---------------- | ------------------------ | ---------- | ---------------- | ----- |
  | none                      | add-orders   | money-in-cents   | @adds                    | 2026-11-20 | money-in-cents   | 0     |
  | money-in-cents            | tune-money   | money-in-cents   | @modifies:money-in-cents | 2026-12-01 | money-in-cents   | 0     |
  | money-in-cents            | use-decimals | money-as-decimal | @replaces:money-in-cents | 2026-12-01 | money-as-decimal | 0     |
  | money-in-cents            | rename-money | integer-money    | @renames:money-in-cents  | 2026-12-01 | integer-money    | 0     |
  | money-in-cents, no-router | add-router   | no-router        | @removes:no-router       | 2026-12-01 | money-in-cents   | 0     |

### Requirement: Every consolidated block names the change that last wrote it

`@by:person` [`@origin:2026-12-08-archive-lives-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/339)

Archiving SHALL stamp each consolidated decision, procedure and requirement it adds, rewrites or renames with its origin: the name under which the change was archived. When the change lives in GitHub, the origin SHALL link the issue of its plan. Nothing else SHALL write an origin.

#### Scenario Outline: `<slug>` written by `<change>` on `<date>` has the origin `<origin>`

- **GIVEN** the consolidated decisions `<before>` <!-- consolidatedDecisionsBefore -->
- **AND** a verified change `<change>` whose plan has the decision block `<slug>` tagged `<tag>` <!-- verifiedChangeDecisionTagged -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the consolidated decision `<slug>` has the origin `<origin>` <!-- consolidatedDecisionOrigin -->

##### Examples:

  | before         | change     | slug           | tag                      | date       | origin                |
  | -------------- | ---------- | -------------- | ------------------------ | ---------- | --------------------- |
  | none           | add-orders | money-in-cents | @adds                    | 2026-11-20 | 2026-11-20-add-orders |
  | money-in-cents | tune-money | money-in-cents | @modifies:money-in-cents | 2026-12-01 | 2026-12-01-tune-money |

#### Scenario Outline: a `<kind>` written by a change that lives in `<place>` has an origin that links `<link>`

- **GIVEN** a verified change `<change>` that lives in `<place>` and adds a `<kind>` <!-- verifiedChangeLivingInAdds -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** that `<kind>` has the origin `<origin>` and links `<link>` <!-- originLinks -->

##### Examples:

  | place            | change     | kind        | date       | origin                | link         |
  | ---------------- | ---------- | ----------- | ---------- | --------------------- | ------------ |
  | GitHub           | add-orders | decision    | 2026-12-08 | 2026-12-08-add-orders | the issue 46 |
  | GitHub           | add-orders | procedure   | 2026-12-08 | 2026-12-08-add-orders | the issue 46 |
  | GitHub           | add-orders | requirement | 2026-12-08 | 2026-12-08-add-orders | the issue 46 |
  | the local folder | add-orders | requirement | 2026-12-08 | 2026-12-08-add-orders | nothing      |

#### Scenario Outline: a requirement the change `<operation>` has the origin `<origin>`

- **GIVEN** a standing requirement written by `2026-11-20-add-money` <!-- standingRequirement -->
- **AND** a verified change `<change>` that `<operation>` it <!-- verifiedChangeOnRequirement -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the standing requirement has the origin `<origin>` <!-- requirementOrigin -->

##### Examples:

  | operation | change     | date       | origin                |
  | --------- | ---------- | ---------- | --------------------- |
  | modifies  | add-orders | 2026-12-08 | 2026-12-08-add-orders |
  | renames   | add-orders | 2026-12-08 | 2026-12-08-add-orders |
  | leaves    | add-orders | 2026-12-08 | 2026-11-20-add-money  |

### Requirement: Consolidation keeps the decision and leaves the narrative in the change

`@by:agent`

A consolidated decision SHALL hold its statement, where it applies, what enforces it and a short reason. The alternatives and consequences the plan lists SHALL stay in the archived plan and SHALL NOT be copied to the consolidated block.

#### Scenario Outline: a block listing `<alternatives>` alternative(s) consolidates with `<consolidatedAlternatives>`

- **GIVEN** the consolidated decisions `<before>` <!-- consolidatedDecisionsBefore -->
- **AND** a verified change `<change>` whose plan has the decision block `<slug>` tagged `<tag>` <!-- verifiedChangeDecisionTagged -->
- **AND** that block lists `<alternatives>` alternative(s) <!-- blockListsAlternatives -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the consolidated decision `<slug>` lists `<consolidatedAlternatives>` alternative(s) <!-- consolidatedDecisionAlternatives -->
- **AND** the archived plan of `<change>` lists `<archivedAlternatives>` alternative(s) for `<slug>` <!-- archivedPlanAlternatives -->

##### Examples:

  | before | change     | slug           | tag   | alternatives | date       | consolidatedAlternatives | archivedAlternatives |
  | ------ | ---------- | -------------- | ----- | ------------ | ---------- | ------------------------ | -------------------- |
  | none   | add-orders | money-in-cents | @adds | 2            | 2026-11-20 | 0                        | 2                    |

### Requirement: A tag that no longer holds stops the archive and raises feedback

`@by:agent`

When a tag of the plan does not hold against the consolidated tree at the moment of archiving, archiving SHALL write nothing, SHALL leave the change active, and SHALL raise feedback naming the block.

#### Scenario Outline: `<tag>` on `<slug>` against `<before>` leaves `<change>` `<place>`

- **GIVEN** the consolidated decisions `<before>` <!-- consolidatedDecisionsBefore -->
- **AND** a verified change `<change>` whose plan has the decision block `<slug>` tagged `<tag>` <!-- verifiedChangeDecisionTagged -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the change `<change>` is `<place>` <!-- changePlace -->
- **AND** the consolidated decisions are `<after>` <!-- consolidatedDecisionsAfter -->
- **AND** feedback is raised naming the block `<slug>` <!-- feedbackNamesBlock -->

##### Examples:

  | before         | change       | slug             | tag                      | date       | place        | after          |
  | -------------- | ------------ | ---------------- | ------------------------ | ---------- | ------------ | -------------- |
  | none           | use-decimals | money-as-decimal | @replaces:money-in-cents | 2026-12-01 | still active | none           |
  | money-in-cents | add-orders   | money-in-cents   | @adds                    | 2026-12-01 | still active | money-in-cents |

### Requirement: A block another change rewrote since the plan saw it stops the archive

`@by:agent`

A plan that modifies, replaces, renames or removes a consolidated block records the origin it saw on that block. When the block's origin is no longer that one at the moment of archiving, archiving SHALL leave the change active.

#### Scenario Outline: `<target>` seen as `<seenOrigin>` and now `<currentOrigin>` leaves `<change>` `<place>`

- **GIVEN** the consolidated decision `<target>` whose origin is `<currentOrigin>` <!-- consolidatedDecisionWithOrigin -->
- **AND** a verified change `<change>` whose plan modifies `<target>` as seen with the origin `<seenOrigin>` <!-- planModifiesAsSeen -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the change `<change>` is `<place>` <!-- changePlace -->

##### Examples:

  | target         | currentOrigin         | change     | seenOrigin            | date       | place        |
  | -------------- | --------------------- | ---------- | --------------------- | ---------- | ------------ |
  | money-in-cents | 2026-11-20-add-orders | tune-money | 2026-11-20-add-orders | 2026-12-01 | archived     |
  | money-in-cents | 2026-11-25-add-prices | tune-money | 2026-11-20-add-orders | 2026-12-01 | still active |

### Requirement: Decisions consolidate by area and topic

`@by:agent`

A decision SHALL be consolidated in the file of its area and topic, the area being `product` or `production`.

#### Scenario Outline: `<slug>` of area `<area>` and topic `<topic>` is consolidated in `<path>`

- **GIVEN** a verified change `<change>` whose plan adds the decision `<slug>` in the area `<area>` and topic `<topic>` <!-- verifiedChangeAddsDecisionIn -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the decision `<slug>` is consolidated in `<path>` <!-- decisionConsolidatedIn -->

##### Examples:

  | change     | slug           | area       | topic    | date       | path                                 |
  | ---------- | -------------- | ---------- | -------- | ---------- | ------------------------------------ |
  | add-orders | money-in-cents | product    | money    | 2026-11-20 | openspec/adr/product/money.md        |
  | add-ci     | ci-runs-checks | production | delivery | 2026-11-21 | openspec/adr/production/delivery.md  |

### Requirement: Procedures consolidate by purpose and topic

`@by:agent`

A procedure SHALL be consolidated in the file of its purpose and topic, keeping the environments it is tagged with.

#### Scenario Outline: `<slug>` of purpose `<purpose>` and topic `<topic>` is consolidated in `<path>`

- **GIVEN** a verified change `<change>` whose plan adds the procedure `<slug>` of purpose `<purpose>` and topic `<topic>` for the environments `<envs>` <!-- verifiedChangeAddsProcedureOf -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the procedure `<slug>` is consolidated in `<path>` <!-- procedureConsolidatedIn -->
- **AND** the consolidated procedure `<slug>` is tagged for the environments `<envs>` <!-- consolidatedProcedureEnvs -->

##### Examples:

  | change            | slug        | purpose  | topic | envs           | date       | path                               |
  | ----------------- | ----------- | -------- | ----- | -------------- | ---------- | ---------------------------------- |
  | diagnose-checkout | prod-logs   | diagnose | logs  | prod           | 2026-11-22 | openspec/runbooks/diagnose/logs.md |
  | add-orders        | local-setup | setup    | local | local, sandbox | 2026-11-20 | openspec/runbooks/setup/local.md   |

### Requirement: Spec deltas are merged and the generated tests follow them

`@by:agent`

Archiving SHALL merge every delta spec of the change into the consolidated specs and SHALL leave no generated test older than the spec it comes from.

#### Scenario Outline: `<change>` with `<deltas>` delta spec(s) leaves `<merged>` merged and `<stale>` stale test(s)

- **GIVEN** a verified change `<change>` with `<deltas>` delta spec(s) <!-- verifiedChangeWithDeltas -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** `<merged>` consolidated spec(s) carry its requirements <!-- consolidatedSpecsCarry -->
- **AND** `<stale>` generated test(s) are older than their spec <!-- staleGeneratedTests -->

##### Examples:

  | change            | deltas | date       | merged | stale |
  | ----------------- | ------ | ---------- | ------ | ----- |
  | add-orders        | 2      | 2026-11-20 | 2      | 0     |
  | diagnose-checkout | 0      | 2026-11-22 | 0      | 0     |

### Requirement: Archiving with no change named archives every verified change, oldest first

`@by:agent`

When no change is named, archiving SHALL archive every active change whose evidence reports it verified, in the order they were created, and SHALL leave the others active.

#### Scenario Outline: archiving everything archives `<archived>` and leaves `<active>`

- **GIVEN** the verified active changes `<verified>` in order of creation <!-- verifiedChangesInOrder -->
- **AND** the active changes not verified `<unverified>` <!-- unverifiedChanges -->
- **WHEN** every change is archived on `<date>` <!-- archiveEveryChange -->
- **THEN** the changes archived, in order, are `<archived>` <!-- changesArchivedInOrder -->
- **AND** the changes still active are `<active>` <!-- changesStillActive -->

##### Examples:

  | verified               | unverified  | date       | archived               | active      |
  | ---------------------- | ----------- | ---------- | ---------------------- | ----------- |
  | add-orders, tune-money | add-refunds | 2026-12-01 | add-orders, tune-money | add-refunds |
  | none                   | add-refunds | 2026-12-01 | none                   | add-refunds |

### Requirement: With products, decisions consolidate under their product

`@by:agent` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

In a project with products, a decision SHALL be consolidated in the file of its area and topic under the folder of the product its change builds. In a change of several products, a decision tagged `@product:<name>` SHALL go under the folder of that product, one with no such tag SHALL go to the file of its area and topic that no product owns, because it binds them all, and one that modifies a standing decision SHALL stay in the file that holds it unless the tag names another product.

#### Scenario Outline: `<slug>` of the product `<product>` is consolidated in `<path>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a verified change `<change>` of the product `<product>` whose plan adds the decision `<slug>` in the area `<area>` and topic `<topic>` <!-- verifiedChangeOfProductAddsDecisionIn -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the decision `<slug>` is consolidated in `<path>` <!-- decisionConsolidatedIn -->

##### Examples:

  | products    | change         | product | slug           | area    | topic | date       | path                              |
  | ----------- | -------------- | ------- | -------------- | ------- | ----- | ---------- | --------------------------------- |
  | api, worker | add-orders-api | api     | money-in-cents | product | money | 2026-11-20 | openspec/adr/api/product/money.md |

#### Scenario Outline: in a change of `<named>`, `<slug>` tagged `<tag>` is consolidated in `<path>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a verified change `<change>` of the products `<named>` whose plan adds the decision `<slug>` tagged `<tag>` in the area `<area>` and topic `<topic>` <!-- verifiedChangeOfProductsAddsDecision -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the decision `<slug>` is consolidated in `<path>` <!-- decisionConsolidatedIn -->

##### Examples:

  | products         | change     | named    | slug           | tag          | area    | topic | date       | path                              |
  | ---------------- | ---------- | -------- | -------------- | ------------ | ------- | ----- | ---------- | --------------------------------- |
  | api, web, worker | add-orders | api, web | money-in-cents | @product:web | product | money | 2026-12-25 | openspec/adr/web/product/money.md |
  | api, web, worker | add-orders | api, web | money-in-cents | none         | product | money | 2026-12-25 | openspec/adr/product/money.md     |

### Requirement: Archiving a change of GitHub names the issues its pull request closes

`@by:agent` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

Archiving a change whose artifacts live in GitHub SHALL publish it as it was finished and SHALL print the line that closes its plan and its phases when the pull request merges. When it cannot be published, the change SHALL stay active with the reason.

#### Scenario Outline: archiving a change whose publication `<publication>` leaves it `<place>` and prints `<line>`

- **GIVEN** a verified change `<change>` in GitHub as the issue 46 with the sub-issues 47 and 48, whose publication `<publication>` <!-- verifiedChangeInGithub -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the change is `<place>` and the report holds `<line>` <!-- changePlaceAndLine -->

##### Examples:

  | change     | publication | date       | place    | line                                  |
  | ---------- | ----------- | ---------- | -------- | ------------------------------------- |
  | add-orders | works       | 2026-12-08 | archived | Closes #46, closes #47, closes #48    |
  | add-orders | fails       | 2026-12-08 | active   | add-orders could not be published     |

### Requirement: A change of GitHub is archived in GitHub

`@by:person` [`@origin:2026-12-08-archive-lives-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/339)

Archiving a change that lives in GitHub SHALL mark its issue as archived, with the name it was archived under, and SHALL leave in the repository only what stands: its merged specs, its decisions and its procedures. Its issues SHALL give back the plan, the delta specs and the records exactly before any file is removed, and a file an issue cannot hold SHALL be linked at the commit that holds it. When one of them is in no commit, or the issues do not give the files back, the change SHALL stay active with its files. A change that lives in the local folder SHALL be kept in the archive of the repository.

#### Scenario Outline: archiving a change that lives in `<place>` with `<state>` leaves it `<outcome>` and its files `<files>`

- **GIVEN** a verified change `<change>` that lives in `<place>` with `<state>` <!-- verifiedChangeWithState -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** it is `<outcome>` and its files are `<files>` <!-- changeAndFilesAre -->

##### Examples:

  | place            | change     | state                               | date       | outcome      | files                         |
  | ---------------- | ---------- | ----------------------------------- | ---------- | ------------ | ----------------------------- |
  | GitHub           | add-orders | every spike in a commit             | 2026-12-08 | archived     | only in GitHub                |
  | GitHub           | add-orders | a spike in no commit                | 2026-12-08 | still active | where they were               |
  | GitHub           | add-orders | issues that give back another text  | 2026-12-08 | still active | where they were               |
  | the local folder | add-orders | every spike in a commit             | 2026-12-08 | archived     | in the repository's archive   |

### Requirement: A block written inside a phase is consolidated like any other

`@by:person` [`@origin:2026-12-26-phases-hold-what-they-use`](https://github.com/aquine-kujaruk/openspec-schemas/issues/471)

Archiving SHALL consolidate a decision or a procedure written inside a phase of the plan as it does one written in a section of its own: the same operation of its tag, the same file and the same origin.

#### Scenario Outline: a `<kind>` written in `<place>` is consolidated in `<path>`

- **GIVEN** a verified change `<change>` whose plan writes a `<kind>` in `<place>` <!-- verifiedChangeBlockIn -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the `<kind>` stands in `<path>` <!-- blockStandsIn -->

##### Examples:

  | change     | kind      | place                | date       | path                               |
  | ---------- | --------- | -------------------- | ---------- | ---------------------------------- |
  | add-orders | decision  | a section of its own | 2026-11-20 | openspec/adr/product/money.md      |
  | add-orders | decision  | a phase              | 2026-11-20 | openspec/adr/product/money.md      |
  | add-orders | procedure | a section of its own | 2026-11-20 | openspec/runbooks/diagnose/logs.md |
  | add-orders | procedure | a phase              | 2026-11-20 | openspec/runbooks/diagnose/logs.md |

### Requirement: What is consolidated keeps who decided it

`@by:agent` [`@origin:2026-12-27-tests-by-context`](https://github.com/aquine-kujaruk/openspec-schemas/issues/497)

Archiving SHALL keep on each consolidated decision and procedure, and on each merged requirement, the `@by` its change gave it.

#### Scenario Outline: a `<kind>` tagged `<author>` consolidates tagged `<consolidated>`

- **GIVEN** a verified change `<change>` whose `<kind>` `<name>` is tagged `<author>` <!-- verifiedChangeWithKindTaggedBy -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the consolidated `<kind>` `<name>` is tagged `<consolidated>` <!-- consolidatedKindTagged -->

##### Examples:

  | kind        | name              | author     | consolidated | change     | date       |
  | ----------- | ----------------- | ---------- | ------------ | ---------- | ---------- |
  | decision    | money-in-cents    | @by:person | @by:person   | add-orders | 2026-11-20 |
  | procedure   | prod-logs         | @by:agent  | @by:agent    | add-orders | 2026-11-20 |
  | requirement | Orders are listed | @by:person | @by:person   | add-orders | 2026-11-20 |

### Requirement: What is consolidated shows no tag

From the plan [2026-12-27-phases-breathe](https://github.com/aquine-kujaruk/openspec-schemas/issues/529). <!-- @origin:2026-12-27-phases-breathe @by:person -->

Archiving SHALL write the tags of each consolidated decision, procedure and requirement it adds, rewrites or renames inside an HTML comment. When the change lives in GitHub, the link to the issue of its plan SHALL stay in sight. A block the change does not touch SHALL keep the line it has.

#### Scenario Outline: a `<kind>` the change `<operation>` in `<place>` shows `<shown>`

- **GIVEN** a verified change `<change>` that lives in `<place>` and `<operation>` a `<kind>` <!-- verifiedChangeOperatesOn -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the line of tags of that `<kind>` shows `<shown>` <!-- tagLineShows -->
- **AND** its source has the origin `<origin>` <!-- tagLineHolds -->

##### Examples:

  | kind        | operation | place            | change     | date       | shown                | origin                |
  | ----------- | --------- | ---------------- | ---------- | ---------- | -------------------- | --------------------- |
  | decision    | adds      | GitHub           | add-orders | 2026-12-28 | the link to its plan | 2026-12-28-add-orders |
  | procedure   | adds      | GitHub           | add-orders | 2026-12-28 | the link to its plan | 2026-12-28-add-orders |
  | requirement | adds      | GitHub           | add-orders | 2026-12-28 | the link to its plan | 2026-12-28-add-orders |
  | decision    | adds      | the local folder | add-orders | 2026-12-28 | nothing              | 2026-12-28-add-orders |
  | requirement | adds      | the local folder | add-orders | 2026-12-28 | nothing              | 2026-12-28-add-orders |

### Requirement: A change is archived only while every checkpoint holds

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

Archiving SHALL move a change to the archive only while verification, asked only to check, reports it verified: a commit attests that every checkpoint passed on what it reads as it is. It SHALL run no checkpoint and write no commit itself. A change with a checkpoint that no commit attests, or that read something that changed since, SHALL stay active, and the archive SHALL name the checkpoints that do not hold. Once the change is archived, the archive SHALL remove what the checkout kept of its checkpoints, and SHALL leave the commits in the history.

#### Scenario Outline: `<change>` whose checkpoints are `<checkpoints>` is `<place>`, and the checkout keeps `<records>` of their records

- **GIVEN** an active change `<change>` whose checkpoints are `<checkpoints>` <!-- activeChangeCheckpoints -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the change `<change>` is `<place>` <!-- changePlace -->
- **AND** the checkout keeps `<records>` of their records <!-- recordsKept -->

##### Examples:

  | change     | checkpoints                                   | date       | place        | records |
  | ---------- | --------------------------------------------- | ---------- | ------------ | ------- |
  | add-orders | all passed on the files as they are           | 2026-12-30 | archived     | none    |
  | add-orders | all passed, and a source file changed since   | 2026-12-30 | still active | all     |
  | add-orders | one failed                                    | 2026-12-30 | still active | all     |
  | add-orders | attested by no commit                         | 2026-12-30 | still active | none    |
