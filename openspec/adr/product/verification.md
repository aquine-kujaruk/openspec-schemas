# verification

### Decision: verification-runs-in-checkpoints · A change is verified by checkpoints that a commit attests

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @applies:factory,phases @enforced:inspect-work-order,standardize-work-order @by:person -->

Verification SHALL be a set of checkpoints. Each SHALL declare its name, the checkpoints it waits for and what it reads. A checkpoint that passes SHALL be attested by a commit that holds no file, written only by the command, whose trailers name the change and the checkpoint.

A checkpoint SHALL hold while such a commit is in the history of the checkout and what the checkpoint reads is the same as when it was written. A change SHALL be verified only while every checkpoint holds. No file of the project SHALL say that a checkpoint passed.

**Why** The person, 2026-12-30: verification is another workflow, of stages, some in series and some in parallel, each with its certificate. The same day they decided that the proof is a commit and that no other artifact is needed, which replaces their answer that certificates are files in git.

### Decision: checkpoint-holds-by-what-it-reads · A checkpoint holds while exactly what it declares it reads is the same

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @applies:factory,infrastructure @enforced:inspect-work-order @by:agent -->

A checkpoint SHALL be judged again only when one of the readings it declares moved since the commit that attests it, and by nothing else. A reading that is files of the history SHALL be asked of git, over the paths of that reading, between that commit and the checkout.

A reading no path of that commit holds SHALL be named in the trailers of the commit by the id git gives its text, and compared with the id of the text as it is.

**Why** Reading more than the checkpoint reads runs it for nothing; reading less trusts a stale result. Measured on mau: the digest of today covers every file of the product, so each repair undid the whole verdict.

### Decision: inspections-answer-a-table · A checkpoint that agents inspect is a table of cells the command works out

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @applies:factory,schemas,phases @enforced:brief-checkpoint,answer-checkpoint @by:agent -->

What an inspection hands in SHALL be a table: one cell for each unit a family of fault reads over and each question it asks. The command SHALL work the cells out of the change and SHALL take an answer only with what was seen.

It SHALL close the checkpoint only when every cell is answered, every finding was judged by another agent and every family ran until a pass raised nothing new. A finding SHALL stand unless it is refuted for a reason the command admits.

**Why** The person decided the rest on 2026-12-30: which agents look, one per family and at once, until a pass finds nothing new, and that a finding stands unless it is refuted. This decision settles only the form in which those agents write down what they looked at. On mau at least 8 of 20 later faults were already present in an earlier round, and nothing said what had been looked at.
