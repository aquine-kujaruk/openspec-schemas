# products

### Decision: one-change-one-product · A change builds every product its intention crosses

[@origin:2026-12-25-one-change-crosses-products](https://github.com/aquine-kujaruk/openspec-schemas/issues/411) @applies:toolkit,schemas,phases @enforced:validate,write-guard,verify @by:person

In a project that declares products, every change SHALL name the declared products it builds, one or several, and SHALL open for writing only their folders. An intention that crosses several active products SHALL be one change, with one plan, one approval, one branch and one pull request, and each part SHALL follow the schema, the workstreams and the checks of its own product. Changes SHALL name each other under `x-linked` only when they are several things, each worth delivering on its own.

**Why** The person, 2026-12-25: a slice is a deliverable functionality, so it crosses the applications, and the more it goes from start to end, the more its builder knows of how it really works. Cut by product, nobody owned the crossing.

### Decision: legacy-product-is-frozen · A legacy product runs unchecked and only shrinks

[@origin:2026-12-01-legacy-products](https://github.com/aquine-kujaruk/openspec-schemas/issues/287) @applies:toolkit,schemas @enforced:write-guard,validate,line-check,doctor @by:person

A product marked `legacy: true` in `factory.config.ts` SHALL be declared by its folder alone. The command SHALL run no check, generation or test over it and SHALL keep it outside every other product's zones. Its folder SHALL open only to a change that names it and whose schema builds no product code, and setup SHALL note it for as long as it stands.

**Why** Moving an app to a schema that breaks much of it is cheaper as a rebuild beside the running app than as an adaptation in place; the old app must keep running without the new rules failing it, and without growing while it is replaced.
