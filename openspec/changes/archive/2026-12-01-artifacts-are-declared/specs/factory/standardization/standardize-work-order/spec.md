## MODIFIED Requirements

### Requirement: Only a verified change is archived

`@by:person`

Archiving SHALL move a change to the archive only when its metadata records it verified on the current code: the digest verify recorded in `x-verified` is the digest of the code now. A change with no recorded verification, or whose code changed since it was verified, SHALL stay active.

#### Scenario Outline: `<change>` with evidence `<verdict>` is `<place>`

- **GIVEN** an active change `<change>` whose evidence is `<verdict>` <!-- activeChangeEvidence -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the change `<change>` is `<place>` <!-- changePlace -->

##### Examples:

  | change     | verdict                          | date       | place        |
  | ---------- | -------------------------------- | ---------- | ------------ |
  | add-orders | verified                         | 2026-11-20 | archived     |
  | add-orders | not verified                     | 2026-11-20 | still active |
  | add-orders | absent                           | 2026-11-20 | still active |
  | add-orders | verified before the code changed | 2026-11-20 | still active |
