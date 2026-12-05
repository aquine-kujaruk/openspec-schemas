## REMOVED Requirements

### Requirement: Verify checks every path a ticked task names

**Reason**: Verify runs in the factory's `inspect-work-order` use case, and the rule changes there: a ticked task is proved when one path it names changed, when every path it names is deleted by it, ignored by git or outside the repository, or when it is tagged `@unchanged`.

**Migration**: See `factory/inspection/inspect-work-order`, requirement "Verify proves each ticked task by what it changes", added by the linked change `verify-proves-what-a-task-changes`.
