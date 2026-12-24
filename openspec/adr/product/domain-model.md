# domain-model

### Decision: domain-reads-like-the-process · The domain models things a domain expert recognises

[@origin:2026-11-30-domain-rules-catch-corruption](https://github.com/aquine-kujaruk/openspec-schemas/issues/251) @applies:domain,application @enforced:constructor-takes-only-props,schema-file-describes-an-object,S31,S32 @by:person

An entity or aggregate SHALL be a thing a domain expert of the modelled process would recognise by its name and what it holds. A domain object SHALL be built from its props alone, and its attributes SHALL be primitives, closed sets or domain objects. A use case that needs a service where an object is missing SHALL be read as a gap in the model, to be closed by an entity or value object.

**Why** The factory's code worked but did not represent its domain: artificial aggregates, services full of rules and one-field schema files (capture 20261129-120647).
