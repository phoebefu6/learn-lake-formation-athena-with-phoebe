<!-- learn-with-phoebe hub banner -->
> ### 📚 Part of [**Learn with Phoebe**](https://phoebefu6.github.io/learn-with-phoebe/)
> The shelf of 216 free, hands-on courses on AI, data, and the craft around them. **[Browse every course ↗](https://phoebefu6.github.io/learn-with-phoebe/)**
<!-- /learn-with-phoebe hub banner -->

# Learn Lake Formation & Governed Athena with Phoebe

Six 45-minute sessions on governing an AWS data lake: AWS Lake Formation grants and LF-Tags, personal data handled
by column, row and cell, Amazon Athena workgroups with byte limits, app roles with no side door, and the CloudTrail
evidence that proves who read what. Second course of a seven-part AWS data platform series, by Phoebe Fu.

One question runs through every session: for this person or app, running this query, what comes back, what does it
cost, and what proves it?

## Sessions

1. Who sees what, the AWS way
2. LF-Tags: grant by label, not by table
3. PII by column, row and cell
4. Athena workgroups and byte limits
5. Read-only SQL roles apps cannot escape
6. Audit and the access bench

## How it works

Static HTML, no build step. Open `index.html`, or serve the folder with any static server. No AWS account is
needed: commands and policies are walkthroughs labelled illustrative, and the exercises run in the page.

The access bench (`assets/lfa-live.js`) computes on real rows: 3,000 orders, their customers and payments from the
Brazilian E-Commerce Public Dataset by Olist (Kaggle, CC BY-NC-SA 4.0), standing in for the constructed Ironbark
Freight case. Personas, tags, grants, filters, workgroups and the bytes model are constructed and labelled on the
widget. `materials/lfa_reference.py` recomputes every number independently; `materials/compare-ladder.py` checks the
two agree.

AWS behaviour was read from the AWS documentation on 2026-11-30. These products change often: re-check a limit or a
price before you rely on it.
