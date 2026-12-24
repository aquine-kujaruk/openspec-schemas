# use-cases

### Decision: branch-by-responsibility · A branch lives with the responsibility it decides

[@origin:2026-12-24-core-speaks-the-business](https://github.com/aquine-kujaruk/openspec-schemas/issues/355) @applies:schemas,factory @enforced:S25,authorize-write-acceptance,use-case-branches-on-no-closed-set,use-case-serves-one-request @by:person

A branch that decides a domain policy SHALL live in the domain, and one that picks a source SHALL live in infrastructure. A use case SHALL serve the one request its name says: it SHALL NOT read its own input to find out what is asked, and SHALL NOT compare a value with a member of a domain closed set. The only branch left to a use case is whether to read, write or stop on what a domain object or a repository answered.

**Why** A use case reads as orchestration; a policy branch inside it is a hidden state machine, and a branch on its input is several use cases behind one name.
