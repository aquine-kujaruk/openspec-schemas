# genericity

### Decision: factory-knows-no-schema · The factory's modules are generic over every schema

[@origin:2026-11-30-factory-knows-no-schema](https://github.com/aquine-kujaruk/openspec-schemas/issues/255) @applies:domain,application,infrastructure,framework @enforced:factory-knows-no-schema-test,review-reads-row-kinds @by:person

No file of the factory's modules SHALL name a schema, a layer folder, a workstream, a rubric row or a harness path of the package it ships with. They SHALL arrive as catalogues and parameters read from the installed package or the project's configuration.

**Why** The factory is meant to be released for anyone's schemas. Code that names Edgar's would fail every other user (capture 20261129-120647).
