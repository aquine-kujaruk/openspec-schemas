## ADDED Requirements

### Requirement: The adapters workstream proves each HTTP adapter against the real API

`@by:person`

In a web change, the adapters workstream SHALL write one contract test for each HTTP adapter the change adds or changes, at `test/integration/<module>/<x>-adapter.test.ts` beside the adapter `<x>.adapter.ts` it proves. The test SHALL run the adapter against the real API, composed in-process when the repository holds it and started locally otherwise. It SHALL seed the API through the API's own routes, parse the records of every operation the adapter offers, and expect each failure the adapter translates as its domain exception. Each in-memory adapter the workstream writes SHALL take the set of its operations that fail and SHALL throw the module's domain exception from each listed operation. The instance module SHALL pick the in-memory adapter only in mode `e2e`, building that set from the switch the end-to-end test sets before the page loads, and SHALL pick the HTTP adapter in every other mode.

#### Scenario Outline: the adapters skill teaches `<topic>`

- **GIVEN** the adapters skill the package installs <!-- adaptersSkill -->
- **WHEN** the agent reads it to build `<topic>` <!-- agentBuilds -->
- **THEN** it says `<teaching>` <!-- skillSays -->

##### Examples:

  | topic                  | teaching                                                                                  |
  | ---------------------- | ----------------------------------------------------------------------------------------- |
  | an HTTP adapter        | one contract test at test/integration/<module>/<x>-adapter.test.ts against the real API     |
  | an in-memory adapter   | it takes the operations that fail and throws its domain exception from each one             |
  | the instance module    | the in-memory adapter only in mode e2e, the HTTP adapter otherwise                          |

### Requirement: Verify walks every action of a web product in the real local app

`@by:person`

The verify skill SHALL tell the agent to carry out a procedure of topic `local-walk` on the real local app: the product served by its `local-run` procedure in development mode, with its HTTP adapters against the local API and the data that API already holds, never in mode `e2e`. It SHALL perform every action the procedure lists and record the walk as passed only when every action reached the result the procedure names, and as failed otherwise, which makes the change not verified.

#### Scenario Outline: a walk where `<reached>` records `<outcome>`

- **GIVEN** the verify skill the package installs <!-- verifySkill -->
- **WHEN** the agent walks a web change's actions and `<reached>` <!-- agentWalks -->
- **THEN** the skill tells it to record `<outcome>` <!-- skillTellsToRecord -->

##### Examples:

  | reached                                   | outcome                                   |
  | ----------------------------------------- | ----------------------------------------- |
  | every action reached its result           | --procedure local-walk@local=passed       |
  | one action did not reach its result       | --procedure local-walk@local=failed       |

## MODIFIED Requirements

### Requirement: The spike workstream builds the approved screens and writes their end-to-end tests

`@by:person`

In a change whose schema declares a spike workstream, that workstream SHALL be the first the implementation builds for the screens listed under `## Screens`: it SHALL build each one from its approved spike, against stub controllers that return the spike's literal data, and SHALL write the end-to-end test of every journey the screen lists, under `test/e2e/<module>/`, with the actions in natural language and deterministic checks on what the screen shows, passing against the stubs. When a journey writes, the stub controller behind its screen SHALL keep that literal data in its own local state and apply the write to it, with no store and no query cache, so that the screen shows the result. In a later phase, whose seams sign the use cases and adapters the real controllers compose, the same workstream SHALL replace the body of each stub controller with the real one, keeping its shape, after the core's tasks of that phase, and the same tests SHALL keep passing with the real controllers, use cases and in-memory adapters behind the screens. In that same phase it SHALL write, for every page the change adds or changes, one end-to-end test per operation the page calls, at `test/e2e/<module>/<page>.failures.e2e.ts`, that switches that operation to fail before the page loads and checks the failure state the screen lists. Each module SHALL be one family of views over the same data, and the shell, the router and the notices SHALL live in `shared`. The first web change of a product SHALL write the end-to-end configuration from the product's local-run procedure.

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
