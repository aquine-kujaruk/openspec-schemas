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
