## ADDED Requirements

### Requirement: A legacy product's folder opens only to a change that names it and builds no product code

`@by:agent`

In a project that declares a product as legacy, a path inside that product's folder SHALL be writable only while a change that names that product, made with a schema that builds no product code, is in implementation. A change of any other product SHALL NOT open it, and a change of the legacy product SHALL open no other product's folder. A refusal SHALL say that the product is legacy and that its migration ends by deleting it.

#### Scenario Outline: with a change of `<changeProduct>` in implementation, writing `<path>` is `<verdict>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change of the product `<changeProduct>` in implementation <!-- changeOfProductInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | products                                                   | changeProduct | path                                       | verdict |
  | ---------------------------------------------------------- | ------------- | ------------------------------------------ | ------- |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api           | apps/api-legacy/src/main.ts                | refused |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api-legacy    | apps/api-legacy/src/main.ts                | allowed |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api-legacy    | apps/api/src/desk/domain/desk.entity.ts    | refused |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api           | apps/api/src/desk/domain/desk.entity.ts    | allowed |

#### Scenario Outline: a refused write to `<path>` says the product is legacy

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change of the product `<changeProduct>` in implementation <!-- changeOfProductInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the refusal names `<words>` <!-- refusalNames -->

##### Examples:

  | products                                                   | changeProduct | path                        | words                |
  | ---------------------------------------------------------- | ------------- | --------------------------- | -------------------- |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api           | apps/api-legacy/src/main.ts | api-legacy is legacy |
