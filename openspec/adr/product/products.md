# products

### Decision: one-change-one-product · A change builds exactly one product

[@origin:2026-11-15-products-per-folder](https://github.com/aquine-kujaruk/openspec-schemas/issues/94) @applies:toolkit,schemas @enforced:validate,write-guard

In a project that declares products, every change SHALL name one declared product, its schema SHALL be that product's schema, and it SHALL open for writing only that product's folder. The changes of one intention SHALL name each other under `x-linked`.

**Why** A product is a deliverable, and the slice of a change goes end to end inside one deliverable. Tying the change to one folder lets the guard, the gate and the checks judge it without looking at the other products.

### Decision: legacy-product-is-frozen · A legacy product runs unchecked and only shrinks

[@origin:2026-12-01-legacy-products](https://github.com/aquine-kujaruk/openspec-schemas/issues/287) @applies:toolkit,schemas @enforced:write-guard,validate,line-check,doctor @by:person

A product marked `legacy: true` in `factory.config.ts` SHALL be declared by its folder alone. The command SHALL run no check, generation or test over it and SHALL keep it outside every other product's zones. Its folder SHALL open only to a change that names it and whose schema builds no product code, and setup SHALL note it for as long as it stands.

**Why** Moving an app to a schema that breaks much of it is cheaper as a rebuild beside the running app than as an adaptation in place; the old app must keep running without the new rules failing it, and without growing while it is replaced.
