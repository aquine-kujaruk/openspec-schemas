## ADDED Requirements

### Requirement: The plan's issue is found by the modules its specs belong to

`@by:person`

The issue of a plan SHALL be marked with the module of each delta spec it holds, which is the path of the spec without its use case. It SHALL carry one mark per module, exactly while the change has a delta spec of it. A spec that belongs to no module SHALL add no mark.

#### Scenario Outline: a change with the specs `<specs>` is marked `<marks>`

- **GIVEN** the change `<change>` whose delta specs are `<before>` is published <!-- publishedWithSpecs -->
- **AND** since then its delta specs are `<specs>` <!-- specsSince -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** its issue is marked with the modules `<marks>` <!-- issueMarkedWithModules -->

##### Examples:

  | change     | before               | specs                                       | marks                       |
  | ---------- | -------------------- | ------------------------------------------- | --------------------------- |
  | add-orders | api/orders/get-order | api/orders/get-order                        | spec:api/orders             |
  | add-orders | api/orders/get-order | api/orders/get-order, api/orders/list-orders | spec:api/orders            |
  | add-orders | api/orders/get-order | api/orders/get-order, web/orders/read-orders | spec:api/orders, spec:web/orders |
  | add-orders | api/orders/get-order | api/refunds/ask-refund                      | spec:api/refunds            |
  | add-orders | api/orders/get-order | glossary                                    | none                        |

### Requirement: A published delta spec links the standing spec it goes to

`@by:person`

Each delta spec in an issue SHALL be shown under its whole path, which names its product, its module and its use case, and SHALL link the standing spec of that path.

#### Scenario Outline: the delta spec `<spec>` links `<standing>`

- **GIVEN** the change `<change>` has `<phases>` phase(s) and the first one proves `<spec>` <!-- changeWithPhases -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** the delta spec `<spec>` is shown under its path and links `<standing>` <!-- specLinksStanding -->

##### Examples:

  | change     | phases | spec                   | standing                                    |
  | ---------- | ------ | ---------------------- | ------------------------------------------- |
  | add-orders | 2      | api/orders/list-orders | openspec/specs/api/orders/list-orders/spec.md |
  | add-orders | 0      | orders/list-orders     | openspec/specs/orders/list-orders/spec.md   |
