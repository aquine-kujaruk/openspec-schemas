## ADDED Requirements

### Requirement: What the schema gives no place or kind is never written somewhere else

`@by:person`

The flow instruction the package installs SHALL tell the agent that, when what it is about to write has no place or no kind in the schema, or breaks one of its rules, it never writes it somewhere else. It SHALL tell the agent to hand its reason for leaving the rule to a separate agent to review and, only if the reason stands, to ask the person, saying what the thing is, the name it proposes for it and the evidence that the design should change.

#### Scenario: the flow instruction keeps the agent from parking a file aside

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** the instruction is read <!-- readFlowInstruction -->
- **THEN** it says never to write somewhere else what has no place or no kind in the schema, or breaks one of its rules <!-- instructionForbidsWritingElsewhere -->
- **AND** it says to hand the reason for leaving the rule to a separate agent to review <!-- instructionSaysSeparateReview -->
- **AND** it says to ask the person, if the reason stands, with what the thing is, the name proposed and the evidence that the design should change <!-- instructionSaysAskWithEvidence -->

### Requirement: A backend change that adds or changes an entry carries the walk of every call it answers

`@by:person`

The plan instruction of `clean-backend` SHALL say that each workstream proves itself with the kind of test of its layer: acceptance and unit tests for the core, and integration tests for infrastructure, one per repository implementation and one contract test per adapter against the real system. It SHALL say that the framework of a backend has no kind of test, on purpose, and that no task writes one, there or anywhere else. It SHALL say that a change that adds or changes a route or another entry carries the product's procedure of topic `local-walk`, tagged `@purpose:operate` and `@env:local`: `@adds` the first time, `@modifies` after. Its steps SHALL be every call that entry answers, each with the answer it gives, refusals included. It SHALL say that verify carries the procedure out on the real local product and that the agent repeats it against production after the deploy.

#### Scenario Outline: a backend change that `<touches>` in a product whose runbooks `<standing>` carries `<walk>`

- **GIVEN** an intention whose backend change `<touches>` <!-- backendIntention -->
- **AND** a product whose runbooks `<standing>` <!-- productRunbooks -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the plan carries `<walk>` <!-- planCarriesWalk -->

##### Examples:

  | touches                      | standing                      | walk                                                 |
  | ---------------------------- | ----------------------------- | ---------------------------------------------------- |
  | adds a route                 | hold no local-walk procedure  | the local-walk procedure tagged @adds                |
  | changes a command            | hold the local-walk procedure | the local-walk procedure tagged @modifies:local-walk |
  | changes only a use case      | hold the local-walk procedure | no local-walk procedure                              |

#### Scenario Outline: the backend plan instruction gives `<layer>` `<kind>`

- **GIVEN** the plan instruction of `clean-backend` <!-- backendPlanInstruction -->
- **WHEN** the agent reads how `<layer>` proves itself <!-- agentReadsProofOf -->
- **THEN** it says `<kind>` <!-- instructionGivesKind -->

##### Examples:

  | layer          | kind                                                                              |
  | -------------- | --------------------------------------------------------------------------------- |
  | the core       | acceptance and unit tests                                                         |
  | infrastructure | integration tests, one per repository implementation and one contract test per adapter |
  | the framework  | no kind of test, on purpose                                                       |
