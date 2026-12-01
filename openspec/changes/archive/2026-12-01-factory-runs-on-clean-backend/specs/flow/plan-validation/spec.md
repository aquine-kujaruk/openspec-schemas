## MODIFIED Requirements

### Requirement: Every task belongs to one workstream of the schema

`@by:agent`

`@by:agent`

Every checkbox in a plan is a task, and every task SHALL sit inside a phase. A task MAY name a workstream, and SHALL name one only when it writes product code inside it. When the change's schema has workstreams, a task that names one SHALL name one of them; when the schema has none, no task SHALL name a workstream. Validation SHALL report the change as not ready when a task sits outside a phase, names a workstream the schema does not have, or names any in a schema that has none.

#### Scenario Outline: a task naming `<workstream>` placed `<placement>` makes the change `<readiness>`

- **GIVEN** a change whose schema has the workstreams `<workstreams>` <!-- schemaWorkstreams -->
- **AND** its plan has a task naming the workstream `<workstream>` placed `<placement>` <!-- taskNamingWorkstreamPlaced -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | workstreams                                                  | workstream | placement       | readiness |
  | ------------------------------------------------------------ | ---------- | --------------- | --------- |
  | app-domain, infrastructure, adapters, modules, backend-framework | app-domain | inside a phase  | ready     |
  | app-domain, infrastructure, adapters, modules, backend-framework | react-ui   | inside a phase  | not ready |
  | app-domain, infrastructure, adapters, modules, backend-framework | app-domain | outside a phase | not ready |
  | app-domain, infrastructure, adapters, modules, backend-framework | none       | inside a phase  | ready     |
  | none                                                         | none       | inside a phase  | ready     |
  | none                                                         | app-domain | inside a phase  | not ready |
  | none                                                         | none       | outside a phase | not ready |

### Requirement: A change names one declared product of its schema

`@by:agent`

`@by:agent`

In a project with products, validation SHALL report a change not ready when it names no product, names a product the project does not declare, or names a product whose schema is not the change's schema. A change that names a legacy product SHALL be made with a schema that builds no product code, and validation SHALL report it not ready otherwise.

#### Scenario Outline: a `<schema>` change naming `<named>` is `<readiness>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change made with the schema `<schema>` that names the product `<named>` <!-- changeNamesProduct -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | products                                                 | schema        | named      | readiness |
  | -------------------------------------------------------- | ------------- | ---------- | --------- |
  | api with clean-backend, contracts with spec-plan             | clean-backend     | api        | ready     |
  | api with clean-backend, contracts with spec-plan             | spec-plan     | contracts  | ready     |
  | api with clean-backend, contracts with spec-plan             | spec-plan     | api        | not ready |
  | api with clean-backend, contracts with spec-plan             | clean-backend     | web        | not ready |
  | api with clean-backend, contracts with spec-plan             | clean-backend     | none       | not ready |
  | api with clean-backend, api-legacy marked legacy             | spec-plan     | api-legacy | ready     |
  | api with clean-backend, api-legacy marked legacy             | clean-backend     | api-legacy | not ready |

### Requirement: Every screen a web change lists is approved

`@by:agent`

In a change whose schema declares a spike workstream, each block under `## Screens` SHALL carry the tag `@approved`, valued with the date it was approved or with `declined` when the person declined to see it, SHALL name the page the implementation will build (`@page`), and SHALL name its spike (`@spike`), an HTML file under the change's `spikes/` folder that exists. A plan with a task of the spike workstream SHALL list at least one screen. Validation SHALL report the change as not ready, naming the screen or the tag, otherwise. A change whose schema declares no spike workstream SHALL NOT be asked for screens.

#### Scenario Outline: a `<schema>` change with a screen approved `<approved>` and `<tasks>` spike task(s) is `<readiness>`

- **GIVEN** a change made with the schema `<schema>` <!-- changeWithSchema -->
- **AND** its plan has the screen `<screen>` approved `<approved>` <!-- planScreenApproved -->
- **AND** the screen's spike `<spike>` <!-- screenSpike -->
- **AND** its plan has `<tasks>` task(s) of the spike workstream <!-- planSpikeTasks -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | schema        | screen      | approved   | spike                   | tasks | readiness |
  | ------------- | ----------- | ---------- | ----------------------- | ----- | --------- |
  | clean-react   | orders-list | 2026-11-16 | exists                  | 1     | ready     |
  | clean-react   | orders-list | declined   | exists                  | 1     | ready     |
  | clean-react   | orders-list | none       | exists                  | 1     | not ready |
  | clean-react   | orders-list | yesterday  | exists                  | 1     | not ready |
  | clean-react   | orders-list | 2026-11-16 | is named but missing    | 1     | not ready |
  | clean-react   | orders-list | 2026-11-16 | is not named            | 1     | not ready |
  | clean-react   | orders-list | 2026-11-16 | lies outside the change | 1     | not ready |
  | clean-react   | no screen   | none       | is not named            | 1     | not ready |
  | clean-react   | no screen   | none       | is not named            | 0     | ready     |
  | clean-backend | no screen   | none       | is not named            | 0     | ready     |
