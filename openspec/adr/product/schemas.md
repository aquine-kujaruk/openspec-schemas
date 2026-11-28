# schemas

### Decision: core-plus-framework · A schema is the clean core plus one framework

@origin:2026-11-28-bounded-contexts-and-sagas @applies:schemas,toolkit @enforced:build-spec @by:person

A schema that builds product code SHALL name one core and add one framework workstream named after that framework (`cli-framework`, `lambda-framework`, `react-framework`). A core SHALL be a folder of `schemas/shared/cores/` that holds its workstreams, lists them and says which waits for which, and it SHALL name no framework and no package of one. A schema's name SHALL start with the short name of its core and end with its framework: `clean-cli`, `clean-lambda`, `clean-react`. What every backend framework shares SHALL live once in `schemas/shared/frameworks/backend/`.

**Why** The clean core models a product the same way for a CLI, a Lambda backend or a React frontend; only the framework varies, so the framework, not the kind of product, names the schema.

### Decision: one-framework-workstream · A schema's framework is one workstream

@origin:2026-11-21-one-react-workstream @applies:schemas,phases @enforced:build-spec,implementer-spec @by:person

A schema that adds a framework to its core SHALL add it as one workstream that owns every layer of the framework. In a web schema that workstream SHALL be the spike workstream. It SHALL build the screens of a change against stub controllers in the first phase that touches them, and it SHALL replace those stubs with the real controllers in a phase whose seams sign the use cases and adapters they compose. The controller a page destructures SHALL NOT be a seam between workstreams.

**Why** The person wants the screen and the logic behind it built by the same hands, with one rule set. The stub is a step inside the framework's work, not a frontier, and the frontier that matters is the one with the core.
