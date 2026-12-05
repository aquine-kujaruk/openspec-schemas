## ADDED Requirements

### Requirement: A stage records the session that starts it

`@by:agent`

When the agent running `factory stage start` exposes its session, starting the stage SHALL record that session as the stage's owner, in the factory state of the checkout and outside the repository. When the agent exposes none, the stage SHALL record no owner.

#### Scenario Outline: starting a stage while the agent exposes `<exposed>` records `<owner>`

- **GIVEN** a ready change of a product whose module packages setting is `<packages>` <!-- changeProductModulePackages -->
- **AND** the agent exposes `<exposed>` <!-- agentExposesSession -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** the stage records the owner `<owner>` <!-- stageRecordsOwner -->

##### Examples:

  | packages | exposed     | owner  |
  | -------- | ----------- | ------ |
  | off      | session s-1 | s-1    |
  | off      | nothing     | nobody |
