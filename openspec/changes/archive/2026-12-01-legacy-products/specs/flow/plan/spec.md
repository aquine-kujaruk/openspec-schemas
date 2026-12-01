## MODIFIED Requirements

### Requirement: The schema's question policy decides what reaches the person

`@by:person`

The plan phase SHALL list a decision as an open question when the schema's question policy reserves it for the person, and SHALL decide it alone otherwise, recording the alternative it discarded. Under the policy `ask-on-commitment`, the person is asked about behaviour the consolidated specs do not settle, about every decision that binds future changes, and about replacing or removing a standing decision. When a change moves a product to a schema, or to a schema version, that breaks much of its code, the person is also asked how to migrate it, adapting it in place or rebuilding it beside a legacy product, and, when it ends, whether the legacy product is deleted or kept.

#### Scenario Outline: under `<policy>` a `<decisionClass>` decision is listed as `<listedAs>`

- **GIVEN** a schema whose question policy is `<policy>` <!-- schemaQuestionPolicy -->
- **AND** an intention needing a decision of class `<decisionClass>` <!-- intentionNeedingDecision -->
- **WHEN** the plan phase writes the first proposal <!-- writeFirstProposal -->
- **THEN** the plan lists that decision as `<listedAs>` <!-- planListsDecisionAs -->

##### Examples:

  | policy            | decisionClass                                          | listedAs      |
  | ----------------- | ------------------------------------------------------ | ------------- |
  | ask-on-commitment | change-local                                           | decided       |
  | ask-on-commitment | behaviour the consolidated specs settle                | decided       |
  | ask-on-commitment | behaviour the consolidated specs leave open            | open question |
  | ask-on-commitment | binds future changes                                   | open question |
  | ask-on-commitment | replaces a standing decision                           | open question |
  | ask-on-commitment | migrates a product a new schema breaks much of         | open question |
  | ask-on-commitment | deletes or keeps a legacy product                      | open question |
