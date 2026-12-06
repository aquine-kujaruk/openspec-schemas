## ADDED Requirements

### Requirement: A web change that creates or renames modules asks the person the page map first

`@by:person`

When a change of a web product creates the product's modules, adds a module or renames one, the plan phase SHALL first ask the person for the page map, before it writes any module into the plan: the pages the product has, what each one shows and lets the person do, and which pages show the same data, each asked as a question. Each module the plan then names SHALL be one family of views over the same data, named after what those views show, and recorded under Decisions tagged `@by:person`. The shell with its navigation, the router and the notices SHALL live in `shared`, never in a module. The plan SHALL NOT cut one module for the whole app, nor name a module after a layer. A change that only works inside modules that already stand runs no discovery.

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

`@by:person`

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

## MODIFIED Requirements

### Requirement: A change that creates or renames modules discovers the domain with the person first

`@by:person`

When a change of a product that is not web creates the product's modules, adds a module or renames one, the plan phase SHALL first run a light domain discovery with the person, before it writes any module into the plan: the events of the process the product serves, the commands that cause them, the concepts that change together, and the bounded contexts they group into, each asked as a question. Each module the plan then names SHALL be one of those contexts, recorded under Decisions tagged `@by:person`. The plan SHALL NOT name a module after a layer, nor carry a module the agent chose alone. A change that only works inside modules that already stand runs no discovery.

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

### Requirement: A web change's screens are spiked while planning

`@by:person`

When the change's schema declares a spike workstream and the change touches what a user sees, the plan phase SHALL spike its screens as throwaway HTML files under the change's `spikes/` folder: each one self-contained, opened without a build, a server or the product, painting the literal data the screens show in the product's own words, and walking through each journey. The plan phase SHALL list each screen under `## Screens`, naming its spike and the page the implementation will build, with every journey through it written in plain words and, after the journeys, what the page shows when each operation it calls fails; its spike SHALL paint those failure states. The plan phase SHALL NOT write the product's code: a product with no source yet is spiked like any other. A screen is a visual decision: when a convention or a standing screen settles it, the agent SHALL approve it from a spike with one variant and say so under Decisions; when it is the person's, its spike SHALL offer several structurally different variants and it SHALL be an open question; the person picks one or asks for changes, which the plan phase applies before asking again, and once approved the spike keeps only the variant the person approved. The person MAY decline to see it; the screen is then tagged `@approved:declined`. The data a spike paints SHALL be the data the in-memory adapters of the end-to-end environment are seeded with.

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
