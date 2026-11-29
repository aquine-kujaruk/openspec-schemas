## ADDED Requirements

### Requirement: review-reads-row-kinds · the review treats a row by the kind it declares, never by its id

`@by:person`

A rubric row MAY declare a kind in its `Kind` column: `entity-schema` (asked only of a schema that defines an entity, which the row's checklist or the core's layout names), `inventory` (judged across a context's files, reporting a context with a domain and no entity), or `ownership` (its warning proposes a domain object of the context to own the logic). The review SHALL apply each behaviour to every row of that kind, whatever its id, and SHALL treat a row with no kind as a plain per-file question. Which folder holds the domain and which suffix marks an entity SHALL be read from the core the product is built with, not from the review.

#### Scenario Outline: a row `<id>` of kind `<kind>` is treated as `<treatment>`

- **GIVEN** a rubric row `<id>` declaring the kind `<kind>` <!-- rubricRowOfKind -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** the row is treated as `<treatment>` <!-- rowTreatedAs -->

##### Examples:

  | id  | kind          | treatment                                          |
  | --- | ------------- | -------------------------------------------------- |
  | X01 | inventory     | an inventory of contexts without an entity         |
  | X02 | entity-schema | a question asked only of entity schemas            |
  | X03 | ownership     | a warning that proposes an owning domain object    |
  | X04 | none          | a plain per-file question                          |
