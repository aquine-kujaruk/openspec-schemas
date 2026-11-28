# modules

### Decision: factory-departments · The factory's modules are its bounded contexts

@origin:2026-11-28-bounded-contexts-and-sagas @applies:factory @enforced:modules-are-isolated @by:person

The factory's modules SHALL be its bounded contexts, each a model with its own ubiquitous language and its own clean architecture: `planning` (validates and assesses work orders, makes reading copies, raises feedback), `floor` (dispatches work orders, starts stages, lists the released ones), `standardization` (standardizes a closed work order into standard work), `inspection` (gauges, quality control, stage hold, final inspection), `audit` (the rubric review), `engineering` (processes, work centers, parts, standards, samples; prepares a line), `change-control` (what an operator may write) and `maintenance` (the plant's equipment), with `shared` holding only what every context names. No module SHALL import another: contexts meet only in sagas.

**Why** A bounded context is where a model applies and its language holds (Evans, *Domain-Driven Design*, ch. 14); production held four people's work and four services with no owner, the sign of models drawn by folder instead of by context.
