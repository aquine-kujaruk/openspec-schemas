## ADDED Requirements

### Requirement: A change that creates or renames modules discovers the domain with the person first

`@by:person`

When a change creates a product's modules, adds a module or renames one, the plan phase SHALL first run a light domain discovery with the person, before it writes any module into the plan: the events of the process the product serves, the commands that cause them, the concepts that change together, and the bounded contexts they group into, each asked as a question. Each module the plan then names SHALL be one of those contexts, recorded under Decisions tagged `@by:person`. The plan SHALL NOT name a module after a layer, nor carry a module the agent chose alone. A change that only works inside modules that already stand runs no discovery.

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
