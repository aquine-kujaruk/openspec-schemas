## MODIFIED Requirements

### Requirement: The spike workstream builds the approved screens and writes their end-to-end tests

`@by:person`

In a change whose schema declares a spike workstream, that workstream SHALL be the first the implementation builds for the screens listed under `## Screens`: it SHALL build each one from its approved spike, against stub controllers that return the spike's literal data, and SHALL write the end-to-end test of every journey the screen lists, under the end-to-end root of the screen's module, `src/<module>/test/e2e/` at the defaults, with the actions in natural language and deterministic checks on what the screen shows, passing against the stubs. When a journey writes, the stub controller behind its screen SHALL keep that literal data in its own local state and apply the write to it, with no store and no query cache, so that the screen shows the result. In a later phase, whose seams sign the use cases and adapters the real controllers compose, the same workstream SHALL replace the body of each stub controller with the real one, keeping its shape, after the core's tasks of that phase, and the same tests SHALL keep passing with the real controllers, use cases and in-memory adapters behind the screens. In that same phase it SHALL write, for every page the change adds or changes, one end-to-end test per operation the page calls, at `src/<module>/test/e2e/<page>.failures.e2e.ts`, that switches that operation to fail before the page loads and checks the failure state the screen lists. Each module SHALL be one family of views over the same data, and the shell, the router and the notices SHALL live in `shared`. A helper the journeys of several modules share SHALL be a fixture in the end-to-end root of `shared`, `src/shared/test/e2e/<name>.fixture.ts`. The first web change of a product SHALL write the end-to-end configuration from the product's local-run procedure.

#### Scenario Outline: the journey `<journey>` is `<state>` once `<workstream>` is built

- **GIVEN** a web change whose screen lists the journey `<journey>` <!-- screenListsJourney -->
- **WHEN** the implementation has built `<workstream>` <!-- implementationBuilt -->
- **THEN** the end-to-end test of `<journey>` is `<state>` <!-- e2eTestState -->

##### Examples:

  | journey                | workstream                                            | state                                   |
  | ---------------------- | ----------------------------------------------------- | --------------------------------------- |
  | cancel a pending order | react-framework, its screens against stubs            | passing against the stub controllers    |
  | cancel a pending order | react-framework, its real controllers after the core  | passing against the in-memory adapters  |

#### Scenario Outline: the stub behind `<action>` paints `<after>` once the action is done

- **GIVEN** a screen built from its spike that paints `<before>` and offers `<action>` <!-- builtScreenOffersAction -->
- **WHEN** the end-to-end test performs `<action>` against the stub controllers <!-- e2eTestPerformsAction -->
- **THEN** the screen paints `<after>` <!-- screenPaints -->
- **AND** the stub controller keeps the written value in its own local state, with no store and no query cache <!-- stubKeepsWriteLocally -->

##### Examples:

  | before  | action           | after     |
  | ------- | ---------------- | --------- |
  | Pending | pay invoice 2    | Paid      |
  | Pending | cancel order O-1 | Cancelled |

#### Scenario Outline: the page `<page>` failing on `<operation>` shows `<state>`

- **GIVEN** a screen whose page `<page>` lists the failure state `<state>` for `<operation>` <!-- screenListsFailureState -->
- **WHEN** the end-to-end test switches `<operation>` to fail before the page loads <!-- e2eTestSwitchesFailure -->
- **THEN** the page shows `<state>` over the in-memory adapters <!-- pageShowsFailureState -->

##### Examples:

  | page        | operation     | state                                               |
  | ----------- | ------------- | --------------------------------------------------- |
  | orders-list | listOrders    | the orders section says it could not load, with Retry |
  | orders-list | cancelOrder   | the order stays Pending and a notice says why        |

#### Scenario Outline: the react-framework skill places `<file>` at `<place>`

- **GIVEN** the react-framework skill the package installs <!-- reactFrameworkSkill -->
- **WHEN** the agent reads where `<file>` goes <!-- agentReadsPlaceOf -->
- **THEN** it says `<place>` <!-- skillPlaces -->

##### Examples:

  | file                                          | place                                            |
  | --------------------------------------------- | ------------------------------------------------ |
  | the end-to-end test of a journey              | src/<module>/test/e2e/<journey>.e2e.ts           |
  | the failure tests of a page                   | src/<module>/test/e2e/<page>.failures.e2e.ts     |
  | a helper the journeys of several modules share | src/shared/test/e2e/<name>.fixture.ts            |

## ADDED Requirements

### Requirement: Verify walks every call of a backend's entries on the real local product

`@by:person`

The verify skill SHALL tell the agent that, in a backend, a procedure of topic `local-walk` is the walk of its entries: it SHALL serve the product locally as the procedure says, make every call the procedure lists against the real local product, never against a double, and compare each answer with the one the procedure names, refusals included. It SHALL record the walk as passed only when every call gave the answer the procedure names, and as failed otherwise, which makes the change not verified.

#### Scenario Outline: a backend walk where `<answered>` records `<outcome>`

- **GIVEN** the verify skill the package installs <!-- verifySkill -->
- **WHEN** the agent walks a backend change's calls and `<answered>` <!-- agentWalksCalls -->
- **THEN** the skill tells it to record `<outcome>` <!-- skillTellsToRecord -->

##### Examples:

  | answered                                    | outcome                              |
  | ------------------------------------------- | ------------------------------------ |
  | every call gave the answer the procedure names | --procedure local-walk@local=passed  |
  | one call gave another answer                | --procedure local-walk@local=failed  |
