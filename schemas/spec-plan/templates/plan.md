---
name: <change name>
description: <one sentence>
created_at: <YYYY-MM-DD>
created_by: <who stated the intention>
approved_at: <YYYY-MM-DD the person approved the plan; absent until then>
schema: <schema of the change>
---

# <title>

<!-- What changes and why, for someone who knows nothing of it. A decision the person took ends with a comment that holds only the tag by:person, as the tags below; one with no tag is the agent's. -->

## What will look different

<!-- What will look different once this is archived, and what will not. -->

## How the parts join

<!-- What each phase does, in one or two sentences, and how they join, with a drawing in Mermaid when there are several: a solid arrow for each phase that waits for another, a dotted one for a signature the second uses. -->

<!-- The delta specs, linked, and when the change is done. No task, no signature, no path: 800 words at most up to here. -->

<!-- Each section below appears only when it holds something; Phases, whenever the change builds something. In a change with no phase, each decision, procedure and screen stands in a section of its own before Feedback (Architecture decisions, Procedures, Screens), under a heading one level up. -->

## Open questions

<!-- One item per decision only the person can take: the question, the options, and the one you would pick. The last item is always the person's approval, linking the plan, each delta spec and each spike. Gone once the change is ready. -->

## Phases

### Phase 1: <what this phase leaves working>

<!-- Only for a wait the schema cannot know, on a phase of another product or in a phase that names no workstream: **Waits for** [Phase <n>: <title>](#phase-<n>-<title-in-lower-case-with-hyphens>), or **Waits for** nothing. -->

<What whoever builds this has to understand first: the context, the decision and why. One idea per paragraph, 80 words at most.>

<A sentence that says what was found, and when:>

```text
$ <the command>
<what it answered>
```

| <Several measures or facts alike> | <in a table> |
| --- | --- |
| <one> | <its value> |

```text
<the files that are born, change and go>
```

```ts
// the signatures other phases build against, when this one offers them
```

<!-- The next three blocks appear only when the phase holds one, where its text reaches it. A block ends at the next heading, so the text that goes on after it has one of its own. Tags go in a comment that holds only tags, as below, so nobody sees them. -->

<!-- A decision a future change must respect: -->

#### Decision: <slug> · <title>

<!-- @adds @area:product @topic:<topic> @applies:<layers> @enforced:<rules> @by:<person-or-agent> -->

<The statement, with SHALL.>

**Why** <the reason, in a sentence or two>

**Alternatives** <what was discarded and why>

**Consequences** <what this now costs or forbids>

<!-- A way of setting the system up, reaching it, diagnosing it or operating it; the walk that proves the parts joined goes in the last phase: -->

#### Procedure: <slug> · <title>

<!-- @adds @purpose:access @topic:<topic> @env:<environments> @probed:<YYYY-MM-DD-or-declined> @keys:<VAR,VAR> @by:<person-or-agent> -->

**When** <the situation that calls for it>

**Requires** <access and tools; where each secret is kept>

**Steps**

1. <one action, 50 words at most, with a long command in a block under it>

**Verification** <how to tell it worked>

<!-- Only in a schema with a spike workstream (a web frontend), each screen this phase builds, spiked while planning as a throwaway HTML file under spikes/: -->

#### Screen: <slug> · <title>

<!-- @approved:<YYYY-MM-DD-or-declined> @page:<path-of-the-page-the-implementation-builds> @spike:spikes/<name>.html @by:<person-or-agent> -->

![<what the screen shows>](spikes/<name>.png)

<What the screen shows, and which variant was approved, with a link to [its spike](spikes/<name>.html).>

<Each journey through it: a numbered list of plain-language steps, each ending with what the screen shows afterwards.>

#### <What this step leaves working>

<Why the first step comes first (its test), then the step itself:>

- [ ] <workstream, only when it writes product code>: <one step, naming in backticks the file, object, setting or command it changes>

#### <What the next step leaves working>

<The next part of the story: what follows, which steps go in series and which may go in parallel.>

- [ ] <one step outside product code names no workstream>
- [ ] <a step that changes no file, with its command in backticks> <!-- @unchanged -->
- [ ] <workstream>: verify the phase: `<command>`

## Feedback

<!-- One entry per feedback taken in: where it came from, what it said, what changed. -->
