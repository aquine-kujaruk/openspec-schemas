---
name: screen-differs
over: screens
questions:
  - question: as-its-spike
    asks: Does the running page show what its approved spike shows, in each state the screen lists?
---

The page differs from the spike the person approved.

Open the spike and the running page side by side, at the same width. Compare them from top to bottom: what is there, in which order, with which words, and what stands out. Then take the page to each state its screen lists, such as empty, loading and each failure, and compare it with the same state of the spike.

Do it at a narrow width too. Data that is longer than the one of the spike is not a difference, but a text that is cut or a button that leaves the page is.

It is `clear` when you compared every state: name the line of the plan that holds the screen. It is a finding for each thing that is missing, added, moved or worded in another way: name the state, and what the spike shows as what was expected. A difference the plan asks for is no finding.

What it looked like when it was missed:

- The spike showed the total beside the action that uses it, and the page showed it at the end of the list.
- The spike painted what the page says when a list cannot be read, and the page stayed empty.
