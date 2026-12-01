## MODIFIED Requirements

### Requirement: Verify checks every path a ticked task names

`@by:agent`

Verify SHALL read every ticked task of the plan and, for each file path it names in backticks, check that the file differs on the branch from the base it was opened from, or is gone when the task says it removes it. A backticked name is a file path when it holds no space or placeholder and ends in a known extension, or names a folder ending in `/`; a bare extension (`.html`) or a folder that neither the base, the branch nor the diff holds is a word, not a path. A ticked task whose named file did not change SHALL make the change not verified and SHALL be raised as feedback on the workstream the task names, or on the change when it names none. The evidence SHALL list each ticked task with the paths it checked.

#### Scenario Outline: a ticked task naming `<named>` that is `<state>` on the branch makes the change `<verdict>`

- **GIVEN** a built change whose plan has a ticked task naming `<named>` <!-- tickedTaskNaming -->
- **AND** on the branch, `<named>` is `<state>` <!-- namedPathState -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | named                                                    | state       | verdict      |
  | -------------------------------------------------------- | ----------- | ------------ |
  | `src/orders/domain/value-objects/money.value-object.ts`  | changed     | verified     |
  | `src/orders/domain/value-objects/money.value-object.ts`  | unchanged   | not verified |
  | `src/orders/domain/value-objects/money.value-object.ts`  | absent      | not verified |
  | `S29/spelled-names`                                      | absent      | verified     |
  | `domain/schemas`                                         | absent      | verified     |
  | `spikes/`                                                | absent      | verified     |
  | `.html`                                                  | absent      | verified     |

### Requirement: The command's own tests are generated from its specs as changes in implementation leave them

`@by:person`

In the repository the command is developed in, generation SHALL write the tests of each spec as that spec will stand once the changes in implementation are archived, so that a delta spec of a change being built has its tests without being copied into the consolidated specs. A change in implementation SHALL contribute only the delta specs proved by its phases up to the one it is building, so that a delta spec a later phase proves waits for that phase. A change that is ready but whose implementation has not started SHALL NOT change the generated tests.

#### Scenario Outline: a `<readiness>` change adding `<added>` scenario(s) to `<spec>` leaves `<generated>` generated for it

- **GIVEN** the command's repository with `<standing>` scenario(s) in the spec `<spec>` <!-- repositorySpecWithScenarios -->
- **AND** a `<readiness>` change whose delta adds `<added>` scenario(s) to `<spec>` <!-- changeAddingScenarios -->
- **WHEN** the tests are generated <!-- generateTests -->
- **THEN** `<generated>` scenario(s) are generated for `<spec>` <!-- scenariosGeneratedFor -->

##### Examples:

  | standing | readiness                                      | added | spec        | generated |
  | -------- | ---------------------------------------------- | ----- | ----------- | --------- |
  | 2        | in implementation                              | 1     | flow/verify | 3         |
  | 2        | in implementation, its delta proved by a later phase | 1     | flow/verify | 2         |
  | 2        | ready, not started                             | 1     | flow/verify | 2         |
  | 2        | not ready                                      | 1     | flow/verify | 2         |
