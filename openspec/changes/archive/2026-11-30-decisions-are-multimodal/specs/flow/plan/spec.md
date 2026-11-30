## ADDED Requirements

### Requirement: A decision better seen than read is decided on its spike

`@by:person`

When a decision of any schema's change is better seen or heard than read (a screen, a layout, a diagram, a sound, a motion), the plan phase SHALL make its spike while the question is open: a file under the change's `spikes/` folder a self-contained HTML page by default, or an image, an audio or a video when a page cannot show the decision. It SHALL show the spike to the person where they decide, on the design session's page when the plan is decided there and linked beside the question otherwise, SHALL take the person's notes on it as their answer, apply them and show it again, and SHALL record the decision under Decisions tagged `@spike:spikes/<file>` once the person approves it. A spike SHALL NOT be written after the decision it shows was taken. A web change's screens stay under `## Screens`, each one a decision whose spike is an HTML page.

#### Scenario Outline: deciding `<decision>` shows `<spike>` and records it `<recorded>`

- **GIVEN** an intention whose plan must decide `<decision>` <!-- intentionDeciding -->
- **WHEN** the plan phase asks the person <!-- planAsksPerson -->
- **THEN** the open question shows `<spike>` <!-- questionShowsSpike -->
- **AND** once approved the decision is recorded `<recorded>` <!-- decisionRecorded -->

##### Examples:

  | decision                                 | spike              | recorded                                   |
  | ---------------------------------------- | ------------------ | ------------------------------------------ |
  | the sound the product plays on success   | spikes/success.mp3 | with @spike:spikes/success.mp3 @by:person  |
  | the layout of the order status diagram   | spikes/status.html | with @spike:spikes/status.html @by:person  |
  | how many times an import is retried      | no spike           | as text @by:person                         |
