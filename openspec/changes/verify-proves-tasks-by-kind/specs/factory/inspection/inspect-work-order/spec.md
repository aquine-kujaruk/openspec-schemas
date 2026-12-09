## MODIFIED Requirements

### Requirement: Verify proves each ticked task by what it changes

`@by:agent`

Verify SHALL read every ticked task of the plan, the file paths it names in backticks and the command it names in backticks. A backticked name is a file path when it holds no space or placeholder and ends in a known extension, or names a folder ending in `/`. A bare extension (`.html`) or a folder that neither the base, the branch nor the diff holds is a word, not a path. A backticked name is a command when it starts with `pnpm`, `node`, `npx`, `git` or `apm`, possibly after environment assignments. Verify SHALL sort each ticked task that names a path into one of three kinds and prove it by the evidence of its kind:

- A **check** is a task tagged `@unchanged`. It SHALL be proved only when verify runs the command it names from the root of the repository and the command exits 0.
- An **artifact** is a task every path of which the branch cannot show as changed: a path git ignores, a path outside the repository, or a path that is gone when the task says it deletes or removes it. It SHALL be proved only when it names a command and verify runs it and the command exits 0.
- A **change** is any other task. It SHALL be proved only when at least one path it names differs on the branch from the base the change was opened from.

A ticked task that fails its proof SHALL make the change not verified. It SHALL be raised as feedback on the workstream the task names, or on the change when it names none, saying the kind and the evidence that is missing. Rewording a task SHALL not prove it: the reworded task is sorted and proved again like any other. The evidence SHALL list each ticked task with its kind, the paths it checked and, for a check or an artifact, the command run and its exit code.

#### Scenario Outline: a ticked task `<task>` whose paths are `<state>` and whose command `<run>` makes the change `<verdict>`

- **GIVEN** a built change whose plan has the ticked task `<task>` <!-- tickedTask -->
- **AND** on the branch, the paths it names are `<state>` <!-- namedPathsState -->
- **AND** the command it names `<run>` <!-- namedCommandRun -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | task                                                                                        | state                             | run                | verdict      |
  | ------------------------------------------------------------------------------------------- | --------------------------------- | ------------------ | ------------ |
  | write `MoneyValueObject` in `src/orders/money.value-object.ts`                              | changed                           | is not named       | verified     |
  | write `MoneyValueObject` in `src/orders/money.value-object.ts`                              | unchanged                         | is not named       | not verified |
  | write `MoneyValueObject` in `src/orders/money.value-object.ts`                              | absent                            | is not named       | not verified |
  | write `src/mcp/router.ts` following `src/api/router.ts`                                     | the first changed, the second not | is not named       | verified     |
  | write `src/mcp/router.ts` following `src/api/router.ts`                                     | both unchanged                    | is not named       | not verified |
  | delete `src/desk/system-map.stub.ts` and run `pnpm vitest run test/desk`                    | gone, never in the base           | exits 0            | verified     |
  | delete `src/desk/system-map.stub.ts`, which nothing reads                                   | gone, never in the base           | is not named       | not verified |
  | delete `src/desk/system-map.stub.ts` and run `pnpm vitest run test/desk`                    | still present                     | exits 0            | not verified |
  | confirm `.vercel/output/config.json` holds the redirect with `pnpm build:cloud`             | ignored by git                    | exits 0            | verified     |
  | confirm `.vercel/output/config.json` holds the redirect                                     | ignored by git                    | is not named       | not verified |
  | add the plugin to `~/.claude/settings.json` and run `node scripts/plugin-check.mjs`         | outside the repository            | exits 1            | not verified |
  | check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged                | unchanged                         | exits 0            | verified     |
  | check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged                | unchanged                         | exits 1            | not verified |
  | follow `S29/spelled-names`                                                                  | absent                            | is not named       | verified     |
  | write the page under `spikes/`                                                              | absent                            | is not named       | verified     |
