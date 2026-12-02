## ADDED Requirements

### Requirement: review-minimal-view-state · S03 reviews the rendering view

`@by:agent`

The clean-react audit SHALL ask S03 of files in the UI layer. It SHALL assess markup and compare exposed controller properties with their use when both are visible in the reviewed file. A controller whose implementation is outside that file SHALL NOT require a verdict on its exposed properties. Standalone framework files SHALL remain eligible for the rows that apply to them.

#### Scenario Outline: auditing a controller, store and page reports `<result>`

- **GIVEN** a page using a controller backed by a store <!-- pageUsesControllerAndStore -->
- **WHEN** the React architecture is audited <!-- reactArchitectureAudited -->
- **THEN** S03 is asked only of the page <!-- onlyPageAskedForViewState -->
- **AND** the verdict for the page leaves the audit `<result>` <!-- viewAuditResult -->

##### Examples:

  | result   |
  | -------- |
  | complete |
