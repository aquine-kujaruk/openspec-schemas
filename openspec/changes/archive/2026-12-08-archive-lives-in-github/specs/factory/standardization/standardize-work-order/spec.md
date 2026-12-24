## MODIFIED Requirements

### Requirement: Every consolidated block names the change that last wrote it

`@by:person`

Archiving SHALL stamp each consolidated decision, procedure and requirement it adds, rewrites or renames with its origin: the name under which the change was archived. When the change lives in GitHub, the origin SHALL link the issue of its plan. Nothing else SHALL write an origin.

#### Scenario Outline: `<slug>` written by `<change>` on `<date>` has the origin `<origin>`

- **GIVEN** the consolidated decisions `<before>` <!-- consolidatedDecisionsBefore -->
- **AND** a verified change `<change>` whose plan has the decision block `<slug>` tagged `<tag>` <!-- verifiedChangeDecisionTagged -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the consolidated decision `<slug>` has the origin `<origin>` <!-- consolidatedDecisionOrigin -->

##### Examples:

  | before         | change     | slug           | tag                      | date       | origin                |
  | -------------- | ---------- | -------------- | ------------------------ | ---------- | --------------------- |
  | none           | add-orders | money-in-cents | @adds                    | 2026-11-20 | 2026-11-20-add-orders |
  | money-in-cents | tune-money | money-in-cents | @modifies:money-in-cents | 2026-12-01 | 2026-12-01-tune-money |

#### Scenario Outline: a `<kind>` written by a change that lives in `<place>` has an origin that links `<link>`

- **GIVEN** a verified change `<change>` that lives in `<place>` and adds a `<kind>` <!-- verifiedChangeLivingInAdds -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** that `<kind>` has the origin `<origin>` and links `<link>` <!-- originLinks -->

##### Examples:

  | place            | change     | kind        | date       | origin                | link         |
  | ---------------- | ---------- | ----------- | ---------- | --------------------- | ------------ |
  | GitHub           | add-orders | decision    | 2026-12-08 | 2026-12-08-add-orders | the issue 46 |
  | GitHub           | add-orders | procedure   | 2026-12-08 | 2026-12-08-add-orders | the issue 46 |
  | GitHub           | add-orders | requirement | 2026-12-08 | 2026-12-08-add-orders | the issue 46 |
  | the local folder | add-orders | requirement | 2026-12-08 | 2026-12-08-add-orders | nothing      |

#### Scenario Outline: a requirement the change `<operation>` has the origin `<origin>`

- **GIVEN** a standing requirement written by `2026-11-20-add-money` <!-- standingRequirement -->
- **AND** a verified change `<change>` that `<operation>` it <!-- verifiedChangeOnRequirement -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the standing requirement has the origin `<origin>` <!-- requirementOrigin -->

##### Examples:

  | operation | change     | date       | origin                |
  | --------- | ---------- | ---------- | --------------------- |
  | modifies  | add-orders | 2026-12-08 | 2026-12-08-add-orders |
  | renames   | add-orders | 2026-12-08 | 2026-12-08-add-orders |
  | leaves    | add-orders | 2026-12-08 | 2026-11-20-add-money  |

## ADDED Requirements

### Requirement: A change of GitHub is archived in GitHub

`@by:person`

Archiving a change that lives in GitHub SHALL mark its issue as archived, with the name it was archived under, and SHALL leave in the repository only what stands: its merged specs, its decisions and its procedures. Its issues SHALL give back the plan, the delta specs and the records exactly before any file is removed, and a file an issue cannot hold SHALL be linked at the commit that holds it. When one of them is in no commit, or the issues do not give the files back, the change SHALL stay active with its files. A change that lives in the local folder SHALL be kept in the archive of the repository.

#### Scenario Outline: archiving a change that lives in `<place>` with `<state>` leaves it `<outcome>` and its files `<files>`

- **GIVEN** a verified change `<change>` that lives in `<place>` with `<state>` <!-- verifiedChangeWithState -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** it is `<outcome>` and its files are `<files>` <!-- changeAndFilesAre -->

##### Examples:

  | place            | change     | state                               | date       | outcome      | files                         |
  | ---------------- | ---------- | ----------------------------------- | ---------- | ------------ | ----------------------------- |
  | GitHub           | add-orders | every spike in a commit             | 2026-12-08 | archived     | only in GitHub                |
  | GitHub           | add-orders | a spike in no commit                | 2026-12-08 | still active | where they were               |
  | GitHub           | add-orders | issues that give back another text  | 2026-12-08 | still active | where they were               |
  | the local folder | add-orders | every spike in a commit             | 2026-12-08 | archived     | in the repository's archive   |
