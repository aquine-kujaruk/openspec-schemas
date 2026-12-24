## MODIFIED Requirements

### Requirement: Planning stands on what is consolidated, and the archive is history

`@by:person`

While planning or exploring, the agent SHALL take as reference only what stands: the consolidated specs, decisions and procedures. An archived change SHALL be read only for context, to learn how something came to stand, in the place its project keeps it: the archive of the repository or the closed plans of GitHub. It SHALL NOT be cited as the rule a change follows. When two archived changes disagree on something that was never consolidated, the newer one SHALL win, because it was written knowing the older. When what they discuss is consolidated, the consolidated artifact SHALL govern, and a change that disagrees with it SHALL modify it. No agent SHALL edit an archived change.

#### Scenario Outline: planning with `<situation>` takes `<reference>` as the rule

- **GIVEN** an intention whose topic has `<situation>` <!-- planningSituation -->
- **WHEN** the change is planned <!-- changePlanned -->
- **THEN** the plan takes `<reference>` as the rule it follows <!-- planTakesReference -->

##### Examples:

  | situation                                                           | reference                                   |
  | ------------------------------------------------------------------- | ------------------------------------------- |
  | a consolidated decision and an older archived change that disagrees | the consolidated decision                   |
  | two archived changes that disagree, neither consolidated            | the newer archived change, cited as context |
  | a consolidated decision the intention contradicts                   | a block that modifies the consolidated one  |

#### Scenario Outline: in a project whose artifacts live in `<place>`, how a module came to stand is read in `<history>`

- **GIVEN** a project whose artifacts live in `<place>` <!-- artifactsLiveIn -->
- **WHEN** the agent needs to know how a module came to stand <!-- agentNeedsHistory -->
- **THEN** it reads `<history>` <!-- agentReads -->

##### Examples:

  | place            | history                                         |
  | ---------------- | ----------------------------------------------- |
  | the local folder | the archive of the repository                   |
  | GitHub           | the archived plans marked with that module      |
