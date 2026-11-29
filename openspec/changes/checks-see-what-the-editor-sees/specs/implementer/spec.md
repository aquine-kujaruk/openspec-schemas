## ADDED Requirements

### Requirement: Duplication counts code with the same shape

`@by:person`

`duplication-below-threshold` SHALL detect structural clones, where names and literals differ but the code has the same shape, and SHALL fail when more than 2 % of the product's lines are duplicated.

#### Scenario Outline: `<duplication>` makes `duplication-below-threshold` `<result>`

- **GIVEN** a product where `<duplication>` <!-- productWithDuplication -->
- **WHEN** the whole-product checks run <!-- wholeProductChecksRun -->
- **THEN** `duplication-below-threshold` is `<result>` <!-- duplicationCheckResult -->

##### Examples:

  | duplication                                                           | result |
  | --------------------------------------------------------------------- | ------ |
  | two controllers repeat the same 12-line wiring with different names   | broken |
  | nothing is repeated                                                   | kept   |

### Requirement: The check sees every error the editor shows

`@by:person`

`pnpm run check` SHALL type-check with the TypeScript version the project pins for its editor, and with the same configuration. An error the editor shows on a file of the product SHALL make the check fail.

#### Scenario Outline: a type error the editor shows in `<file>` makes the check `<result>`

- **GIVEN** a product whose `<file>` has a type error the editor shows <!-- editorShowsTypeError -->
- **WHEN** the product's check runs <!-- productCheckRuns -->
- **THEN** the check is `<result>` <!-- checkResult -->

##### Examples:

  | file                                             | result |
  | ------------------------------------------------ | ------ |
  | src/orders/framework/orders.composition.ts       | failed |
