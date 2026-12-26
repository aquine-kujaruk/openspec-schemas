# genericity

### Decision: factory-knows-no-schema · The factory's modules are generic over every schema

[@origin:2026-11-30-factory-knows-no-schema](https://github.com/aquine-kujaruk/openspec-schemas/issues/255) @applies:domain,application,infrastructure,framework @enforced:factory-knows-no-schema-test,review-reads-row-kinds @by:person

No file of the factory's modules SHALL name a schema, a layer folder, a workstream, a rubric row or a harness path of the package it ships with. They SHALL arrive as catalogues and parameters read from the installed package or the project's configuration.

**Why** The factory is meant to be released for anyone's schemas. Code that names Edgar's would fail every other user (capture 20261129-120647).

### Decision: package-holds-any-mix · A change of the package is proved for any mix of products

[@origin:2026-12-26-package-holds-any-use](https://github.com/aquine-kujaruk/openspec-schemas/issues/469) @applies:factory,schemas,packages @enforced:cambio-secuencial,review @by:person

Every change of the package SHALL hold however a project uses it: with any number of products, of any kind, platform and schema, joined in any way, with products declared or not, and with its changes in the folder or in GitHub. Its plan SHALL list the combinations it must hold, a task SHALL try each of them with the real command, and the plan SHALL say what the change does not cover.

**Why** The person, 2026-12-25: a library has to work however it is used. Release 5.3.0 was tried on one pair of products and four gaps appeared with any other; 5.4.0 closed them with 17 combinations tried.
