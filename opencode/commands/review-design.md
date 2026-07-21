---
description: Review a design doc or ADR before team discussion
---
Review the document at `$ARGUMENTS` before I discuss it with the team. Start by reading it with your Read tool so you can cite exact line numbers.

First, research how this problem is commonly solved elsewhere using authoritative documentation, engineering blogs, standards, and relevant case studies. I want to avoid reinventing established patterns.

Then:

1. Give me a practical mental model for the domain.
2. Explain common industry implementation patterns and important alternatives.
3. Distinguish hard requirements, product policy, risk controls, and operational concerns.
4. Assess what the design gets right.
5. Identify correctness gaps, ambiguous semantics, failure modes, and missing operational controls.
6. Prioritize findings by severity and cite exact document line references.
7. Walk me through the document section by section, highlighting where I should focus during review.
8. Separate engineering decisions from questions that require product, compliance, or operational input.
9. End with a concise list of questions I should bring to the design discussion.

Be pragmatic. Prefer the smallest correct design, account for hot-path latency and write costs, and distinguish launch blockers from worthwhile follow-up work. Do not edit the document unless I explicitly ask.
