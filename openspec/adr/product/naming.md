# naming

### Decision: names-say-what-they-are · A name says what it is without opening its file

[@origin:2026-11-30-names-say-what-they-are](https://github.com/aquine-kujaruk/openspec-schemas/issues/260) @applies:domain,application,infrastructure,framework @enforced:identifiers-are-words,inferred-type-ends-in-params,adapter-response-ends-in-response,S29,S30 @by:person

An identifier SHALL spell whole words and be at least three characters long, except `i`, `j` and `id`. A type inferred from a schema SHALL end in `Params`, and a type an adapter interface returns SHALL end in `Response`. The public members of a domain object SHALL read as what the real thing does (a verb) or is (`is`, `has`, `can`, or a noun for what it holds).

**Why** Short and abbreviated names, `Props`-for-everything and members such as `touched` made the factory's own code unreadable to the person who reviews it (capture 20261129-120647).

### Decision: core-speaks-the-business · The core is named in the words of the business

[@origin:2026-12-24-core-speaks-the-business](https://github.com/aquine-kujaruk/openspec-schemas/issues/355) @applies:domain,application @enforced:core-names-no-technology,S33 @by:person

A module, a use case, a domain object and every parameter of the domain and the application SHALL be named for what the business does or holds, in words that stand when the provider, the protocol or the mechanism is replaced. A provider, a protocol or a mechanism SHALL be named only in infrastructure, behind an adapter interface named for its role.

**Why** A name of a technology in the core brings its steps with it: the use case then asks its input which step it is on, and everything reasoned over that model is bent.
