# flow/plan Specification

## Purpose

Planning a change: an intention becomes a change through a first proposal written from the agent's own decisions and then one update per answer, with each decision written to the artifact its scope picks. The artifacts are the handoff; nothing is planned outside them.

## Requirements

### Requirement: An intention that changes something becomes a change

When the person states an intention that would change the product's behaviour, its code, its decisions or its procedures, the plan phase SHALL open a change for it. An intention that changes nothing SHALL open none.

#### Scenario Outline: an intention of kind `<kind>` leaves `<activeAfter>` active change(s)

- **GIVEN** a project with `<activeBefore>` active change(s) <!-- activeChangesBefore -->
- **WHEN** the person states an intention of kind `<kind>` <!-- stateIntention -->
- **THEN** the project has `<activeAfter>` active change(s) <!-- activeChangesAfter -->

##### Examples:

  | activeBefore | kind                      | activeAfter |
  | ------------ | ------------------------- | ----------- |
  | 0            | new behaviour             | 1           |
  | 0            | incident to diagnose      | 1           |
  | 0            | question about the system | 0           |
  | 1            | new behaviour             | 2           |

### Requirement: The first proposal is written before the person is asked anything

The plan phase SHALL write the change's first proposal from its own decisions before asking the person a question. Each decision only the person can take SHALL be listed in the plan as an open question.

#### Scenario Outline: a first proposal with `<open>` decision(s) for the person asks `<asked>` question(s) before it is written

- **GIVEN** an intention with `<open>` decision(s) only the person can take <!-- intentionWithOpenDecisions -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the plan lists `<open>` open question(s) <!-- planListsOpenQuestions -->
- **AND** the person was asked `<asked>` question(s) before the proposal existed <!-- questionsAskedBeforeProposal -->

##### Examples:

  | open | asked |
  | ---- | ----- |
  | 2    | 0     |
  | 0    | 0     |

### Requirement: Each answer updates the artifacts at once

`@by:person` [`@origin:2026-12-08-phases-write-to-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/351)

When the person answers open questions, or takes a decision without being asked, the plan phase SHALL record each decision in the artifacts in that same update, tagged as taken by the person, and SHALL remove its question from the plan. It SHALL do so before it asks or shows anything else, whether the answer came in the conversation or on a design session's page. It SHALL NOT wait for a synthesis, for the rest of the answers or for the approval. For an intention with several parts, decided before any change opens, the artifact that receives each decision SHALL be the session's synthesis. In a project whose artifacts live in GitHub, the update SHALL be published in that same step.

#### Scenario Outline: answering `<answered>` of `<openBefore>` leaves `<open>` open

- **GIVEN** a change whose plan lists `<openBefore>` open question(s) <!-- planWithOpenQuestions -->
- **WHEN** the person answers `<answered>` of them <!-- answerQuestions -->
- **THEN** the plan lists `<open>` open question(s) <!-- planListsOpenQuestions -->
- **AND** `<recorded>` answered decision(s) are recorded in the artifacts <!-- answeredDecisionsRecorded -->
- **AND** `<recorded>` recorded decision(s) are tagged as taken by the person <!-- recordedDecisionsByPerson -->

##### Examples:

  | openBefore | answered | open | recorded |
  | ---------- | -------- | ---- | -------- |
  | 2          | 1        | 1    | 1        |
  | 2          | 2        | 0    | 2        |

#### Scenario Outline: a decision taken in `<channel>` with artifacts in `<place>` is in `<readable>` before the next question

- **GIVEN** a change being planned whose artifacts live in `<place>` <!-- changePlannedIn -->
- **WHEN** the person takes a decision in `<channel>` with other questions still open <!-- personDecidesIn -->
- **THEN** the decision is in `<readable>` before the next question is asked <!-- decisionReadableIn -->

##### Examples:

  | place            | channel                    | readable                       |
  | ---------------- | -------------------------- | ------------------------------ |
  | the local folder | the conversation           | the plan's file                |
  | the local folder | a design session's page    | the plan's file                |
  | GitHub           | the conversation           | the plan's file and its issue  |
  | GitHub           | a design session's page    | the plan's file and its issue  |

### Requirement: A decision is written to the artifact its scope picks

`@by:person` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

The plan phase SHALL write a decision to the delta specs when a user of the product notices it, to the plan's architecture decisions when a future change must respect it, to the plan's procedures when it says how the system is run or diagnosed, to the plan when it changes the scope, the result or the delivery of this change, and to the phase that uses it, beside its task, when it matters only to building one part. A decision that would hold in any project SHALL be left out of the change and reported as a proposal for the schema's own repository.

#### Scenario Outline: a `<scope>` decision is written to `<destination>`

- **GIVEN** a change being planned <!-- changeBeingPlanned -->
- **WHEN** the plan phase records a decision of scope `<scope>` <!-- recordDecisionOfScope -->
- **THEN** the decision is written to `<destination>` <!-- decisionWrittenTo -->

##### Examples:

  | scope                | destination                       |
  | -------------------- | --------------------------------- |
  | user-visible         | the delta specs                   |
  | binds future changes | the plan's architecture decisions |
  | operational          | the plan's procedures             |
  | this change's scope  | the plan                          |
  | one part's building  | the phase that uses it            |
  | any project          | outside the change                |

### Requirement: What a change does to a standing decision or procedure is tagged while planning

While planning, the plan phase SHALL read the consolidated decisions and procedures and SHALL tag each durable block of the plan with what the change does to them: adding a new one, modifying, replacing, renaming or removing an existing one. The tag of an operation on an existing block SHALL name that block.

#### Scenario Outline: an intention that `<effect>` the `<kind>` `<slug>` yields a block tagged `<tag>`

- **GIVEN** the consolidated `<kind>` `<slug>` <!-- consolidatedBlock -->
- **AND** an intention that `<effect>` it <!-- intentionWithEffectOn -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the plan carries a `<kind>` block tagged `<tag>` <!-- planBlockTagged -->

##### Examples:

  | kind      | slug           | effect         | tag                      |
  | --------- | -------------- | -------------- | ------------------------ |
  | decision  | money-in-cents | refines        | @modifies:money-in-cents |
  | decision  | money-in-cents | contradicts    | @replaces:money-in-cents |
  | decision  | no-router      | makes obsolete | @removes:no-router       |
  | procedure | prod-logs      | renames        | @renames:prod-logs       |

### Requirement: The schema's question policy decides what reaches the person

`@by:person` [`@origin:2026-12-01-legacy-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/287)

The plan phase SHALL list a decision as an open question when the schema's question policy reserves it for the person, and SHALL decide it alone otherwise, recording the alternative it discarded. Under the policy `ask-on-commitment`, the person is asked about behaviour the consolidated specs do not settle, about every decision that binds future changes, and about replacing or removing a standing decision. When a change moves a product to a schema, or to a schema version, that breaks much of its code, the person is also asked how to migrate it, adapting it in place or rebuilding it beside a legacy product, and, when it ends, whether the legacy product is deleted or kept.

#### Scenario Outline: under `<policy>` a `<decisionClass>` decision is listed as `<listedAs>`

- **GIVEN** a schema whose question policy is `<policy>` <!-- schemaQuestionPolicy -->
- **AND** an intention needing a decision of class `<decisionClass>` <!-- intentionNeedingDecision -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the plan lists that decision as `<listedAs>` <!-- planListsDecisionAs -->

##### Examples:

  | policy            | decisionClass                                          | listedAs      |
  | ----------------- | ------------------------------------------------------ | ------------- |
  | ask-on-commitment | change-local                                           | decided       |
  | ask-on-commitment | behaviour the consolidated specs settle                | decided       |
  | ask-on-commitment | behaviour the consolidated specs leave open            | open question |
  | ask-on-commitment | binds future changes                                   | open question |
  | ask-on-commitment | replaces a standing decision                           | open question |
  | ask-on-commitment | migrates a product a new schema breaks much of         | open question |
  | ask-on-commitment | deletes or keeps a legacy product                      | open question |

### Requirement: A change always has a plan and has specs only when behaviour changes

Every change the plan phase opens SHALL have a plan. It SHALL have delta specs only when the intention changes behaviour a user notices; otherwise the change SHALL be marked as changing no behaviour.

#### Scenario Outline: an intention of kind `<kind>` yields `<plans>` plan and `<deltaSpecs>` delta spec(s)

- **GIVEN** an intention of kind `<kind>` covering `<useCases>` use case(s) <!-- intentionCoveringUseCases -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the change has `<plans>` plan and `<deltaSpecs>` delta spec(s) <!-- changeHasArtifacts -->
- **AND** the change is marked as changing no behaviour: `<markedNoBehaviour>` <!-- changeMarkedNoBehaviour -->

