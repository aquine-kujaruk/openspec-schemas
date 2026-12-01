## MODIFIED Requirements

### Requirement: Every task belongs to one workstream of the schema

`@by:person`

Every checkbox in a plan is a task, and every task SHALL sit inside a phase. A task MAY name a workstream, and SHALL name one only when it writes product code inside it. When the change's schema has workstreams, a task that names one SHALL name one of them; when the schema has none, no task SHALL name a workstream. Validation SHALL report the change as not ready when a task sits outside a phase, names a workstream the schema does not have, or names any in a schema that has none.

#### Scenario Outline: a task naming `<workstream>` placed `<placement>` makes the change `<readiness>`

- **GIVEN** a change whose schema has the workstreams `<workstreams>` <!-- schemaWorkstreams -->
- **AND** its plan has a task naming the workstream `<workstream>` placed `<placement>` <!-- taskNamingWorkstreamPlaced -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | workstreams                                                  | workstream | placement       | readiness |
  | ------------------------------------------------------------ | ---------- | --------------- | --------- |
  | app-domain, infrastructure, adapters, modules, cli-framework | app-domain | inside a phase  | ready     |
  | app-domain, infrastructure, adapters, modules, cli-framework | react-ui   | inside a phase  | not ready |
  | app-domain, infrastructure, adapters, modules, cli-framework | app-domain | outside a phase | not ready |
  | app-domain, infrastructure, adapters, modules, cli-framework | none       | inside a phase  | ready     |
  | none                                                         | none       | inside a phase  | ready     |
  | none                                                         | app-domain | inside a phase  | not ready |
  | none                                                         | none       | outside a phase | not ready |
