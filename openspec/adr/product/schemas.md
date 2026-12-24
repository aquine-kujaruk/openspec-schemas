# schemas

### Decision: core-plus-framework · A schema is the clean core plus one framework

[@origin:2026-12-01-clean-backend-transports](https://github.com/aquine-kujaruk/openspec-schemas/issues/278) @applies:schemas,toolkit @enforced:build-spec @by:person

A schema that builds product code SHALL name one core and add one framework workstream (`backend-framework`, `react-framework`). A core SHALL be a folder of `schemas/shared/cores/` that holds its workstreams, lists them and says which waits for which, and it SHALL name no framework and no package of one. A schema's name SHALL start with the short name of its core and end with what it builds: `clean-backend` for a backend reached by the transports its project picks, `clean-react` for a React frontend. What every backend transport shares SHALL live once in `schemas/shared/frameworks/backend/`.

**Why** A backend is the same clean core whatever reaches it; one schema per transport repeated the same rules and forced a product reached two ways to split into two apps.

### Decision: one-framework-workstream · A schema's framework is one workstream

[@origin:2026-12-01-clean-backend-transports](https://github.com/aquine-kujaruk/openspec-schemas/issues/278) @applies:schemas,phases @enforced:build-spec,implementer-spec @by:person

A schema that adds a framework to its core SHALL add it as one workstream that owns every layer of the framework and, in a backend, every transport the project picks. In a web schema that workstream SHALL be the spike workstream. It SHALL build the screens of a change against stub controllers in the first phase that touches them, and it SHALL replace those stubs with the real controllers in a phase whose seams sign the use cases and adapters they compose. The controller a page destructures SHALL NOT be a seam between workstreams.

**Why** The person wants the screen and the logic behind it built by the same hands, with one rule set; in a backend, the controller and every way of reaching it are built by the same hands.
