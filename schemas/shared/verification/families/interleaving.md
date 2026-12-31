---
name: interleaving
over: changed-files
layers:
  - application/use-cases
  - infrastructure/adapters
  - framework/sagas
  - framework/controllers
  - framework/queries
  - framework/mutations
questions:
  - question: late-answer
    asks: When an answer comes late, after something else changed, does what the person did in between stay?
  - question: lost-answer
    asks: When an answer fails or never comes, is what it leaves true, and does the person get to know?
  - question: two-at-once
    asks: When two of these operations run at once, does each keep its data and its notice?
  - question: repeat
    asks: When the operation is repeated, by a retry or a reload, is its effect there once and none lost?
---

Data or a notice is lost because things happened in another order than the code expects.

List the calls of each operation of the file in the order they start, and mark where the code waits. At each wait, ask what may have changed when the answer comes: another call of the same operation, another operation over the same data, a page that was left or reloaded. Then read the spec: which sentence says what the person has to see after it.

Follow each value that is written after a wait. If it was read before the wait, it may write over something newer. Follow each notice too: it may be cleared by the end of another operation.

It is `clear` when you can name the line that keeps the order right, such as a check of the version, a lock or a key per operation. It is `not applicable` when nothing in the file waits for an answer. It is a finding when an order exists that breaks a sentence: write the steps of that order in what was observed.

What it looked like when it was missed:

- Two items were changed one after the other. The answer of the first came last and put back the old value of the second.
- An operation failed after the person had started another. Its notice was cleared when the second one ended well, so nobody knew that the first was lost.
