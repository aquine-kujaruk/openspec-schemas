# factory/planning/make-reading-copies Specification

## Purpose
Reading a change's artifacts and the consolidated trees in the person's language: the project or the person names a language, and every artifact shown to the person gets a translated copy outside the repository, while the repository stays in English.

## Requirements

### Requirement: An artifact to show gets a reading copy outside the repository

`@by:person` [`@origin:2026-12-26-plan-copies-by-piece`](https://github.com/aquine-kujaruk/openspec-schemas/issues/447)

Asked where to read artifacts of `openspec/` while a language is configured, the command SHALL name, for each one, a copy in that language under the system's temporary folder, and SHALL report it stale when it is missing or the artifact changed since the copy was written, and fresh otherwise. It SHALL never name a copy inside the repository. The plan of a change is the one artifact it names in several copies, one per piece.

#### Scenario Outline: the reading copy of `<artifact>`, `<state>`, is reported `<freshness>`

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** the artifact `<artifact>`, whose copy is `<state>` <!-- artifactWithCopy -->
- **WHEN** the reading copies of `<artifact>` are asked for <!-- askReadingCopies -->
- **THEN** the command names `<copy>` <!-- commandNamesCopy -->
- **AND** the copy is reported `<freshness>` <!-- copyReported -->

##### Examples:

  | artifact                            | state                               | freshness | project | person | copy                                |
  | ----------------------------------- | ----------------------------------- | --------- | ------- | ------ | ----------------------------------- |
  | openspec/changes/add-orders/plan.md | missing                             | stale     | es      | none   | a copy in es outside the repository |
  | openspec/changes/add-orders/plan.md | written after the artifact          | fresh     | es      | none   | a copy in es outside the repository |
  | openspec/changes/add-orders/plan.md | written before the artifact changed | stale     | es      | none   | a copy in es outside the repository |
  | openspec/adr/product/money.md       | missing                             | stale     | es      | none   | a copy in es outside the repository |

### Requirement: The person's language overrides the project's

`@by:agent`

The language the person's environment names SHALL override the one the project configures. With no language from either, or with English, the command SHALL name no copy, so the artifacts are shown as they are.

#### Scenario Outline: the language `<project>` of the project and `<person>` of the person names `<copy>`

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** the artifact `<artifact>`, whose copy is `<state>` <!-- artifactWithCopy -->
- **WHEN** the reading copies of `<artifact>` are asked for <!-- askReadingCopies -->
- **THEN** the command names `<copy>` <!-- commandNamesCopy -->

##### Examples:

  | project | person | copy                                | state   | artifact                           |
  | ------- | ------ | ----------------------------------- | ------- | ---------------------------------- |
  | es      | none   | a copy in es outside the repository | missing | openspec/specs/orders/list/spec.md |
  | none    | pt     | a copy in pt outside the repository | missing | openspec/specs/orders/list/spec.md |
  | es      | pt     | a copy in pt outside the repository | missing | openspec/specs/orders/list/spec.md |
  | none    | none   | no copy                             | missing | openspec/specs/orders/list/spec.md |
  | en      | none   | no copy                             | missing | openspec/specs/orders/list/spec.md |

### Requirement: Only what the specification tool keeps gets a reading copy

`@by:agent`

The command SHALL name reading copies only for files under `openspec/`, and SHALL exit with status 1, naming the file, when asked for any other.

#### Scenario Outline: asking a reading copy of `<artifact>` exits with `<status>`

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** the artifact `<artifact>`, whose copy is `<state>` <!-- artifactWithCopy -->
- **WHEN** the reading copies of `<artifact>` are asked for <!-- askReadingCopies -->
- **THEN** the command exits with status `<status>` <!-- readingExitStatus -->

##### Examples:

  | artifact                            | status | project | person | state   |
  | ----------------------------------- | ------ | ------- | ------ | ------- |
  | openspec/changes/add-orders/plan.md | 0      | es      | none   | missing |
  | src/orders/order.ts                 | 1      | es      | none   | missing |
  | README.md                           | 1      | es      | none   | missing |

### Requirement: A spike with no text is shown as it is

`@by:person` [`@origin:2026-11-30-decisions-are-multimodal`](https://github.com/aquine-kujaruk/openspec-schemas/issues/247)

Asked where to read a spike while a language is configured, the command SHALL name a reading copy for a spike that holds text (an HTML page), and SHALL name the spike itself, reported `as is`, for an image, an audio or a video, which carry no text to translate.

#### Scenario Outline: the spike `<artifact>` is read through `<copy>`

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** the artifact `<artifact>`, whose copy is `<state>` <!-- artifactWithCopy -->
- **WHEN** the reading copies of `<artifact>` are asked for <!-- askReadingCopies -->
- **THEN** the command names `<copy>` <!-- commandNamesCopy -->

##### Examples:

  | artifact                                        | copy                                | project | person | state   |
  | ----------------------------------------------- | ----------------------------------- | ------- | ------ | ------- |
  | openspec/changes/add-orders/spikes/orders.html  | a copy in es outside the repository | es      | none   | missing |
  | openspec/changes/add-orders/spikes/success.mp3  | the artifact as it is               | es      | none   | missing |
  | openspec/changes/add-orders/spikes/orders.png   | the artifact as it is               | es      | none   | missing |
  | openspec/changes/add-orders/spikes/walkthrough.mp4 | the artifact as it is            | es      | none   | missing |

### Requirement: The plan of a change is read in the pieces its issues have

`@by:person` [`@origin:2026-12-26-phases-hold-what-they-use`](https://github.com/aquine-kujaruk/openspec-schemas/issues/471)

Asked where to read the plan of a change while a language is configured, the command SHALL name one copy for what the plan says outside its phases, one for each of its phases and one for each delta spec the change holds, each once. It SHALL write what each piece of the plan says, in English and outside the repository, and SHALL name that text as what its copy translates. The text of the plan's own piece SHALL link each phase and each delta spec at its copy, right after what the plan says before its first section. The plan of a change SHALL be the file `plan.md` of an open change or of one archived in the folder, and the cut SHALL be the one publishing makes, so that a line that looks like a phase inside a code block starts none.

#### Scenario Outline: the plan of a change with `<phases>` phase(s) and `<specs>` delta spec(s) is read in `<copies>` copy(ies)

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** a change `<place>` whose plan has `<phases>` phase(s) and which holds `<specs>` delta spec(s) <!-- changeWithPlan -->
- **WHEN** the reading copies of its plan are asked for <!-- askPlanCopies -->
- **THEN** the command names `<copies>` copy(ies), every one outside the repository <!-- commandNamesCopies -->
- **AND** the plan's own piece links `<links>` of them <!-- planPieceLinks -->

##### Examples:

  | place                  | phases | specs | copies | links | project | person |
  | ---------------------- | ------ | ----- | ------ | ----- | ------- | ------ |
  | open                   | 0      | 0     | 1      | 0     | es      | none   |
  | open                   | 1      | 0     | 2      | 1     | es      | none   |
  | open                   | 3      | 2     | 6      | 5     | es      | none   |
  | open                   | 10     | 14    | 25     | 24    | es      | none   |
  | archived in the folder | 2      | 1     | 4      | 3     | es      | none   |
  | open                   | 3      | 2     | 6      | 5     | es      | pt     |
  | open                   | 3      | 2     | 0      | 0     | none    | none   |
  | open                   | 3      | 2     | 0      | 0     | en      | none   |

#### Scenario Outline: a plan whose text holds `<text>` is cut into `<copies>` copy(ies)

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** a change whose plan holds `<text>` <!-- changeWithPlanText -->
- **WHEN** the reading copies of its plan are asked for <!-- askPlanCopies -->
- **THEN** the command names `<copies>` copy(ies), every one outside the repository <!-- commandNamesCopies -->

##### Examples:

  | text                                                      | copies | project | person |
  | --------------------------------------------------------- | ------ | ------- | ------ |
  | two phases, the first with a phase heading in a code block | 3      | es      | none   |
  | two phases and a Feedback section after them               | 3      | es      | none   |
  | no Phases section                                          | 1      | es      | none   |

#### Scenario Outline: asking for `<asked>` names `<copies>` copy(ies)

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** a change `<place>` whose plan has `<phases>` phase(s) and which holds `<specs>` delta spec(s) <!-- changeWithPlan -->
- **WHEN** the reading copies of `<asked>` are asked for <!-- askCopiesOf -->
- **THEN** the command names `<copies>` copy(ies), every one outside the repository <!-- commandNamesCopies -->

##### Examples:

  | asked                                | copies | place | phases | specs | project | person |
  | ------------------------------------ | ------ | ----- | ------ | ----- | ------- | ------ |
  | the plan                             | 5      | open  | 2      | 2     | es      | none   |
  | the plan and each of its delta specs | 5      | open  | 2      | 2     | es      | none   |
  | the plan, twice                      | 5      | open  | 2      | 2     | es      | none   |
  | one of its delta specs               | 1      | open  | 2      | 2     | es      | none   |

### Requirement: Each piece of a plan is stale or fresh on its own

`@by:person` [`@origin:2026-12-26-plan-copies-by-piece`](https://github.com/aquine-kujaruk/openspec-schemas/issues/447)

The command SHALL report a piece of a plan stale when its copy is missing or what the piece says changed since the copy was written, and fresh otherwise, whatever happened to the other pieces. Told that the copies are written, it SHALL record every piece whose copy is in place, and SHALL exit with status 1, naming the copy, when one is missing.

#### Scenario Outline: after `<edit>`, `<stale>` of the copies of a plan are stale

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** a change `<place>` whose plan has `<phases>` phase(s) and which holds `<specs>` delta spec(s) <!-- changeWithPlan -->
- **AND** every copy of its plan is written <!-- everyPlanCopyWritten -->
- **AND** `<edit>` <!-- planEdited -->
- **WHEN** the reading copies of its plan are asked for <!-- askPlanCopies -->
- **THEN** `<stale>` copy(ies) are reported stale <!-- staleCopies -->

##### Examples:

  | edit                                | stale | place | phases | specs | project | person |
  | ----------------------------------- | ----- | ----- | ------ | ----- | ------- | ------ |
  | nothing changes                     | 0     | open  | 3      | 2     | es      | none   |
  | the second phase gains a task       | 1     | open  | 3      | 2     | es      | none   |
  | the plan's first paragraph changes  | 1     | open  | 3      | 2     | es      | none   |
  | one delta spec gains a scenario     | 1     | open  | 3      | 2     | es      | none   |
  | the first phase takes another title | 2     | open  | 3      | 2     | es      | none   |
  | a fourth phase is added             | 2     | open  | 3      | 2     | es      | none   |

#### Scenario Outline: marking the copies written with `<inPlace>` of them in place exits with `<status>`

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** a change `<place>` whose plan has `<phases>` phase(s) and which holds `<specs>` delta spec(s) <!-- changeWithPlan -->
- **AND** `<inPlace>` of the copies of its plan are in place <!-- planCopiesInPlace -->
- **WHEN** the copies of its plan are told written <!-- tellPlanCopiesWritten -->
- **THEN** the command exits with status `<status>` <!-- readingExitStatus -->

##### Examples:

  | inPlace | status | place | phases | specs | project | person |
  | ------- | ------ | ----- | ------ | ----- | ------- | ------ |
  | 4       | 0      | open  | 2      | 1     | es      | none   |
  | 3       | 1      | open  | 2      | 1     | es      | none   |
  | 0       | 1      | open  | 2      | 1     | es      | none   |

### Requirement: A link between the pieces of a plan opens the copy it names

`@by:person` [`@origin:2026-12-27-links-open-before-archive`](https://github.com/aquine-kujaruk/openspec-schemas/issues/489)

In the text the command writes for a piece of a plan, a link to a heading that another piece holds SHALL lead to the copy of that piece. A link to a heading the piece itself holds, a link that names nothing in the plan and what stands in a block of code SHALL stay as they were written.

#### Scenario Outline: `<link>` in `<place>` of a plan reads `<written>`

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** a change whose plan has three phases and links `<link>` in `<place>` <!-- changeWithPlanLink -->
- **WHEN** the reading copies of its plan are asked for <!-- askPlanCopies -->
- **THEN** in the text that copy translates, the link reads `<written>` <!-- pieceLinkReads -->

##### Examples:

  | link                       | place                      | written                    | project | person |
  | -------------------------- | -------------------------- | -------------------------- | ------- | ------ |
  | #phase-1-step-1            | phase 2                    | plan.phase-1.md            | es      | none   |
  | #phase-3-step-3            | the plan                   | plan.phase-3.md            | es      | none   |
  | #add-orders                | phase 2                    | plan.md                    | es      | none   |
  | plan.md#phase-1-step-1     | phase 2                    | plan.phase-1.md            | es      | none   |
  | #phase-2-step-2            | phase 2                    | #phase-2-step-2            | es      | none   |
  | #nowhere                   | phase 2                    | #nowhere                   | es      | none   |
  | https://example.com/orders | phase 2                    | https://example.com/orders | es      | none   |
  | #phase-1-step-1            | a block of code of phase 2 | #phase-1-step-1            | es      | none   |
  | #phase-1-step-1            | phase 2                    | plan.phase-1.md            | none    | pt     |

### Requirement: A picture of a plan is seen in its copies

`@by:agent` [`@origin:2026-12-27-links-open-before-archive`](https://github.com/aquine-kujaruk/openspec-schemas/issues/489)

Asked for the plan of a change while a language is configured, the command SHALL put each picture the plan embeds beside its copies, at the place the text looks for it, as the change has it at that moment. It SHALL name the copies all the same when a picture does not exist.

#### Scenario Outline: with the picture `<file>` `<state>`, reading its plan in `<project>` leaves `<placed>` beside the copies

- **GIVEN** a project whose configured language is `<project>` <!-- projectLanguage -->
- **AND** a person whose environment names the language `<person>` <!-- personLanguage -->
- **AND** a change whose plan embeds the picture `<file>`, which is `<state>` <!-- changeWithPicture -->
- **WHEN** the reading copies of its plan are asked for <!-- askPlanCopies -->
- **THEN** beside the copies there is `<placed>` <!-- pictureBesideCopies -->
- **AND** the command exits with `0` <!-- pictureReadExit -->

##### Examples:

  | file              | state                       | placed                   | project | person |
  | ----------------- | --------------------------- | ------------------------ | ------- | ------ |
  | spikes/orders.png | in the change               | the picture              | es      | none   |
  | spikes/orders.png | taken again since last read | the picture as it is now | es      | none   |
  | spikes/orders.png | missing                     | nothing                  | es      | none   |
  | spikes/orders.png | in the change               | nothing                  | none    | none   |
