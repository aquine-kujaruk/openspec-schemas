## ADDED Requirements

### Requirement: Setup notes each legacy product while it stands

`@by:person`

For each product `factory.config.ts` marks as legacy, setup SHALL print a note that names the product, says that no check runs over it, and says that its migration ends by deleting it or by keeping it on purpose while it serves production. The note SHALL NOT change the exit status, and setup SHALL NOT repair it.

#### Scenario Outline: setup with the products `<products>` notes `<note>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it notes `<note>` <!-- setupNotes -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | products                                                   | note                                | status |
  | ---------------------------------------------------------- | ----------------------------------- | ------ |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | the product api-legacy is legacy    | 0      |
  | api at apps/api, worker at apps/worker                     | nothing about a legacy product      | 0      |
