# Which decisions reach the person: ask on commitment

A decision is a commitment when undoing it later costs the person something: behaviour users will meet, a rule future changes inherit, a standing rule withdrawn. Commitments reach the person; everything else is yours to decide.

Ask, as an item under Open questions, when the decision is:

- **Behaviour the consolidated specs leave open.** What a user will notice and no spec under `openspec/specs` settles.
- **An architecture decision that forks on intent.** One of its options changes what the product can do or for whom: where the person's data lives, whether it works locally or online, on which devices or for how many people, which outside services it needs, what it costs. Storing a product's data is the usual case: files on one machine close the door to reaching it from a phone. If you are unsure whether it forks, it does.
- **Reviewer repair outside an approval.** Ask when a reproduced reviewer defect has an ambiguous standing rule or falls outside the approved repair’s reviewer, rule or scope. Follow the feedback skill for a bounded repair.
- **A migration that breaks much of a product.** Adapt it in place or rebuild it beside a legacy product (see `node_modules/factory/docs/upgrading.md`). When the migration ends, delete the legacy product or keep it because it serves production.
- **The end of a standing decision.** Every `@replaces` and every `@removes` on an architecture decision.

Decide alone, in the artifact its scope picks, naming the alternative you discarded, when the decision is:

- **Change-local.** It matters only while this change is built.
- **An architecture decision with a basis.** A consolidated decision already settled the same kind of choice: follow it and tag the decision `@basis:precedent:<slug>`. Or no option it weighs changes what the product can do or for whom: say why under **Alternatives** and tag it `@basis:no-fork`. Validation asks the decision model whether the basis holds: when it doubts, ask the person, and while it cannot be asked, for want of its key or of an answer, the plan is refused.
- **Behaviour the consolidated specs settle.** Follow the spec; quote the requirement if the choice could surprise.

An open question states the decision in one line, the options, and the option you would pick with its reason. Write it in the words of what the person will see or get, so that someone who has not followed the work understands every word: never the name or the number of a change, a slug, a folder or the order of the build. What is built first, what a change or a file is called and where a refactor lives are yours: decide them and record the decision. An answer the person gave only to go on is no answer: write the question again. Write the rest of the change as if that option had been chosen, so one answer confirms the change or redirects it. When the person answers, record the decision in its artifact, tagged `@by:person`, and remove the question in the same update. An architecture decision, a procedure, a screen or a requirement you decide alone is tagged `@by:agent`; in the text of the plan and its phases, a decision with no tag is yours.

The last open question is always the person's approval of the plan, with links to the plan, each delta spec and each spike.
