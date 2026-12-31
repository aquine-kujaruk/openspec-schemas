# factory/floor/brief-stage Specification

## Purpose
Giving whoever builds one phase everything that phase needs in one text, and nothing of the rest of the change, so that it starts with the least it has to read.

## Requirements

### Requirement: A brief holds what one phase needs

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

`factory stage brief <change> <phase> [--json]` SHALL give, for the phase with that number: its text as the plan writes it; each part of another phase its text links, under the phase it comes from; the delta specs of the product it builds whose modules it touches, whole; the path of the skill of its workstream; the files of the change its text links; and the commands that check it after each task and close it.

#### Scenario Outline: the brief of `<phase>` holds `<part>`: `<held>`

- **GIVEN** a change of the products `api` and `web` with delta specs of the module `orders` in each, whose phase `web/app-domain` links one section of the phase `api/backend-framework` <!-- crossingChangeWithLinkedSection -->
- **AND** its phase `web/react-framework` has a screen that links its spike <!-- frameworkPhaseLinksSpike -->
- **WHEN** the brief of `<phase>` is asked <!-- askBrief -->
- **THEN** it holds `<part>`: `<held>` <!-- briefHolds -->

##### Examples:

  | phase               | part                                                | held |
  | ------------------- | --------------------------------------------------- | ---- |
  | web/app-domain      | its own text, as written                            | yes  |
  | web/app-domain      | the section of api/backend-framework it links       | yes  |
  | web/app-domain      | the delta spec web/orders/list-orders               | yes  |
  | web/app-domain      | the path of the skill of app-domain                 | yes  |
  | web/app-domain      | the check after each task and its closing command   | yes  |
  | web/react-framework | the path of the spike its screen links              | yes  |

#### Scenario Outline: the brief of a phase that links `<linked>` holds `<taken>`

- **GIVEN** a change of two phases whose second phase links `<linked>` <!-- secondPhaseLinks -->
- **WHEN** the brief of the second phase is asked <!-- askBriefOfSecond -->
- **THEN** it holds `<taken>` of the first phase <!-- briefTakes -->

##### Examples:

  | linked                         | taken                                              |
  | ------------------------------ | -------------------------------------------------- |
  | a section of the first phase   | that section, up to the next heading of its level  |
  | the heading of the first phase | what the first phase says before its first section |
  | a section of its own           | nothing                                            |

#### Scenario Outline: a brief asked `<how>` gives `<given>`

- **GIVEN** a change of the products `api` and `web` with delta specs of the module `orders` in each, whose phase `web/app-domain` links one section of the phase `api/backend-framework` <!-- crossingChangeWithLinkedSection -->
- **WHEN** the brief of `web/app-domain` is asked `<how>` <!-- askBriefHow -->
- **THEN** it gives `<given>` <!-- briefGives -->

##### Examples:

  | how        | given                                                                                         |
  | ---------- | --------------------------------------------------------------------------------------------- |
  | as data    | one object with phase, product, workstream, skill, text, reads, specs, files, checks, closes  |
  | to be read | one Markdown text: the phase, then what it reads, then its delta specs                        |

### Requirement: A brief leaves out the rest of the change

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

A brief SHALL NOT hold what the plan says before its phases, its open questions, its feedback, the text of another phase it does not link, a delta spec of another product, or the instructions of the project. It SHALL depend only on the files of the change.

#### Scenario Outline: the brief of `<phase>` leaves out `<part>`: `<left>`

- **GIVEN** a change of the products `api` and `web` with delta specs of the module `orders` in each, whose phase `web/app-domain` links one section of the phase `api/backend-framework` <!-- crossingChangeWithLinkedSection -->
- **WHEN** the brief of `<phase>` is asked <!-- askBrief -->
- **THEN** it leaves out `<part>`: `<left>` <!-- briefLeavesOut -->

##### Examples:

  | phase                 | part                                         | left |
  | --------------------- | -------------------------------------------- | ---- |
  | web/app-domain        | another section of api/backend-framework     | yes  |
  | web/app-domain        | the delta spec api/orders/list-orders        | yes  |
  | web/app-domain        | what the plan says before its phases         | yes  |
  | web/app-domain        | the open questions and the feedback          | yes  |
  | api/backend-framework | the text of web/app-domain, which links it   | yes  |
  | web/app-domain        | the phase started in the checkout that asks  | yes  |

### Requirement: A brief is refused for what is no phase

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:agent -->

The brief of a change the checkout does not hold, or of a number the plan does not have, SHALL be refused, naming what is missing. A phase in any state SHALL have its brief.

#### Scenario Outline: the brief of phase `<phase>` of `<change>` is `<outcome>`

- **GIVEN** a checkout that holds the change `add-orders`, of two phases, the first one closed <!-- checkoutHoldsTwoPhaseChange -->
- **WHEN** the brief of phase `<phase>` of `<change>` is asked <!-- askBriefOf -->
- **THEN** the brief is `<outcome>` <!-- briefOutcome -->

##### Examples:

  | change      | phase | outcome                         |
  | ----------- | ----- | ------------------------------- |
  | add-orders  | 1     | given                           |
  | add-orders  | 2     | given                           |
  | add-orders  | 5     | refused: the plan has no phase 5 |
  | add-refunds | 1     | refused, naming add-refunds     |
