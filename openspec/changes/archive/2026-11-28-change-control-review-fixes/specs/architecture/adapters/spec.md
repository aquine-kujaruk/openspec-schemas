## ADDED Requirements

### Requirement: adapter-interface-paired · adapters implement every adapter interface

`@by:person`

Every file `infrastructure/adapter-interfaces/<name>.adapter-interface.ts` SHALL export `interface <Name>AdapterInterface`, and at least one file of the same module's `infrastructure/adapters` whose name ends with `<name>.adapter.ts` SHALL implement it: the adapter interface states the methods the system needs from a resource, in the system's own types, and each backend of that resource is an adapter behind it.

#### Scenario Outline: `<example>` breaks adapter-interface-paired

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example             | rule               |
  | ------------------- | ------------------ |
  | adapter-interface-without-adapter | adapter-interface-paired |
  | adapter-interface-exports-class   | adapter-interface-paired |

### Requirement: adapter-implements-interface · resource adapters implement an adapter interface

`@by:person`

Every class exported by a file in a module's `infrastructure/adapters` SHALL declare `implements <Name>AdapterInterface` for an adapter interface of the same module, except in `shared`, whose adapters are the bases the resource adapters compose.

#### Scenario Outline: `<example>` breaks adapter-implements-interface

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                     | rule                   |
  | --------------------------- | ---------------------- |
  | adapter-without-interface         | adapter-implements-interface |
  | implements-other-module-interface | adapter-implements-interface |

## REMOVED Requirements

### Requirement: acl-adapter-paired · adapters implement every anti-corruption layer

**Reason**: the anti-corruption layer is called adapter interface (decision `adapter-interface-names-the-contract`).

**Migration**: the requirement continues under its new name, in ADDED above.

### Requirement: adapter-implements-acl · resource adapters implement an anti-corruption layer

**Reason**: the anti-corruption layer is called adapter interface (decision `adapter-interface-names-the-contract`).

**Migration**: the requirement continues under its new name, in ADDED above.