##### Examples:

  | kind                 | useCases | plans | deltaSpecs | markedNoBehaviour |
  | -------------------- | -------- | ----- | ---------- | ----------------- |
  | new behaviour        | 1        | 1     | 1          | no                |
  | new behaviour        | 2        | 1     | 2          | no                |
  | incident to diagnose | 0        | 1     | 0          | yes               |

### Requirement: A change is opened with the schema its intention calls for

`@by:person` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

The plan phase SHALL open each change with one of the schemas the project has: the one whose stated use covers the intention. In a project with products, an intention that crosses several active products SHALL open ONE change that names every product it builds: one plan, one approval, one branch and one pull request, made with the schema of the first product it names, where each part follows the schema, the workstreams and the checks of its own product. Linked changes SHALL be kept for what is really several things, each worth delivering on its own. In a project without products, an intention that needs more than one schema SHALL open one change per schema, each linking the others. When no schema of the project covers the intention, the plan phase SHALL open no change and SHALL tell the person which schemas the project has.

#### Scenario Outline: an intention to `<intention>` opens changes with the schemas `<opened>`

- **GIVEN** a project with the schemas `<schemas>` <!-- projectSchemas -->
- **WHEN** the person states an intention to `<intention>` <!-- stateIntentionTo -->
- **THEN** the changes opened use the schemas `<opened>` <!-- openedChangesUse -->

##### Examples:

  | schemas                               | intention                                             | opened                     |
  | ------------------------------------- | ----------------------------------------------------- | -------------------------- |
  | spec-plan, clean-cli              | add a behaviour to the service                        | clean-cli              |
  | spec-plan, clean-cli              | record how to diagnose an outage                      | spec-plan                  |
  | spec-plan, clean-cli, clean-react | add a behaviour to the service and to the application | clean-cli, clean-react |
  | legacy-to-specs                       | add a behaviour to the service                        | none                       |

#### Scenario Outline: an intention to `<intention>` opens linked changes for the products `<opened>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **WHEN** the person states an intention to `<intention>` <!-- stateIntentionTo -->
- **THEN** the changes opened are for the products `<opened>` and link each other <!-- openedChangesForProducts -->

##### Examples:

  | products                                 | intention                                             | opened   |
  | ---------------------------------------- | ----------------------------------------------------- | -------- |
  | api with clean-cli, web with clean-react | fix a label of the web and rotate the logs of the api | web, api |

#### Scenario Outline: an intention to `<intention>` opens one change for the products `<opened>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **WHEN** the person states an intention to `<intention>` <!-- stateIntentionTo -->
- **THEN** one change is opened, for the products `<opened>` <!-- openedOneChangeForProducts -->

##### Examples:

  | products                                                            | intention                                        | opened                 |
  | ------------------------------------------------------------------- | ------------------------------------------------ | ---------------------- |
  | api with clean-cli, worker with clean-cli                           | add a behaviour to the api                       | api                    |
  | api with clean-cli, worker with clean-cli, contracts with spec-plan | add a field the api returns and the worker reads | api, contracts, worker |

### Requirement: Every access the change will need is probed while planning

