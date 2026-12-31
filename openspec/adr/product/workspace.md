# workspace

### Decision: an-installed-release-voids-no-check · The release installed here is no input of a kept check

[@origin:2026-12-27-kept-checks-travel](https://github.com/aquine-kujaruk/openspec-schemas/issues/514) @applies:repository @enforced:contributing-test @by:agent

In this repository a kept check SHALL leave out what the release workflow commits when it installs the release it published: the manifests, the lockfiles, the instructions and the folders of the agents, and the installed command. `check:repository` SHALL keep reading them.

**Why** Those files are copies of what the working tree already holds and its checks already proved. Every delivery ends in a release, so counting them repeats everything in the next change.
