## MODIFIED Requirements

### Requirement: query-bridges-use-case · framework queries and mutations bridge a use case

`@by:person`

Every file in `queries` or `mutations` SHALL do `new XUseCase(new XRepositoryImplementation(xAdapter))`, with `xAdapter` an adapter-interface-typed instance an adapter file exports, and call `useQuery` or `useMutation`, or be a React Query state reader (`useMutationState`, `useIsMutating`, `useIsFetching`) without any `new`. It SHALL NOT do `new XAdapter(`: the hook is the composition root, the adapter file decides which backend answers in each environment, and there is no container.

#### Scenario Outline: `<example>` breaks query-bridges-use-case

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                     | rule                   |
  | --------------------------- | ---------------------- |
  | news-an-adapter             | query-bridges-use-case |
  | no-use-case                 | query-bridges-use-case |
  | imports-repository-instance | query-bridges-use-case |