[`@origin:2026-11-16-probe-resources-while-planning`](https://github.com/aquine-kujaruk/openspec-schemas/issues/112)

Before the plan is ready, the plan phase SHALL probe each access the change will use with a minimal authenticated read and SHALL write it as an access procedure, reusing a standing one when the runbooks hold it. What the probe lacks SHALL be listed as an open question: a missing key, a refused authentication, a command the agent's permissions refuse, or a call in production the person has not approved. When the person declines to configure it, the plan phase SHALL keep the access procedure, mark it declined and remove the question, so the change can be ready. An access that a linked change builds SHALL NOT be probed.

#### Scenario Outline: probing `<resource>`, which `<outcome>`, leaves its procedure `<procedure>` and `<open>` open question(s)

- **GIVEN** an intention whose change will reach `<resource>` <!-- intentionReaching -->
- **AND** probing it `<outcome>` <!-- probeOutcome -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the plan holds the access procedure for `<resource>` as `<procedure>` <!-- planHoldsAccessProcedure -->
- **AND** the plan lists `<open>` open question(s) <!-- planListsOpenQuestions -->

##### Examples:

  | resource                         | outcome                                | procedure        | open |
  | -------------------------------- | -------------------------------------- | ---------------- | ---- |
  | the invoices API in sandbox      | answers                                | probed           | 0    |
  | the invoices API in sandbox      | finds no key in the environment        | unprobed         | 1    |
  | the invoices API in sandbox      | is refused by the agent's permissions  | unprobed         | 1    |
  | the production logs              | needs a call in production             | unprobed         | 1    |
  | an API a linked change builds    | is skipped                             | absent           | 0    |
  | an API a standing runbook covers | answers                                | kept as it stood | 0    |
  | the invoices API in sandbox      | lacks a key the person declines to set | declined         | 0    |
  | the production logs              | needs a call the person declines       | declined         | 0    |

### Requirement: The agent's permissions are probed unless it plans unrestricted

[`@origin:2026-11-16-probe-resources-while-planning`](https://github.com/aquine-kujaruk/openspec-schemas/issues/112)

The plan phase SHALL run its probes under the agent's real permissions. When the agent plans in an auto or bypass permission mode, the plan phase SHALL NOT check permissions, unless the person asks it to.

#### Scenario Outline: planning in `<mode>` mode with the person asking `<asked>` checks permissions `<checked>`

- **GIVEN** an agent planning in the permission mode `<mode>` <!-- agentPermissionMode -->
- **AND** the person asked for a permission check `<asked>` <!-- personAskedPermissionCheck -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the agent's permissions are checked `<checked>` <!-- permissionsChecked -->

##### Examples:

  | mode    | asked | checked |
  | ------- | ----- | ------- |
  | default | no    | yes     |
  | auto    | no    | no      |
  | bypass  | no    | no      |
  | bypass  | yes   | yes     |

### Requirement: What the probes observed is handed to the implementation

`@by:person` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

The plan phase SHALL write each fact its probes observed in the text of the phase that uses it, with the command or the source it came from, what it really answered and the date, and SHALL never write a secret with it. That answer SHALL be what the implementation builds and tests against, on whatever machine it runs, so that it does not explore again. A fact that changes what the change is about SHALL go in the plan.

#### Scenario Outline: `<facts>` observed fact(s) leave `<facts>` finding(s) with source and date

- **GIVEN** probes that observed `<facts>` fact(s) <!-- probesObservedFacts -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the phases tell `<facts>` fact(s), each beside the task that uses it with its source and date <!-- phasesTellFacts -->

##### Examples:

  | facts |
  | ----- |
  | 2     |
  | 0     |

### Requirement: A web change's screens are spiked while planning

`@by:person` [`@origin:2026-12-26-plan-form-is-checked`](https://github.com/aquine-kujaruk/openspec-schemas/issues/478)

When the change's schema declares a spike workstream and the change touches what a user sees, the plan phase SHALL spike its screens as throwaway HTML files under the change's `spikes/` folder: each one self-contained, opened without a build, a server or the product, painting the literal data the screens show in the product's own words, and walking through each journey. The plan phase SHALL write each screen inside the phase that builds it, with a picture of its spike embedded, naming its spike and the page the implementation will build, with every journey through it written in plain words and, after the journeys, what the page shows when each operation it calls fails; its spike SHALL paint those failure states. The plan phase SHALL NOT write the product's code: a product with no source yet is spiked like any other. A screen is a visual decision: when a convention or a standing screen settles it, the agent SHALL approve it from a spike with one variant and say so in the screen's text; when it is the person's, its spike SHALL offer several structurally different variants and it SHALL be an open question; the person picks one or asks for changes, which the plan phase applies before asking again, and once approved the spike keeps only the variant the person approved. The person MAY decline to see it; the screen is then tagged `@approved:declined`. The data a spike paints SHALL be the data the in-memory adapters of the end-to-end environment are seeded with.

#### Scenario Outline: a screen `<settledBy>` is approved by `<approver>` and leaves `<open>` open question(s)

- **GIVEN** an intention whose web change adds the screen `<screen>` <!-- intentionAddingScreen -->
- **AND** the screen is settled by `<settledBy>` <!-- screenSettledBy -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the screen is spiked and approved by `<approver>` <!-- screenApprovedBy -->
- **AND** the plan lists `<open>` open question(s) <!-- planListsOpenQuestions -->

##### Examples:

  | screen      | settledBy                         | approver   | open |
  | ----------- | --------------------------------- | ---------- | ---- |
  | orders-list | a standing screen of the product  | the agent  | 0    |
  | orders-list | the person's judgment             | nobody yet | 1    |

#### Scenario Outline: a screen settled by `<settledBy>` is spiked with `<variants>` variant(s), and `<kept>` kept once approved

- **GIVEN** an intention whose web change adds the screen `<screen>` <!-- intentionAddingScreen -->
- **AND** the screen is settled by `<settledBy>` <!-- screenSettledBy -->
- **WHEN** the screen is approved <!-- screenIsApproved -->
- **THEN** its spike offered `<variants>` variant(s) <!-- spikeOfferedVariants -->
- **AND** its spike keeps `<kept>` <!-- spikeKeeps -->

##### Examples:

  | screen      | settledBy                         | variants | kept                       |
  | ----------- | --------------------------------- | -------- | -------------------------- |
  | orders-list | a standing screen of the product  | 1        | that variant               |
  | orders-list | the person's judgment             | 3        | the variant the person chose |

#### Scenario Outline: spiking `<screen>` in a product that `<product>` writes `<spike>` and no product file

- **GIVEN** an intention whose web change adds the screen `<screen>` <!-- intentionAddingScreen -->
- **AND** a product that `<product>` <!-- productThat -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the change holds the spike `<spike>` <!-- changeHoldsSpike -->
- **AND** no file of the product was written <!-- noProductFileWritten -->
- **AND** the screen lists `<journeys>` journey(s) in plain words <!-- screenListsJourneys -->

##### Examples:

  | screen        | product                          | spike                    | journeys |
  | ------------- | -------------------------------- | ------------------------ | -------- |
  | orders-list   | already serves other screens     | spikes/orders.html       | 2        |
  | invoices-list | has no source yet                | spikes/invoices.html     | 1        |

#### Scenario Outline: a screen whose page calls `<operations>` operation(s) lists `<states>` failure state(s)

- **GIVEN** an intention whose web change adds a screen whose page calls `<operations>` operation(s) <!-- screenPageCallsOperations -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the screen lists `<states>` failure state(s) after its journeys <!-- screenListsFailureStates -->
- **AND** its spike paints each of them <!-- spikePaintsFailureStates -->

##### Examples:

  | operations | states |
  | ---------- | ------ |
  | 1          | 1      |
  | 3          | 3      |

### Requirement: A runbook setup flags as suspect is investigated while planning

`@by:agent` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

For each procedure setup reports as `suspect`, the plan phase SHALL find out when what the runbook runs left the project and what replaced it, and SHALL write it in the plan. When the intention being planned left the runbook stale or touches its topic, the plan SHALL carry the procedure tagged with what the change does to it. When the intention is unrelated and the investigation is conclusive, the plan phase SHALL open a change of its own holding only that procedure, so tagged, with no delta spec and no phase, and SHALL tell the person it is ready. Otherwise it SHALL open no change for it and SHALL tell the person what it found. The plan phase SHALL NOT write the consolidated runbook itself.

#### Scenario Outline: the suspect `<slug>`, found `<finding>`, ends with `<outcome>`

- **GIVEN** the consolidated procedure `<slug>` that setup reports as suspect <!-- suspectProcedure -->
- **AND** the investigation finds that `<finding>` <!-- investigationFinds -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** it ends with `<outcome>` <!-- suspectOutcome -->

##### Examples:

  | slug       | finding                                                   | outcome                                                            |
  | ---------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
  | local-run  | the intention moves the dev server to Vite                | the plan carries the procedure tagged @modifies:local-run          |
  | hot-reload | what it served left with webpack, unrelated to the intent | a change of its own carries the procedure tagged @removes:hot-reload |
  | seed-local | its script was renamed to scripts/load.mjs                | a change of its own carries the procedure tagged @modifies:seed-local |
  | e2e-run    | the script lives in a package setup does not read         | no change touches it and the person is told                        |

### Requirement: The person's approval is the plan's last question and shows the artifacts themselves

`@by:person` [`@origin:2026-12-26-approval-links-the-pieces`](https://github.com/aquine-kujaruk/openspec-schemas/issues/453)

From the first proposal on, the last open question of a plan SHALL ask the person to approve it, and SHALL link the change's plan, each of its delta specs and each of its spikes, so that the person reads the artifacts and not a summary of them. Where the plan is read in copies, it SHALL link the plan's copy first, then the copy of each phase and of each delta spec, and each spike, one link each. An approval SHALL be recorded in the plan with its date. When an answer given with the approval picks another option than the plan proposed, the plan phase SHALL update the artifacts, SHALL NOT record the approval, and SHALL ask it again.

#### Scenario Outline: approving with `<otherAnswers>` leaves the plan `<approval>` and `<open>` open question(s)

- **GIVEN** a change whose plan lists `<openBefore>` open question(s), the last one its approval <!-- planWithApprovalLast -->
- **WHEN** the person approves it, answering the others `<otherAnswers>` <!-- approveAnswering -->
- **THEN** the plan is `<approval>` <!-- planApprovalIs -->
- **AND** the plan lists `<open>` open question(s) <!-- planListsOpenQuestions -->

##### Examples:

  | openBefore | otherAnswers               | approval     | open |
  | ---------- | -------------------------- | ------------ | ---- |
  | 1          | none                       | approved     | 0    |
  | 3          | as the plan proposed       | approved     | 0    |
  | 3          | one against the proposal   | not approved | 1    |

#### Scenario Outline: the approval of a change with `<specs>` delta spec(s) and `<spikes>` spike(s) links `<links>` artifact(s)

- **GIVEN** a change with `<specs>` delta spec(s) and `<spikes>` spike(s) <!-- changeWithSpecsAndSpikes -->
- **WHEN** the plan phase asks for the approval <!-- askApproval -->
- **THEN** the question links `<links>` artifact(s) of the change <!-- approvalLinksArtifacts -->

##### Examples:

  | specs | spikes | links |
  | ----- | ------ | ----- |
  | 0     | 0      | 1     |
  | 2     | 0      | 3     |
  | 1     | 2      | 4     |

#### Scenario Outline: read in `<language>`, the approval of a plan with `<phases>` phase(s), `<specs>` delta spec(s) and `<spikes>` spike(s) links `<pieces>` piece(s), `<first>` first

- **GIVEN** a person who reads in `<language>` <!-- personReadsIn -->
- **AND** a change whose plan has `<phases>` phase(s), with `<specs>` delta spec(s) and `<spikes>` spike(s) <!-- changeWithPhasesSpecsAndSpikes -->
- **WHEN** the plan phase asks for the approval <!-- askApproval -->
- **THEN** the question links `<pieces>` piece(s), `<first>` first <!-- approvalLinksPieces -->

##### Examples:

  | language | phases | specs | spikes | pieces | first           |
  | -------- | ------ | ----- | ------ | ------ | --------------- |
  | Spanish  | 0      | 0     | 0      | 1      | the plan's copy |
  | Spanish  | 2      | 2     | 0      | 5      | the plan's copy |
  | Spanish  | 3      | 1     | 2      | 7      | the plan's copy |
  | English  | 2      | 2     | 0      | 3      | the plan        |

### Requirement: An approved plan goes on to the implementation in the same turn

`@by:person` [`@origin:2026-11-17-approve-then-implement`](https://github.com/aquine-kujaruk/openspec-schemas/issues/119)

Once the plan is approved and the change is ready, the plan phase SHALL hand the change to the implementation the project configures in that same turn, without asking the person again.

#### Scenario Outline: a plan `<approval>` and `<readiness>` is `<outcome>`

- **GIVEN** a change whose plan is `<approval>` <!-- planApprovalIs -->
- **AND** validation reports it `<readiness>` <!-- changeValidationReports -->
- **WHEN** the plan phase ends its turn <!-- endPlanTurn -->
- **THEN** the change is `<outcome>` <!-- changeOutcome -->
- **AND** the person was asked `<asked>` more time(s) <!-- personAskedMoreTimes -->

##### Examples:

  | approval     | readiness | outcome                       | asked |
  | ------------ | --------- | ----------------------------- | ----- |
  | approved     | ready     | handed to the implementation  | 0     |
  | not approved | not ready | waiting for the person        | 0     |

### Requirement: A backend change draws its sagas in Mermaid while planning

`@by:person`

When a change adds or changes a saga of a backend product, the plan SHALL draw it in Mermaid, whole or the part the change touches: a `flowchart` for a saga, with its happy path, its error edges dashed and its compensations in a table beside it, and a `stateDiagram-v2` for a state machine. The first saga of a product SHALL be an open question that names the engine the plan proposes to run it. A frontend state machine is not a saga.

#### Scenario Outline: a change that `<touches>` draws `<diagram>` and asks `<open>` question(s) about the engine

- **GIVEN** a backend product with `<sagas>` saga(s) <!-- productWithSagas -->
- **WHEN** the plan phase writes a change that `<touches>` <!-- planWritesChangeTouching -->
- **THEN** the plan draws `<diagram>` <!-- planDraws -->
- **AND** the plan lists `<open>` open question(s) about the saga engine <!-- planAsksSagaEngine -->

##### Examples:

  | sagas | touches                       | diagram                            | open |
  | ----- | ----------------------------- | ---------------------------------- | ---- |
  | 0     | adds a saga                   | a Mermaid flowchart                | 1    |
  | 1     | changes a saga's compensation | a Mermaid flowchart of that part   | 0    |
  | 1     | changes no saga               | nothing                            | 0    |

### Requirement: Planning stands on what is consolidated, and the archive is history

`@by:person` [`@origin:2026-12-08-phases-use-archive-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/349)

While planning or exploring, the agent SHALL take as reference only what stands: the consolidated specs, decisions and procedures. An archived change SHALL be read only for context, to learn how something came to stand, in the place its project keeps it: the archive of the repository or the closed plans of GitHub. It SHALL NOT be cited as the rule a change follows. When two archived changes disagree on something that was never consolidated, the newer one SHALL win, because it was written knowing the older. When what they discuss is consolidated, the consolidated artifact SHALL govern, and a change that disagrees with it SHALL modify it. No agent SHALL edit an archived change.

#### Scenario Outline: planning with `<situation>` takes `<reference>` as the rule

- **GIVEN** an intention whose topic has `<situation>` <!-- planningSituation -->
- **WHEN** the change is planned <!-- changePlanned -->
- **THEN** the plan takes `<reference>` as the rule it follows <!-- planTakesReference -->

##### Examples:

  | situation                                                           | reference                                   |
  | ------------------------------------------------------------------- | ------------------------------------------- |
  | a consolidated decision and an older archived change that disagrees | the consolidated decision                   |
  | two archived changes that disagree, neither consolidated            | the newer archived change, cited as context |
  | a consolidated decision the intention contradicts                   | a block that modifies the consolidated one  |

#### Scenario Outline: in a project whose artifacts live in `<place>`, how a module came to stand is read in `<history>`

- **GIVEN** a project whose artifacts live in `<place>` <!-- artifactsLiveIn -->
- **WHEN** the agent needs to know how a module came to stand <!-- agentNeedsHistory -->
- **THEN** it reads `<history>` <!-- agentReads -->

##### Examples:

  | place            | history                                         |
  | ---------------- | ----------------------------------------------- |
  | the local folder | the archive of the repository                   |
  | GitHub           | the archived plans marked with that module      |

### Requirement: A plan lists one task per step a verifier checks

`@by:person` [`@origin:2026-11-29-plan-tasks-small-and-checkable`](https://github.com/aquine-kujaruk/openspec-schemas/issues/223)

The plan instruction SHALL tell the agent to write one task per file, object or command a phase changes, each naming in backticks what it changes and saying what is true once it is done, and to close each phase with a task naming the command that verifies it. A task that would change several objects SHALL be split into one task per object. The instruction SHALL show one task that is too broad beside the tasks that replace it.

#### Scenario: the plan instruction teaches small tasks

- **GIVEN** each schema the package builds <!-- eachBuiltSchema -->
- **WHEN** the plan's instruction is read <!-- readPlanInstruction -->
- **THEN** it says to write one task per file, object or command, naming it in backticks <!-- instructionSaysOneTaskPerStep -->
- **AND** it shows a broad task split into checkable tasks <!-- instructionShowsSplitExample -->

### Requirement: A decision better seen than read is decided on its spike

`@by:person` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

When a decision of any schema's change is better seen or heard than read (a screen, a layout, a diagram, a sound, a motion), the plan phase SHALL make its spike while the question is open: a file under the change's `spikes/` folder a self-contained HTML page by default, or an image, an audio or a video when a page cannot show the decision. It SHALL show the spike to the person where they decide, on the design session's page when the plan is decided there and linked beside the question otherwise, SHALL take the person's notes on it as their answer, apply them and show it again, and SHALL record the decision where the text tells it, tagged `@spike:spikes/<file>`, once the person approves it. A spike SHALL NOT be written after the decision it shows was taken. A web change's screens stay under `## Screens`, each one a decision whose spike is an HTML page.

#### Scenario Outline: deciding `<decision>` shows `<spike>` and records it `<recorded>`

- **GIVEN** an intention whose plan must decide `<decision>` <!-- intentionDeciding -->
- **WHEN** the plan phase asks the person <!-- planAsksPerson -->
- **THEN** the open question shows `<spike>` <!-- questionShowsSpike -->
- **AND** once approved the decision is recorded `<recorded>` <!-- decisionRecorded -->

##### Examples:

  | decision                                 | spike              | recorded                                   |
  | ---------------------------------------- | ------------------ | ------------------------------------------ |
  | the sound the product plays on success   | spikes/success.mp3 | with @spike:spikes/success.mp3 @by:person  |
  | the layout of the order status diagram   | spikes/status.html | with @spike:spikes/status.html @by:person  |
  | how many times an import is retried      | no spike           | as text @by:person                         |

### Requirement: A change that creates or renames modules discovers the domain with the person first

`@by:person` [`@origin:2026-12-26-module-is-a-bounded-context`](https://github.com/aquine-kujaruk/openspec-schemas/issues/466)

When a change of a product that is not web creates the product's modules, adds a module or renames one, the plan phase SHALL first run a light domain discovery with the person, before it writes any module into the plan: the events of the process the product serves, the commands that cause them, the concepts that change together, and the bounded contexts they group into, each asked as a question. Each module the plan then names SHALL be one of those contexts, a part of the domain with its own words, recorded in the plan tagged `@by:person`. The plan SHALL NOT name a module after a layer, after who acts in it, after a page or a screen of a client, or after how a part runs, nor carry a module the agent chose alone. A page of a client SHALL NOT be, by that alone, a module of a server. A change that only works inside modules that already stand runs no discovery.

#### Scenario Outline: a change that `<intention>` runs `<discovery>` and records its modules `<recorded>`

- **GIVEN** an intention that `<intention>` <!-- intentionShapingModules -->
- **WHEN** the plan phase writes the plan <!-- planWritten -->
- **THEN** the person is asked `<discovery>` before any module is written <!-- discoveryAsked -->
- **AND** the plan records its modules `<recorded>` <!-- modulesRecorded -->

##### Examples:

  | intention                                         | discovery                                            | recorded                     |
  | ------------------------------------------------- | ---------------------------------------------------- | ---------------------------- |
  | starts a product with no module yet               | the events, the commands, the concepts and the contexts | each one tagged @by:person |
  | splits the module framework into its contexts     | the events, the commands, the concepts and the contexts | each one tagged @by:person |
  | adds a use case to the standing module desk       | nothing                                              | not at all                   |

#### Scenario Outline: a module proposed for `<reason>` is `<outcome>`

- **GIVEN** an intention that starts a server with no module yet <!-- intentionStartingServer -->
- **WHEN** a module is proposed for `<reason>` <!-- moduleProposedFor -->
- **THEN** the plan's instruction and the plan skill have it `<outcome>` <!-- guidanceHasModule -->

##### Examples:

  | reason                                              | outcome                                      |
  | --------------------------------------------------- | -------------------------------------------- |
  | a context the discovery found with the person       | recorded as a module                         |
  | who acts in it: a person, a role, an agent, a model | refused: an actor sits behind a port         |
  | a page of the client that shows it                  | refused: a page alone is no module           |
  | how a part runs: slowly, or with a model            | refused: how a part runs is no context       |
  | a layer                                             | refused: every module holds the layers       |

#### Scenario Outline: in a change of `<products>`, the server is cut by `<server>` and the client by `<client>`

- **GIVEN** an intention whose change names `<products>` and creates their modules <!-- intentionCreatingModulesOf -->
- **WHEN** the plan phase writes the plan <!-- planWritten -->
- **THEN** each server is cut by `<server>` <!-- serverCutBy -->
- **AND** each web client is cut by `<client>` <!-- clientCutBy -->

##### Examples:

  | products                                   | server                        | client                |
  | ------------------------------------------ | ----------------------------- | --------------------- |
  | a server alone                             | its bounded contexts          | nothing               |
  | a server and a web client                  | its bounded contexts          | its families of views |
  | several servers                            | the bounded contexts of each  | nothing               |
  | a server and an app the package has no schema for | its bounded contexts   | nothing               |
  | a web client alone                         | nothing                       | its families of views |

### Requirement: Each session works its change in a worktree of its own

`@by:person` [`@origin:2026-12-11-worktree-outside-the-projects`](https://github.com/aquine-kujaruk/openspec-schemas/issues/353)

The flow instruction the package installs SHALL tell the agent to plan and build each change in a git worktree of its own, on the change's own branch, and to work only there. It SHALL tell the agent never to switch the branch of a checkout another session may be using, and to create a worktree instead when the checkout it started in is not on its change's branch, at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it. It SHALL tell the agent to run `pnpm install` and `pnpm exec factory equipment inspect --fix` in a new worktree, which restore what git does not carry. It SHALL tell the agent to remove the worktree and its branch once the change is archived and its pull request merged into `main`, and to update the original checkout.

#### Scenario: the flow instruction keeps each session in its own worktree

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** the instruction is read <!-- readFlowInstruction -->
- **THEN** it says to plan and build each change in a worktree of its own, on its own branch <!-- instructionSaysOwnWorktree -->
- **AND** it says never to switch the branch of a checkout another session may be using <!-- instructionForbidsSwitchingSharedCheckout -->
- **AND** it says to create the worktree at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it <!-- instructionSaysWorktreeOutsideProjects -->
- **AND** it says to run `pnpm install` and `pnpm exec factory equipment inspect --fix` in a new worktree <!-- instructionSaysPrepareWorktree -->
- **AND** it says to remove the worktree and its branch once the change is merged into `main` <!-- instructionSaysRemoveMergedWorktree -->

### Requirement: The plan instruction says how verify proves a task

`@by:agent` [`@origin:2026-12-05-tasks-say-what-they-leave-unchanged`](https://github.com/aquine-kujaruk/openspec-schemas/issues/322)

The plan instruction SHALL tell the agent that a task names in backticks what it changes and MAY name what it reads, that verify proves a ticked task when one path it names changed, or when every path it names is deleted by the task, ignored by git or outside the repository, and that a task which may change nothing ends with `@unchanged` and names the command that checks it.

#### Scenario: the plan instruction says how verify proves a task

- **GIVEN** each schema the package builds <!-- eachBuiltSchema -->
- **WHEN** the plan's instruction is read <!-- readPlanInstruction -->
- **THEN** it says a task may name what it reads and verify needs one named path to change <!-- instructionSaysOneNamedPathChanges -->
- **AND** it says a task that may change nothing ends with `@unchanged` and names its command <!-- instructionSaysUnchangedNamesCommand -->

### Requirement: The delta spec instruction says what a removed requirement holds

`@by:person` [`@origin:2026-12-05-validate-removed-requirements`](https://github.com/aquine-kujaruk/openspec-schemas/issues/324)

The instruction and the template of the delta specs SHALL tell the agent that a requirement under `## REMOVED Requirements` holds only its `### Requirement:` heading, with its tags on a line above it, and that the reason it is removed goes in the plan. The instruction SHALL ask for the line that says who decided a requirement only on the requirements a delta spec adds or modifies.

#### Scenario: the delta spec instruction says what a removed requirement holds

- **GIVEN** each schema the package builds <!-- eachBuiltSchema -->
- **WHEN** the delta spec's instruction and template are read <!-- readSpecsInstructionAndTemplate -->
- **THEN** they say a removed requirement holds only its `### Requirement:` heading, with its tags above it <!-- instructionSaysRemovedHoldsOnlyItsName -->
- **AND** they say the reason a requirement is removed goes in the plan <!-- instructionSaysRemovalReasonGoesInPlan -->
- **AND** the instruction says only an added or modified requirement starts with who decided it <!-- instructionScopesWhoDecided -->

### Requirement: A web change that creates or renames modules asks the person the page map first

`@by:person` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

When a change of a web product creates the product's modules, adds a module or renames one, the plan phase SHALL first ask the person for the page map, before it writes any module into the plan: the pages the product has, what each one shows and lets the person do, and which pages show the same data, each asked as a question. Each module the plan then names SHALL be one family of views over the same data, named after what those views show, and recorded in the plan tagged `@by:person`. The shell with its navigation, the router and the notices SHALL live in `shared`, never in a module. The plan SHALL NOT cut one module for the whole app, nor name a module after a layer. A change that only works inside modules that already stand runs no discovery.

#### Scenario Outline: a web change that `<intention>` asks `<discovery>` and records its modules `<recorded>`

- **GIVEN** an intention that `<intention>` <!-- intentionShapingModules -->
- **WHEN** the plan phase writes the plan <!-- planWritten -->
- **THEN** the person is asked `<discovery>` before any module is written <!-- discoveryAsked -->
- **AND** the plan records its modules `<recorded>` <!-- modulesRecorded -->

##### Examples:

  | intention                                         | discovery                                                         | recorded                                                 |
  | ------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------- |
  | starts a web product with no module yet           | the pages, what each shows and does, and which show the same data | one per family of views, each one tagged @by:person      |
  | splits the one module of a web app by its pages   | the pages, what each shows and does, and which show the same data | one per family of views, each one tagged @by:person      |
  | adds a page to the standing family tasks          | nothing                                                           | not at all                                               |

### Requirement: A web change carries the walk of every action of the app

`@by:person` [`@origin:2026-12-06-clean-react-pages`](https://github.com/aquine-kujaruk/openspec-schemas/issues/329)

When a change lists screens, its plan SHALL carry the product's procedure of topic `local-walk`, tagged `@purpose:operate` and `@env:local`: `@adds` when the product's runbooks do not hold it yet, `@modifies` otherwise. Its steps SHALL be every action of every page of the app, each with the result it leaves, with the actions of the change's screens added or changed. The procedure SHALL serve the product with its `local-run` procedure in development mode, with its HTTP adapters against the local API and the data that API already holds, never with the in-memory adapters of the end-to-end environment.

#### Scenario Outline: a change with `<screens>` screen(s) in a product whose runbooks `<standing>` carries `<walk>`

- **GIVEN** an intention whose web change lists `<screens>` screen(s) <!-- intentionListingScreens -->
- **AND** a product whose runbooks `<standing>` <!-- productRunbooks -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the plan carries `<walk>` <!-- planCarriesWalk -->

##### Examples:

  | screens | standing                       | walk                                                       |
  | ------- | ------------------------------ | ---------------------------------------------------------- |
  | 1       | hold no local-walk procedure   | the local-walk procedure tagged @adds                      |
  | 2       | hold the local-walk procedure  | the local-walk procedure tagged @modifies:local-walk       |
  | 0       | hold the local-walk procedure  | no local-walk procedure                                    |

### Requirement: An intention with several parts is decided in one session before any change opens

`@by:person` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

When an intention has several parts to resolve, so that it would open more than one change, the plan phase SHALL take every decision of every part with the person in one `hash-it-out` session before it opens any change. It SHALL NOT plan one part and leave the others for another session. It SHALL save one synthesis that covers every part, and SHALL then open the changes from it, each linking the synthesis and the other changes, to be built in the background as `work-order dispatch` says. A part is something worth delivering on its own: what each product builds of one functionality is one part, not several. An intention with one part SHALL keep the flow it has, and this rule SHALL NOT turn on any runner.

#### Scenario Outline: an intention with the parts `<parts>` is decided in `<sessions>` session(s) and opens `<opened>` change(s) linked to `<linkedTo>`

- **GIVEN** an intention with the parts `<parts>` <!-- intentionWithParts -->
- **WHEN** the plan phase takes it to the person <!-- planPhaseTakesIntention -->
- **THEN** the person decides it in `<sessions>` session(s) <!-- decidedInSessions -->
- **AND** `<openBefore>` change(s) are open before the session ends <!-- changesOpenBeforeSessionEnds -->
- **AND** `<opened>` change(s) are opened, each linked to `<linkedTo>` <!-- changesOpenedLinkedTo -->

##### Examples:

  | parts                                  | sessions | openBefore | opened | linkedTo           |
  | -------------------------------------- | -------- | ---------- | ------ | ------------------ |
  | a bug, a redesign, tests and telemetry | 1        | 0          | 4      | the same synthesis |
  | a new behaviour                        | 1        | 1          | 1      | no synthesis       |
  | a behaviour of the api and its page in the web | 1 | 1 | 1 | no synthesis |

### Requirement: What serves one run is deleted when that run ends

`@by:person` [`@origin:2026-12-24-leftovers-are-deleted`](https://github.com/aquine-kujaruk/openspec-schemas/issues/362)

The flow instruction the package installs SHALL tell the agent to delete, on a person's machine, whatever it created for one run or one investigation, in the turn that stops needing it and also when the run fails. It SHALL say that a file git ignores is still left behind. It SHALL tell the agent to delete, together with the worktree of a merged change, what the command kept for that change under the system's temporary folder. It SHALL tell the agent to ask before deleting what a person provided, what another session uses or what exists nowhere else.

#### Scenario: the flow instruction leaves nothing behind

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** the instruction is read <!-- readFlowInstruction -->
- **THEN** it says to delete what served one run or one investigation in the turn that stops needing it <!-- instructionSaysDeleteLeftovers -->
- **AND** it says that a file git ignores is still left behind <!-- instructionSaysIgnoredIsLeft -->
- **AND** it says to delete what the command kept for a merged change under the temporary folder <!-- instructionSaysDeleteFactoryState -->
- **AND** it says to ask before deleting what a person provided, another session uses or exists nowhere else <!-- instructionSaysAskBeforeDeleting -->

### Requirement: What the schema gives no place or kind is never written somewhere else

`@by:person` [`@origin:2026-12-24-tests-live-in-their-module`](https://github.com/aquine-kujaruk/openspec-schemas/issues/364)

The flow instruction the package installs SHALL tell the agent that, when what it is about to write has no place or no kind in the schema, or breaks one of its rules, it never writes it somewhere else. It SHALL tell the agent to hand its reason for leaving the rule to a separate agent to review and, only if the reason stands, to ask the person, saying what the thing is, the name it proposes for it and the evidence that the design should change.

#### Scenario: the flow instruction keeps the agent from parking a file aside

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** the instruction is read <!-- readFlowInstruction -->
- **THEN** it says never to write somewhere else what has no place or no kind in the schema, or breaks one of its rules <!-- instructionForbidsWritingElsewhere -->
- **AND** it says to hand the reason for leaving the rule to a separate agent to review <!-- instructionSaysSeparateReview -->
- **AND** it says to ask the person, if the reason stands, with what the thing is, the name proposed and the evidence that the design should change <!-- instructionSaysAskWithEvidence -->

### Requirement: A backend change that adds or changes an entry carries the end-to-end tests of every call it answers

`@by:person` [`@origin:2026-12-24-e2e-proves-the-server`](https://github.com/aquine-kujaruk/openspec-schemas/issues/369)

The plan instruction of `clean-backend` SHALL say that each workstream proves itself with the kind of test of its layer: acceptance and unit tests for the core, integration tests for infrastructure, one per repository implementation and one contract test per adapter against the real system, and end-to-end tests for the framework, the same kind a web product has. It SHALL say that a change that adds or changes a route or another entry carries one `backend-framework` task per entry, for `src/<module>/test/e2e/<entry>.e2e.ts`, with one test per call that entry answers and each answer, refusals included. It SHALL say that an end-to-end test knows only how the product is called, that how it is called is one fixture per transport which starts the product once per worker on in-memory infrastructure with the command of the product's `local-run` procedure, and that each test makes its own data. It SHALL say that the first change that writes an end-to-end test carries that procedure, the product's `e2e.config.ts` and each fixture, and that what can be proved only against the deployed product is a procedure of topic `production-walk` tagged `@env:prod`. The plan skill SHALL say the same for a backend change.

#### Scenario Outline: a backend change that `<touches>` in a product whose runbooks `<standing>` carries `<proof>`

- **GIVEN** an intention whose backend change `<touches>` <!-- backendIntention -->
- **AND** a product whose runbooks `<standing>` <!-- productRunbooks -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the plan carries `<proof>` <!-- planCarriesProof -->

##### Examples:

  | touches                 | standing                     | proof                                                                    |
  | ----------------------- | ---------------------------- | ------------------------------------------------------------------------ |
  | adds a route            | hold no local-run procedure  | the end-to-end tasks of the route, the local-run procedure and the fixture |
  | changes a command       | hold the local-run procedure | the end-to-end tasks of the command                                      |
  | changes only a use case | hold the local-run procedure | no end-to-end task                                                       |

#### Scenario Outline: the backend plan instruction gives `<layer>` `<kind>`

- **GIVEN** the plan instruction of `clean-backend` <!-- backendPlanInstruction -->
- **WHEN** the agent reads how `<layer>` proves itself <!-- agentReadsProofOf -->
- **THEN** it says `<kind>` <!-- instructionGivesKind -->

##### Examples:

  | layer          | kind                                                                                   |
  | -------------- | -------------------------------------------------------------------------------------- |
  | the core       | acceptance and unit tests                                                              |
  | infrastructure | integration tests, one per repository implementation and one contract test per adapter |
  | the framework  | end-to-end tests, one per call each entry answers                                      |

#### Scenario Outline: the backend plan instruction says an end-to-end test `<rule>`

- **GIVEN** the plan instruction of `clean-backend` <!-- backendPlanInstruction -->
- **WHEN** the agent reads how an end-to-end test is written <!-- agentReadsEndToEnd -->
- **THEN** it says the test `<rule>` <!-- instructionSaysTest -->

##### Examples:

  | rule                                                                      |
  | ------------------------------------------------------------------------- |
  | knows only how the product is called                                      |
  | shares its server and makes its own data                                  |
  | leaves to a production-walk procedure only what needs the deployed product |

### Requirement: The skills name where the upgrade guide is

`@by:person` [`@origin:2026-12-24-e2e-outside-duplication`](https://github.com/aquine-kujaruk/openspec-schemas/issues/375)

The texts a project's agent reads SHALL name the upgrade guide by the place a project holds it, `node_modules/factory/docs/upgrading.md`, never by its path in the repository of the packages. The plan skill SHALL name it where it says what an `outdated` line is. The setup skill SHALL name it where it pins the command at a new version and where it relays an `outdated` line. The question policy `ask-on-commitment` SHALL name it where it asks how to migrate a product.

#### Scenario Outline: the `<text>` names the upgrade guide where it says `<where>`

- **GIVEN** the `<text>` the package installs <!-- installedText -->
- **WHEN** the agent reads where it says `<where>` <!-- agentReadsWhere -->
- **THEN** it names `node_modules/factory/docs/upgrading.md` <!-- textNamesGuide -->

##### Examples:

  | text                              | where                                   |
  | --------------------------------- | --------------------------------------- |
  | plan skill                        | what an outdated line is                |
  | setup skill                       | to pin the command at a new version     |
  | setup skill                       | to relay an outdated line               |
  | question policy ask-on-commitment | how to migrate a product                |

### Requirement: The plan says what changes and each phase says how it is built

`@by:person` [`@origin:2026-12-26-plan-form-is-checked`](https://github.com/aquine-kujaruk/openspec-schemas/issues/478)

The plan instruction SHALL tell the agent to write three kinds of text and to keep them apart. The plan says what changes, why, what each phase does, how the phases join and when the change is done, and is read in two minutes: no task, signature or path. Each phase says how one part is built, as it would be explained to whoever builds it: the context, the decisions and what was found, each beside the task that uses it, and never in a list. Each delta spec says what the product guarantees in one use case, and no phase holds it or says that it proves it. An architecture decision, a procedure and a screen SHALL stand inside the phase that uses them, and in a section of the plan only when it has no phase. Nothing SHALL be written twice: what several phases need goes in the first one that needs it.

#### Scenario Outline: the plan instruction sends `<content>` to `<place>`

- **GIVEN** each schema the package builds <!-- eachBuiltSchema -->
- **WHEN** the plan's instruction is read <!-- readPlanInstruction -->
- **THEN** it sends `<content>` to `<place>` <!-- instructionSends -->

##### Examples:

  | content                                                    | place                                |
  | ---------------------------------------------------------- | ------------------------------------ |
  | what changes, why and when it is done                      | the plan                             |
  | what each phase does and how they join                     | the plan                             |
  | a decision that changes the scope, the result or the delivery | the plan                          |
  | a decision or a finding that matters to one part           | the phase that uses it, beside the task |
  | an architecture decision, a procedure or a screen          | the phase that uses it               |
  | the walk that proves the parts joined                      | the last phase                       |
  | a behaviour a user notices                                 | its delta spec                       |

### Requirement: A change has one phase per workstream and a last one that joins them

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

The plan instruction of a schema with workstreams SHALL tell the agent to write one phase per workstream the change touches, one per workstream of each product in a change of several, and, while planning, to split the change in two when a workstream would need two phases, because they are two different things. Once the plan is approved, it SHALL tell the agent that what a workstream still needs joins its phase, because the number of changes no longer moves. It SHALL say that the phases that wait for nothing are built at once, each in memory, once the signatures they share are written; that the phase of the framework waits for the core of its product and the last phase for every other, and that such a phase starts once the phases it waits for are closed; that a wait the schema cannot know, on a phase of another product or of a phase that names no workstream, is written in a line under the heading of the phase; that a solid arrow of the drawing is a wait and a dotted one a signature; that each phase starts from its tests, the acceptance tests in the core and the end-to-end tests in the framework; and that the last phase joins the parts and holds every test that needs two workstreams, the test of a web product's adapter against an API the same change alters included.

#### Scenario Outline: the plan instruction of `<schema>` says `<teaching>`

- **GIVEN** the schema `<schema>` the package builds <!-- builtSchema -->
- **WHEN** the plan's instruction is read <!-- readPlanInstruction -->
- **THEN** it says `<teaching>` <!-- instructionSays -->

##### Examples:

  | schema        | teaching                                                                     |
  | ------------- | ---------------------------------------------------------------------------- |
  | clean-backend | one phase per workstream, and two of one workstream are two changes          |
  | clean-backend | the phases that wait for nothing are built at once, over shared signatures   |
  | clean-backend | the framework waits for the core, and the last phase for every other         |
  | clean-backend | a wait the schema cannot know is written under the heading of the phase      |
  | clean-backend | a solid arrow of the drawing is a wait                                       |
  | clean-backend | each phase starts from its tests                                             |
  | clean-backend | the last phase joins the parts                                               |
  | clean-react   | one phase per workstream, and two of one workstream are two changes          |
  | clean-react   | the phases that wait for nothing are built at once, over shared signatures   |
  | clean-react   | the framework waits for the core, and the last phase for every other         |
  | clean-react   | a wait the schema cannot know is written under the heading of the phase      |
  | clean-react   | a solid arrow of the drawing is a wait                                       |
  | clean-react   | each phase starts from its tests                                             |
  | clean-react   | the last phase joins the parts                                               |
  | clean-backend | a change of several products has one phase per workstream of each            |
  | clean-backend | once approved, what a workstream still needs joins its phase                 |
  | clean-react   | a change of several products has one phase per workstream of each            |
  | clean-react   | once approved, what a workstream still needs joins its phase                 |
  | clean-react   | the test against an API the change alters goes in the last phase             |

### Requirement: Nothing waits for the person with a machine on

`@by:person` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

The plan phase SHALL ask for everything that needs the person while it plans, and SHALL leave each answer where another machine can take it up. A permission SHALL be given once, outside the machine that needs it, and its secret SHALL be kept in the store of the environment, never in an issue. A judgement SHALL be asked over something that outlives the machine: a spike, a screenshot, a video or the preview of the branch at a stable address. A tunnel to a running machine SHALL be used only while the person is present. A live interaction, such as a sign-in that comes back through the browser, SHALL be done while planning, with the person present; when the person is not there it SHALL become an open question that says what to do and where, and the session SHALL end.

#### Scenario Outline: `<need>` is settled `<how>`

- **GIVEN** a change that needs `<need>` from the person <!-- changeNeedsFromPerson -->
- **WHEN** the agent reads the plan skill <!-- agentReadsPlanSkill -->
- **THEN** it says to settle it `<how>` <!-- skillSettles -->

##### Examples:

  | need                                      | how                                                                          |
  | ----------------------------------------- | ---------------------------------------------------------------------------- |
  | a permission or a key                     | once, outside the machine, with the secret in the store of the environment   |
  | an opinion on something they have to see  | over a spike, a screenshot, a video or the preview of the branch              |
  | a sign-in that comes back to the browser  | while planning, with the person present                                      |
  | a sign-in, and the person is away         | as an open question that says what to do and where, and the session ends     |

### Requirement: The approval fixes the scenarios and the number of changes

`@by:person` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

The plan skill SHALL say that how many changes an intention needs is not known before planning, and that the person's approval fixes two things: the scenarios of the delta specs, which are what done means, and the cut, which is how many changes there are. After the approval neither SHALL move without the person.

#### Scenario Outline: the approval fixes `<fixed>`

- **GIVEN** the plan skill the package installs <!-- planSkill -->
- **WHEN** the agent reads what the approval fixes <!-- agentReadsApproval -->
- **THEN** it says that the approval fixes `<fixed>`, as `<meaning>` <!-- approvalFixes -->

##### Examples:

  | fixed                 | meaning                                              |
  | --------------------- | ---------------------------------------------------- |
  | the scenarios         | what done means                                      |
  | the number of changes | known before building, and it does not move afterwards |

### Requirement: A change of several products carries the walk of its crossing

`@by:person` [`@origin:2026-12-25-crossings-of-any-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/427)

When two or more of the products a change names run, its plan SHALL carry procedures of topic `local-walk` tagged `@env:local`, one or several, that name in `@product` the products each one proves and that prove, among all of them, every one that runs. Their steps SHALL carry out every approved scenario that crosses from one product to another, from what starts it to what it leaves in the last product, each step with the result it leaves. What starts a scenario MAY be a person, a call, a message or a schedule, and the products MAY be joined by a call, an event, a queue, a schedule or a shared store. Every product SHALL be served by its `local-run` procedure in development mode, over what really joins them on the local machine, and none SHALL be replaced by a double. When an effect does not come at once, the walk SHALL wait for it and SHALL say where it is seen and how long to wait. An app whose schema has no workstreams SHALL be proved like any other, and a product that serves nothing SHALL say so with `entry: []` and need no walk. When the change lists screens, these steps SHALL join the walk of the app.

#### Scenario Outline: a change of `<products>` that lists `<screens>` screen(s) carries `<walk>`

- **GIVEN** an intention whose change names the products `<products>` and lists `<screens>` screen(s) <!-- intentionNamingProducts -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the plan carries `<walk>` <!-- planCarriesWalk -->

##### Examples:

  | products    | screens | walk                                               |
  | ----------- | ------- | -------------------------------------------------- |
  | api, worker | 0       | the walk of the crossing                           |
  | api, web    | 1       | the walk of the app with the steps of the crossing |
  | api         | 0       | no walk                                            |

#### Scenario Outline: a crossing joined by `<joined>` is walked `<walked>`

- **GIVEN** an intention that crosses products joined by `<joined>` <!-- productsJoinedBy -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** its walk is written `<walked>` <!-- walkWritten -->

##### Examples:

  | joined                         | walked                                                          |
  | ------------------------------ | --------------------------------------------------------------- |
  | a call                         | from what starts it to what it leaves in the last product       |
  | an event, a queue, a schedule  | waiting for its effect, with where it is seen and how long to wait |

### Requirement: The flow instruction says that a plan is read in its pieces

`@by:agent` [`@origin:2026-12-27-links-open-before-archive`](https://github.com/aquine-kujaruk/openspec-schemas/issues/489)

The flow instruction the package installs SHALL tell the agent that each line of `factory artifact read` names a text and the copy that translates it, and that the plan of a change comes as one copy for what the plan says, one for each phase and one for each delta spec. It SHALL tell the agent to leave the links between the copies of one plan as they are written, to point a link to a heading of the same text at the translated heading, and to show the person the plan's copy first with one link to each other piece, never one file that holds them all.

#### Scenario: the flow instruction hands a plan over by piece

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** the instruction is read <!-- readFlowInstruction -->
- **THEN** it says that each line names a text and the copy that translates it <!-- instructionSaysLineNamesTextAndCopy -->
- **AND** it says that a plan comes as a copy for the plan, one for each phase and one for each delta spec <!-- instructionSaysPlanInPieces -->
- **AND** it says to leave the links between the copies of one plan as written <!-- instructionSaysKeepPieceLinks -->
- **AND** it says to point a link to a heading of the same text at the translated heading <!-- instructionSaysOwnHeading -->
- **AND** it says to link the plan's copy first and never one file that holds them all <!-- instructionSaysPlanFirst -->

### Requirement: A question is written in the words of what the person will see

`@by:person` [`@origin:2026-12-26-ask-and-close-plainly`](https://github.com/aquine-kujaruk/openspec-schemas/issues/463)

The schema's question policy SHALL tell the agent to write each open question in the words of what the person will see or get, so that someone who has not followed the work understands it, and never to name in it a change, a slug, a folder or the order of the build. It SHALL say that what is built first, what a change or a file is called and where a refactor lives are the agent's to decide and record. It SHALL say that an answer the person gave only to go on is not an answer, and that the question is written again.

#### Scenario Outline: under `<schema>`, a decision about `<about>` is `<outcome>`

- **GIVEN** a schema `<schema>`, whose question policy is `ask-on-commitment` <!-- schemaWithPolicy -->
- **WHEN** the plan phase meets a decision about `<about>` <!-- planPhaseMeetsDecision -->
- **THEN** the policy has it `<outcome>` <!-- policyHasIt -->

##### Examples:

  | schema        | about                                     | outcome                                      |
  | ------------- | ----------------------------------------- | -------------------------------------------- |
  | spec-plan     | a behaviour the person will see           | asked in the words of what they will see     |
  | clean-backend | a behaviour the person will see           | asked in the words of what they will see     |
  | clean-react   | a behaviour the person will see           | asked in the words of what they will see     |
  | spec-plan     | which change is built first               | decided by the agent and recorded            |
  | spec-plan     | what a change, a folder or a file is called | decided by the agent and recorded          |
  | spec-plan     | where a refactor lives                    | decided by the agent and recorded            |

#### Scenario Outline: a question that `<fault>` is `<remedy>`

- **GIVEN** a schema `<schema>`, whose question policy is `ask-on-commitment` <!-- schemaWithPolicy -->
- **WHEN** a question for the person `<fault>` <!-- questionHasFault -->
- **THEN** the policy has it `<remedy>` <!-- policyRemedies -->

##### Examples:

  | schema    | fault                                        | remedy        |
  | --------- | -------------------------------------------- | ------------- |
  | spec-plan | names a change by its name or its number     | written again |
  | spec-plan | names a slug or a folder                     | written again |
  | spec-plan | was answered by the person only to go on     | written again |

### Requirement: Deciding with the person, the agent resolves their doubts and closes what it proposes

`@by:person` [`@origin:2026-12-26-ask-and-close-plainly`](https://github.com/aquine-kujaruk/openspec-schemas/issues/463)

The plan skill SHALL tell the agent, whenever it decides something with the person, to list back each doubt they raise with how it is resolved before it asks anything new, and never to use an earlier agreement of theirs as a premise against what they want now, but to say what was agreed and ask whether it still stands. It SHALL tell the agent, when the person asks to close a design, to state each rule as a fact with its evidence and the prior art it comes from, to measure a doubtful rule before stating it, and to say where the person's idea fails. It SHALL tell the agent to give, for each way its own proposal can fail, the rule that prevents it or says what happens then, and to leave open only what it could not verify.

#### Scenario Outline: when the person `<does>`, the plan skill has the agent `<respond>`

- **GIVEN** the plan skill the package installs <!-- planSkill -->
- **WHEN** the person `<does>` while deciding with the agent <!-- personDoes -->
- **THEN** the skill has the agent `<respond>` <!-- skillHasAgent -->

##### Examples:

  | does                                                  | respond                                                                    |
  | ----------------------------------------------------- | -------------------------------------------------------------------------- |
  | answers with several doubts                           | list each doubt with how it is resolved before asking anything new         |
  | wants now what an earlier agreement of theirs excludes | say what was agreed and ask whether it still stands                       |
  | asks to close a design                                | state each rule as a fact, with its evidence and its prior art             |
  | proposes an idea the evidence does not support        | say where the idea fails and by how much                                   |

#### Scenario Outline: a point of the agent's own proposal that `<state>` is written as `<written>`

- **GIVEN** the plan skill the package installs <!-- planSkill -->
- **WHEN** a point of the agent's own proposal `<state>` <!-- proposalPoint -->
- **THEN** the skill has it written as `<written>` <!-- pointWrittenAs -->

##### Examples:

  | state                              | written                                              |
  | ---------------------------------- | ---------------------------------------------------- |
  | can fail and a rule prevents it    | the rule that prevents it                            |
  | can fail and no rule prevents it   | the rule that says what happens then                 |
  | could not be verified              | an open point that says what would verify it         |
  | rests on a doubtful rule           | the rule, measured before it is stated               |

### Requirement: An approved change goes on to its result without a question between phases

`@by:person` [`@origin:2026-12-26-ask-and-close-plainly`](https://github.com/aquine-kujaruk/openspec-schemas/issues/463)

The flow instruction the package installs SHALL tell the agent that, once the person approves a plan, the change is carried through implementation, verification, archive and the delivery the project's own rules give it without asking between phases, and that the agent goes back to the person only with what a skill sends to them. The archive skill SHALL describe itself as used when a change is verified, and not only when the person asks.

#### Scenario Outline: after `<phase>` of an approved change, the agent goes on to `<next>` and asks `<asked>` question(s)

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** an approved change ends `<phase>` <!-- approvedChangeEnds -->
- **THEN** the agent goes on to `<next>` <!-- agentGoesOnTo -->
- **AND** it asks the person `<asked>` question(s) about going on <!-- questionsAboutGoingOn -->

##### Examples:

  | phase              | next                                       | asked |
  | ------------------ | ------------------------------------------ | ----- |
  | its approval       | the implementation                         | 0     |
  | its implementation | the verification                           | 0     |
  | its verification   | the archive                                | 0     |
  | its archive        | the delivery the project's own rules give  | 0     |

### Requirement: A correction changes its origin, never a private memory

`@by:person` [`@origin:2026-12-26-corrections-change-the-origin`](https://github.com/aquine-kujaruk/openspec-schemas/issues/460)

The flow instruction the package installs SHALL tell the agent to keep nothing about the project, or about how to work in it, in a private memory of its own. It SHALL tell the agent that a correction from the person changes its origin: the package when the correction would hold in any project, as a line in the project's list of requests for the package or, in the package's own repository, as a change; and the project's decisions, procedures or own instructions when it is a fact of that project. It SHALL say that the project's rules win where a private note disagrees with them.

#### Scenario Outline: a correction that holds in `<holds>`, given in `<where>`, goes to `<origin>`

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** the person corrects the agent in `<where>` on something that holds in `<holds>` <!-- personCorrectsAgent -->
- **THEN** the instruction sends the correction to `<origin>` <!-- correctionGoesTo -->
- **AND** it keeps it out of a private memory <!-- correctionKeptOutOfMemory -->

##### Examples:

  | holds        | where                               | origin                                                           |
  | ------------ | ----------------------------------- | ---------------------------------------------------------------- |
  | any project  | a project that installs the package | a line in the project's list of requests for the package         |
  | any project  | the package's own repository        | a change of the package                                          |
  | this project | a project that installs the package | the project's decisions, procedures or instructions, by a change |
  | this project | the package's own repository        | the project's decisions, procedures or instructions, by a change |

#### Scenario Outline: a private note that `<relation>` the project's rules leaves the agent following `<followed>`

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** an agent holds a private note that `<relation>` the project's rules <!-- agentHoldsPrivateNote -->
- **THEN** the instruction has it follow `<followed>` <!-- agentFollows -->

##### Examples:

  | relation        | followed            |
  | --------------- | ------------------- |
  | disagrees with  | the project's rules |
  | agrees with     | the project's rules |

### Requirement: The slices of an intention are counted before anything is written

`@by:person` [`@origin:2026-12-26-slices-are-counted`](https://github.com/aquine-kujaruk/openspec-schemas/issues/456)

Before it opens a change or writes an artifact, the plan phase SHALL count the slices of the intention and SHALL tell the person the count, naming each slice by what it delivers. A slice SHALL be a functionality that can be delivered and used by itself, across the products it needs. One slice SHALL be one change, and several slices SHALL be several linked changes, whatever number of plans the person asked for. When validation reports a change too large for one slice, the plan phase SHALL split it, or SHALL say in its plan what it delivers by itself.

#### Scenario Outline: asked for `<asked>` over an intention of `<slices>` slice(s), the plan phase tells the person `<told>` and opens `<opened>` change(s)

- **GIVEN** an intention of `<slices>` slice(s), for which the person asks `<asked>` <!-- intentionOfSlices -->
- **WHEN** the plan phase takes it to the person <!-- planPhaseTakesIntention -->
- **THEN** the person is told `<told>` before any artifact is written <!-- personIsToldCount -->
- **AND** `<opened>` change(s) are opened for it <!-- changesOpenedFor -->

##### Examples:

  | asked                                   | slices | told                                    | opened |
  | --------------------------------------- | ------ | --------------------------------------- | ------ |
  | a plan                                  | 1      | one change                              | 1      |
  | a plan                                  | 3      | three changes, each by what it delivers | 3      |
  | three plans                             | 1      | one change                              | 1      |
  | a plan that crosses a server and a client | 1    | one change                              | 1      |

#### Scenario Outline: a change that validation finds too large, `<approved>`, is answered by `<answer>`

- **GIVEN** a change that validation reports under the rule `change-is-one-slice`, `<approved>` <!-- changeFoundTooLarge -->
- **WHEN** the plan phase fixes the finding <!-- planPhaseFixesFinding -->
- **THEN** it answers by `<answer>` <!-- findingAnsweredBy -->

##### Examples:

  | approved         | answer                                                                     |
  | ---------------- | -------------------------------------------------------------------------- |
  | not yet approved | splitting it into linked changes, or saying in the plan what makes it one  |
  | already approved | saying in the plan what makes it one                                       |

### Requirement: A phase is laid out to be read

From the plan [2026-12-27-phases-breathe](https://github.com/aquine-kujaruk/openspec-schemas/issues/529). <!-- @origin:2026-12-27-phases-breathe @by:person -->

The plan instruction SHALL tell the agent to lay out a phase in short pieces, each with one idea, and to hide every tag in an HTML comment that holds only tags. It SHALL keep each thing beside the task that uses it.

#### Scenario Outline: the plan instruction lays out `<content>` as `<layout>`

- **GIVEN** each schema the package builds <!-- eachBuiltSchema -->
- **WHEN** the plan's instruction is read <!-- readPlanInstruction -->
- **THEN** it lays out `<content>` as `<layout>` <!-- instructionLaysOut -->

##### Examples:

  | content                          | layout                                                 |
  | -------------------------------- | ------------------------------------------------------ |
  | a step of the phase              | a heading that says what it leaves working             |
  | an idea                          | a paragraph of 80 words at most                        |
  | a command and what it answered   | a block of its own                                     |
  | several measures or facts alike  | a table or a list beside the task that uses them       |
  | a task                           | one line of 50 words at most, with its reason above it |
  | a tag                            | a comment that holds only tags                         |
