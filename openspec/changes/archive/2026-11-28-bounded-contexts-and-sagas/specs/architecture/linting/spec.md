## MODIFIED Requirements

### Requirement: The architecture pipeline fails on any violation

`@by:person`

`factory line check` SHALL run every architecture rule over the product and exit non-zero when any rule is broken, and zero when none is.

#### Scenario: A clean product

- **WHEN** no file in `src` or `test/acceptance` breaks a rule
- **THEN** `factory line check` exits with status 0

#### Scenario: One violation anywhere

- **WHEN** one file in `src` breaks one rule
- **THEN** `factory line check` exits with a non-zero status and the output names the file and the rule

### Requirement: A layer can be checked alone

`@by:person`

`factory line check --layer <layer> [--module <module>]` SHALL run only the rules of that layer, optionally restricted to one module, so a layer builder verifies their work without the rest of the product.

#### Scenario: Checking one layer of one module

- **WHEN** `factory line check --layer domain --module billing` runs
- **THEN** only domain rules are evaluated and only files under `src/billing` are reported

#### Scenario: Unknown layer

- **WHEN** `factory line check --layer nothing` runs
- **THEN** the command exits with status 2 and lists the known layers

### Requirement: Linter tests are generated from the layer specs

`@by:person`

The tests that verify each rule SHALL be generated from `openspec/specs/architecture/<layer>/spec.md`. Every requirement's scenarios become test cases over the cases of the layer's example file, and each case is checked against the findings recorded inside it. `factory gauge make --check` SHALL fail when the generated tests are older than the specs. In a project, which holds no layer specs, `factory gauge make` SHALL generate only the acceptance tests of its product specs.

#### Scenario: A rule gains a counterexample in its spec

- **WHEN** a new Examples row `<case> | <rule-slug>` is added to a layer spec and `factory gauge make` runs
- **THEN** a test case named after that row exists and fails until the case `### <case>` under `## <rule-slug>` exists in `<layer>.examples.md` and its `expect` block records at least one file

#### Scenario: Stale generated tests

- **WHEN** a layer spec changes and the tests are not regenerated
- **THEN** `factory gauge make --check` exits non-zero naming the stale file

### Requirement: Files that carry markup are checked like any other source file

`@by:person`

`factory line check` SHALL run the rules over every source file of the product, the ones that carry markup included, and SHALL report a rule broken in one of them as it reports any other.

#### Scenario Outline: the rule `<rule>` broken in `<file>` is reported

- **GIVEN** a product whose file `<file>` breaks the rule `<rule>` <!-- productFileBreaksRule -->
- **WHEN** `factory line check` runs <!-- checkRuns -->
- **THEN** the output names `<file>` and `<rule>` <!-- outputNamesFileAndRule -->

##### Examples:

  | file                                           | rule           |
  | ---------------------------------------------- | -------------- |
  | src/billing/domain/entities/invoice.entity.ts  | no-environment |
  | src/billing/domain/entities/invoice.entity.tsx | no-environment |
