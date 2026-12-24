# factory/standardization/move-archive Specification

## Purpose
Moving the changes a project archived in its folder to GitHub, so a project that chose GitHub keeps in the repository only what stands.

## Requirements

### Requirement: The archive of the folder moves to GitHub

`@by:person` [`@origin:2026-12-08-archive-lives-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/339)

In a project whose artifacts live in GitHub, moving the archive SHALL write each archived change of the folder, the oldest first, as a closed plan marked as archived, with its phases closed too, and SHALL then remove it from the folder. In a project whose artifacts live in the local folder it SHALL move nothing and say so.

#### Scenario Outline: with artifacts in `<place>`, moving `<archived>` leaves `<plans>` closed plan(s) and `<left>` in the folder

- **GIVEN** a project whose artifacts live in `<place>` <!-- artifactsLiveIn -->
- **AND** the archived changes `<archived>` in its folder <!-- archivedInFolder -->
- **WHEN** its archive is moved <!-- moveArchive -->
- **THEN** there are `<plans>` closed plan(s) marked as archived <!-- closedArchivedPlans -->
- **AND** the folder holds `<left>` <!-- folderHolds -->

##### Examples:

  | place            | archived                                      | plans | left                                          |
  | ---------------- | --------------------------------------------- | ----- | --------------------------------------------- |
  | GitHub           | 2026-11-20-add-money, 2026-12-01-add-orders   | 2     | none                                          |
  | GitHub           | none                                          | 0     | none                                          |
  | the local folder | 2026-11-20-add-money, 2026-12-01-add-orders   | 0     | 2026-11-20-add-money, 2026-12-01-add-orders   |

### Requirement: What stands links the plan that last wrote it

`@by:person` [`@origin:2026-12-08-archive-lives-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/339)

Moving an archived change SHALL link its issue from each consolidated decision and procedure whose origin it is, and from each standing requirement it was the last to add, rewrite or rename.

#### Scenario Outline: a `<kind>` written by `<writers>` links the plan of `<linked>`

- **GIVEN** a standing `<kind>` written by the archived changes `<writers>` <!-- standingWrittenBy -->
- **WHEN** its archive is moved <!-- moveArchive -->
- **THEN** it has the origin `<linked>` and links its plan <!-- standingLinks -->

##### Examples:

  | kind        | writers                                      | linked                |
  | ----------- | -------------------------------------------- | --------------------- |
  | decision    | 2026-11-20-add-money                         | 2026-11-20-add-money  |
  | procedure   | 2026-11-20-add-money                         | 2026-11-20-add-money  |
  | requirement | 2026-11-20-add-money                         | 2026-11-20-add-money  |
  | requirement | 2026-11-20-add-money, 2026-12-01-add-orders  | 2026-12-01-add-orders |

### Requirement: A change that cannot move stays in the folder

`@by:agent` [`@origin:2026-12-08-archive-lives-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/339)

A change whose issues would not give its files back, whose text does not fit in an issue, or that holds a file in no commit SHALL stay in the folder with the reason, and the others SHALL move. Moving again SHALL go on with what is left and SHALL create no second plan for a change.

#### Scenario Outline: when `<failing>` fails because `<reason>`, `<moved>` move(s) and moving again leaves `<plans>` plan(s)

- **GIVEN** the archived changes `<archived>` in its folder <!-- archivedInFolder -->
- **AND** `<failing>` cannot move because `<reason>` <!-- cannotMoveBecause -->
- **WHEN** its archive is moved <!-- moveArchive -->
- **THEN** `<moved>` moved and `<failing>` is left because `<reason>` <!-- movedAndLeft -->
- **AND** once that is solved, moving again leaves `<plans>` plan(s) and an empty folder <!-- movingAgainLeaves -->

##### Examples:

  | archived                                    | failing               | reason                    | moved                 | plans |
  | ------------------------------------------- | --------------------- | ------------------------- | --------------------- | ----- |
  | 2026-11-20-add-money, 2026-12-01-add-orders | 2026-11-20-add-money  | GitHub does not answer    | 2026-12-01-add-orders | 2     |
  | 2026-11-20-add-money, 2026-12-01-add-orders | 2026-12-01-add-orders | a file is in no commit    | 2026-11-20-add-money  | 2     |
