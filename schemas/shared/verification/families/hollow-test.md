---
name: hollow-test
over: scenarios
questions:
  - question: asserts
    asks: Does the test of this scenario assert what its last steps say, with their values?
  - question: step-does-the-work
    asks: Is the result made by the code of the product, and not by a step of the test?
  - question: only-its-double
    asks: Does the test prove something of the product, and not only what its double answers?
---

A test passes and proves nothing of the product.

Read the scenario, then the step of each of its lines. For each line that says what happens, find the assertion and follow the value it checks back to where it was made. It has to come out of the code of the product. If a step computes it, writes it or copies it from the expected text, the test would pass with the product deleted.

Do the same with the double: when the only thing asserted is what the double was told to answer, the test proves the double.

Ask one more thing: which line of the product could you break so that this test fails? If you find none, it is a finding.

It is `clear` when you name the line of the assertion. It is a finding when the assertion is missing, checks less than the line says, or checks something the test made itself.

What it looked like when it was missed:

- The step that said an item is marked as done set the mark itself, and the next step read it back.
- A test said that the server refuses a repeated request. Only the double in memory refused it, and the real server took both.
