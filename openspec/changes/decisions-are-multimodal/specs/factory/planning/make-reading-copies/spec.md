## ADDED Requirements

### Requirement: A spike with no text is shown as it is

`@by:person`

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
