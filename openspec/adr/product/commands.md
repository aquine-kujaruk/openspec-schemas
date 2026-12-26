# commands

### Decision: parameter-before-manual-step · A command takes the exception as a parameter and never stops on it

[@origin:2026-12-26-package-holds-any-use](https://github.com/aquine-kujaruk/openspec-schemas/issues/469) @applies:factory,schemas @enforced:review @by:person

A command or a check of the package SHALL NOT end in an error whose only way forward is a step by hand when a parameter can say what the caller wants. It SHALL do its usual work and SHALL take the exception as an explicit parameter: of the command, of the project's configuration or of the artifact it judges.

**Why** The person, 2026-12-14: a tool that stops to ask makes the work go back and forth between the agent and the person. Asked about tests generated over methods already written, they chose to generate as usual and to name in a parameter what is kept.
