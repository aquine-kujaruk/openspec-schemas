# language

### Decision: factory-speaks-the-plant-language · The factory's code speaks the language of a plant

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:factory @enforced:review @by:person

The factory's code, its plans and its decisions SHALL name its concepts with these terms, taken from *The Goal*, *The Phoenix Project* and the Toyota Production System and, where they are silent, from a plant's vocabulary, and SHALL NOT use the words each term avoids. The commands follow the resources they act on, noun then verb.

| Term | What it is | Avoid |
| --- | --- | --- |
| Work order | A unit of work a person asks for, from its opening to its closing; OpenSpec stores it as a change | change, ticket |
| Release | The constraint approving a work order's plan, which lets it into production | approval |
| Stage · Operation | A part of a work order worth having on its own · one step of a stage | phase · task |
| Feedback | What anyone raises when work misses its drawing or a decision is missing; the work order goes back to planning | andon, non-conformance |
| Inventory · Throughput | The work orders open · the work orders closed | backlog · velocity |
| Constraint | The person who releases work orders and reviews what comes out, the resource that sets the plant's pace | user, reviewer |
| Operator | The agent that does the operations of a stage | agent, implementer |
| Process · Base process | How a line manufactures: work centers, parts, standards · a process others extend | schema · core |
| Work center | A part of a process that makes some parts and is checked on its own | workstream, station |
| Part · Standard | A kind of file a work center makes · a rule a part meets | layer · rule |
| Sample · Golden sample | Parts showing one way of breaking a standard · the parts that break none | example · reference module |
| Drawing · Drawing revision | The behaviour a use case must show · how a work order changes it | spec · delta spec |
| Standardize · Standard work | Fitting a closed work order's revisions, decisions and procedures into what is in force · the documented way in force: standardized specifications, decisions and procedures | archive · consolidated spec, current drawing |
| Gauge · Fixture | A test made from a drawing · the code that connects it to the use case | generated test · step adapter |
| Quality control · Defect | Measuring the work against standards and gauges in front of the constraint, holding the operator until it passes · one place that breaks a standard | check, gate · finding |
| Final inspection · Quality certificate | Proving a whole work order · the record it leaves | verify · evidence |
| Audit | A review against a rubric by a decision model, whose warnings fail nothing | rubric review |
| Plant · Line · Module | The project · a folder one process manufactures · a bounded context of what a line makes | project · product · feature |
| Equipment · Work instruction | What a plant installs: command, processes, work instructions, controls · a written procedure an operator follows | installed package · skill |
| Change control · Maintenance | Letting an operator write only what a released work order allows · checking and repairing the equipment | write guard · setup, doctor |

**Why** The person reads a plant better than a pipeline. *Standard work* is the Toyota Production System's name for the documented way in force from which every improvement starts; *feedback* is the word the command, the skill and the plan already use.

### Decision: inspection-has-its-own-words · The language names a checkpoint and what is found at it

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @applies:factory @enforced:review @by:agent -->

The factory's code, its plans and its decisions SHALL also name these concepts with these terms. The terms of `factory-speaks-the-plant-language` stay as they are.

| Term | What it is | Avoid |
| --- | --- | --- |
| Checkpoint | A part of the final inspection that proves one thing, waits for others and is attested on its own | verification stage, since a stage is a part of a work order |
| Inspector · Cell | The operator that inspects at a checkpoint · one question it answers about one unit of the work order | auditor, reviewer · check item |
| Family | A kind of defect an inspector looks for, with its questions | category, dimension |

**Why** The person calls them stages of verification, and the language already gives `stage` to a part of a work order. An audit is, in this language, the review by a decision model, so who inspects at a checkpoint needs another word.
