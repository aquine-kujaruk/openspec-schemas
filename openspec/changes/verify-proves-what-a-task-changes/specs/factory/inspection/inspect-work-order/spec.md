## ADDED Requirements

### Requirement: Verify proves each ticked task by what it changes

`@by:agent`

Verify SHALL read every ticked task of the plan and the file paths it names in backticks. A backticked name is a file path when it holds no space or placeholder and ends in a known extension, or names a folder ending in `/`. A bare extension (`.html`) or a folder that neither the base, the branch nor the diff holds is a word, not a path. A ticked task SHALL be proved when at least one path it names differs on the branch from the base the change was opened from. It SHALL also be proved when every path it names is one the branch cannot show as changed:

- a path git ignores;
- a path outside the repository;
- a path that is gone when the task says it deletes or removes it.

A ticked task tagged `@unchanged` SHALL be proved without any path changing. Any other ticked task SHALL make the change not verified. It SHALL be raised as feedback on the workstream the task names, or on the change when it names none. The evidence SHALL list each ticked task with the paths it checked.

#### Scenario Outline: a ticked task `<task>` whose paths are `<state>` makes the change `<verdict>`

- **GIVEN** a built change whose plan has the ticked task `<task>` <!-- tickedTask -->
- **AND** on the branch, the paths it names are `<state>` <!-- namedPathsState -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | task                                                                         | state                              | verdict      |
  | ---------------------------------------------------------------------------- | ---------------------------------- | ------------ |
  | write `MoneyValueObject` in `src/orders/money.value-object.ts`               | changed                            | verified     |
  | write `MoneyValueObject` in `src/orders/money.value-object.ts`               | unchanged                          | not verified |
  | write `MoneyValueObject` in `src/orders/money.value-object.ts`               | absent                             | not verified |
  | write `src/mcp/router.ts` following `src/api/router.ts`                      | the first changed, the second not  | verified     |
  | write `src/mcp/router.ts` following `src/api/router.ts`                      | both unchanged                     | not verified |
  | delete `src/desk/system-map.stub.ts`, which nothing reads                    | gone, never in the base            | verified     |
  | delete `src/desk/system-map.stub.ts`, which nothing reads                    | still present                      | not verified |
  | confirm `.vercel/output/config.json` holds the redirect                      | ignored by git                     | verified     |
  | add the plugin to `~/.claude/settings.json`                                  | outside the repository             | verified     |
  | check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged | unchanged                          | verified     |
  | follow `S29/spelled-names`                                                   | absent                             | verified     |
  | write the page under `spikes/`                                               | absent                             | verified     |
