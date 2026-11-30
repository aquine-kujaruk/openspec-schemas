# naming

### Decision: names-say-what-they-are · A name says what it is without opening its file

@origin:2026-11-30-names-say-what-they-are @applies:domain,application,infrastructure,framework @enforced:identifiers-are-words,inferred-type-ends-in-params,adapter-response-ends-in-response,S29,S30 @by:person

An identifier SHALL spell whole words and be at least three characters long, except `i`, `j` and `id`. A type inferred from a schema SHALL end in `Params`, and a type an adapter interface returns SHALL end in `Response`. The public members of a domain object SHALL read as what the real thing does (a verb) or is (`is`, `has`, `can`, or a noun for what it holds).

**Why** Short and abbreviated names, `Props`-for-everything and members such as `touched` made the factory's own code unreadable to the person who reviews it (capture 20261129-120647).
