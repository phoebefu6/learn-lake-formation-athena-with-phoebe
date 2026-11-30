# Agent brief - shared by every fan-out page of learn-lake-formation-athena-with-phoebe

Filled from `~/.claude/skills/course-builder/references/agent-brief.template.md` on 2026-11-30. Internal build
document: never link it from an audience page.

You are writing ONE static HTML session page. No servers, no npm. **If your target file already
exists on disk, do not write it; report that and stop.** Write the file, return its path and one
line of coverage. No HTML in your reply.

## Read first, in this order

1. The template page. Copy its structure, classes, SVG grammar and quiz markup EXACTLY, including
   4 options per quiz question:
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-lake-formation-athena-with-phoebe/courses/01-who-sees-what-the-aws-way.html`
   For rhythm and the bench's voice, also skim
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-lake-formation-athena-with-phoebe/courses/06-audit-and-the-access-bench.html`.
2. The source map: every verified fact, its tier, per-session coverage, the seams, and the bench canon. Use
   ONLY its facts and numbers; never invent a statistic; if a fact is missing, teach the uncertainty.
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-lake-formation-athena-with-phoebe/materials/official-course-map.md`
   The fact ids it cites (P-F.., T-F.., A-F..) point into `materials/facts-lf-permissions.md`,
   `materials/facts-lf-tags-filters.md` and `materials/facts-athena.md` in the same folder: grep them for the
   exact quote and URL of any fact you use.
3. The stylesheet `:root` block for the palette tokens:
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-lake-formation-athena-with-phoebe/assets/style.css`

## Page skeleton (keep every component)

toolbar (crumb EXACTLY "learn-lake-formation-athena-with-phoebe / Session N of 6", #toggle-all, #zoom-toggle) ·
masthead (eyebrow "Learn Lake Formation &amp; Governed Athena with Phoebe · Session N of 6", h1 with one
`<span class="accent">`, .sub, .chip-row with the level chip (🟢 Foundations for 2, 🟡 Core for 3, 🟠 Stretch for
4 and 5), two `.chip.audience` chips as in the template, `.chip.time` "45 min", .agenda a1-a4) · main.wrap ·
section#intro (Part 0: kicker, .lede, .legend pills copied from the template, .callout.win "★ What you walk out with
tonight") · 3 Parts, each `section.section#part-N` with section-kicker (klabel "Part N · covers ...", h2,
`.tag.concept "N min live"`), a `.lede`, ONE figure, `details.card` accordions (summary: `.mode.live` or
`.mode.self`, title, `.mini`, `.caret ▶`), at least one `.callout.example` with `span.ex-pill` "Real world" per Part ·
section#demo-1 Build-along (kicker `.tag.demo "★ 22 min · everyone builds"`, .lede, ONE figure, `.steps > .step`,
each step a `<p>` and, where it has code, JSON, a command or computed output, a `.prompt-box.good` carrying a
`span.label` BELOW the `<p>`; the widget `<div class="lfa-bench" data-mode="..."></div>` goes inside one step, below its `<p>`)
· section#exercise Homework (ol, 4 items) · section#quiz (3 x `.quiz-q data-answer="0-based"`, `p.qtext`, FOUR
`button.qopt` "A · ..." to "D · ...", `p.qwhy`; one `p.quiz-score` after the last; vary which letter is right) ·
section#official, h2 EXACTLY "What this session teaches, and where it came from", `.covered > .covered-row` (pill
solid ✓ / light ◐ + name + note), then the `.mono` line EXACTLY "Every fact on this page, and its verification tier,
is recorded in the course's source map." · section.cheat#cheatsheet (h3 "Session N cheat sheet <span>· pin
this</span>", .grid-2 of six .cheat-item) · `.callout.next` with `.nx-pill` "Next session" · footer.pagefoot ·
scripts, in this order: `<script src="../assets/lfa-sample.js?v=1"></script>`
`<script src="../assets/lfa-live.js?v=1"></script>` `<script src="../assets/app.js?v=2"></script>`.

Head: the template's social meta block with this page's own title/description/url (og:image stays
`https://phoebefu6.github.io/learn-lake-formation-athena-with-phoebe/assets/og-cover.png`);
`<title>Session N · <Title> - learn lake formation athena with phoebe</title>`;
`<link rel="stylesheet" href="../assets/style.css?v=4">`. Nothing else external.

First `details.card` in the FIRST Part is `open`; no other. Sentence case headings. Warm practitioner voice,
concrete, never dry. Inside prompt-boxes escape `&` `<` `>`. 450 to 650 lines is guidance about depth, never a
target: never collapse whitespace, dissolve a list into a paragraph, or drop a component to fit.

## Hard rules (a violation is rework)

- NEVER an em dash or en dash, anywhere (prose, code, aria-labels, comments). Hyphen only.
- No meta text: never "this course", "in this course", "the course teaches", "banned here". State the professional
  norm directly with its reason. The two exact estate phrases above are the only self-references; "session 5"
  cross-references are fine.
- Attribution "by Phoebe Fu". Never "built with" a tool.
- Every number comes from the map or is labelled constructed. Every number you say the widget prints must be one in
  your outline below (they were computed by the engine). For illustrative command output print "illustrative, not run
  against AWS", never invented outputs as if run.
- Contested or missing evidence: teach the disagreement; never resolve what the documentation has not. The map's
  "Contested or unresolved" list names them.
- Facts the map marks as read at source may be stated plainly with "the AWS documentation says"; anything else is
  "reported" or cut.
- NEVER "lottery" or "lotteries". No cross marks anywhere (no ✗ ✘ ✕ ❌ ×): label states in words. A tick ✓ in the
  coverage pills is fine.
- Default to the English word; no Chinese terms.
- Titles, widget ids and class names must not collide with siblings. Banned titles: "Who can see what, and who
  decided", "Row-level security", "Column security and dynamic masking", "The policy bench", "Athena: pay per byte
  scanned", "IAM policies as code", "Who can touch what", "Classify, then mask", "Least privilege people can actually
  work with". Do not create new CSS classes; use only classes that exist in style.css and the template.
- Running case: label "Constructed Ironbark Freight example" at least once in the build-along lede. Account id
  111122223333 only. Region ap-southeast-1. Never a real company as Ironbark's employer or client.
- Audience has NO AWS account: never tell the learner to log in or run something in their account. Commands and JSON
  are walkthroughs to read, labelled illustrative.
- Do not teach: cross-account sharing, GitLab, Scalr, a data app, an agent platform. Name them only as "elsewhere in
  the series", no links.
- IAM policy syntax, explicit-deny semantics, the Glue catalog and Athena pay-per-byte basics belong to learn-aws:
  link, do not reteach. RBAC/ABAC and masking concepts belong to learn-data-access-control: link once.

## Figure grammar (hand-drawn, every figure)

Palette, ONLY these hexes (no invented greys): `#4F796E` (accent) `#2B4A42` (deep) `#456C62` (mid) `#BCD5CD` (soft)
`#EDF5F2` (tint) `#1A2925` (ink) `#4D605A` (muted) `#C5D3CE` (faint) `#E1EBE7` (hairline) `#F0B260` (apricot
contrast fill) `#6B3C00` (contrast ink) `#FDF1E2` (apricot tint) · `#FFFFFF` · universal reds `#991B1B` `#FEF2F2`
`#FCA5A5` only for a wrong-way panel.

- `<figure class="zoomable">` > `<svg viewBox="0 0 880 H" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="the
  data, not the shape">` > `<defs>` + `<style>` + content, then `<figcaption>🔍 Click to zoom - takeaway</figcaption>`.
  Grow H, never W.
- Prefix unique per figure, used for every class and id: `w<session><letter>` (session 2: w2a, w2b, w2c, w2d;
  session 3: w3a..w3d; session 4: w4a..; session 5: w5a..). Never reuse w1*, w6*.
- `<defs>` holds, with prefix P: a wobble filter `id="PSk"` (`feTurbulence type="fractalNoise" baseFrequency="0.02"
  numOctaves="2" seed="<int>"` + `feDisplacementMap scale="2.4" xChannelSelector="R" yChannelSelector="G"`, `x="-3%"
  y="-3%" width="106%" height="106%"`), when needed a hachure pattern `id="PHc"` (7x7 userSpaceOnUse, rotate(-38), one
  accent line, opacity .5), an open arrowhead `id="PAr"` (path `M1 1 L9 5 L1 9`, fill none, ink stroke 1.6). ALL
  shapes sit inside ONE `<g filter="url(#PSk)" fill="none" stroke="#1A2925" stroke-width="2" stroke-linecap="round"
  stroke-linejoin="round">`; rects carry a tiny rotation (-4 to 4 degrees for hand-placed items, under 1 for panels).
  Fills: white, tint #EDF5F2, the hachure for "the data", and apricot #F0B260 ONLY for the one thing the figure is
  about. Text classes, defined in the figure's `<style>`: `.PH` 800 12px ink heading · `.PL` 600 12px ink label ·
  `.PS` 400 11px muted · `.PB` 800 11px #6B3C00 · `.PV` 800 16-20px deep value · `.PW` 800 12px white on a dark fill
  · `.PA` 700 11px accent caption · `.PN` 400 12px muted note. Text colour ALWAYS through a class, never a `fill=`
  attribute on `<text>` (a CSS rule beats the attribute). Text on an apricot fill uses `.PB` or ink, never muted.
- ALL `<text>` outside the filtered group, font `Inter, sans-serif` (monospace `ui-monospace, Menlo, monospace` for
  code), never below 10.5px.
- Fit: max chars ≈ (box width - 20) / 7 at 12px, 6.4px/char at 11px; full-width note under 110 chars; 40px between
  neighbouring point labels; bottom note 22px below the last row, H clears it by 8px. Keep every label inside its box
  with 12px to spare on the right. No line or arrow may cross a label. When in doubt, shorten.
- Floor: one figure per Part plus one in the build-along. Draw the MECHANISM (tag values flowing database -> table ->
  column with an override; a data cell filter cutting a grid of rows x columns; bytes scanned against a limit line; a
  role's two paths to S3, one through Lake Formation and one around it), never a metaphor literally, never decoration.

## Voice and honesty

Every Part gets a real-world story from the map's facts, written as "the AWS documentation says ..." or as a myth the
docs correct. Constructed cases say "constructed". The bench and widgets run on real Olist rows (CC BY-NC-SA 4.0);
personas, tags, grants, filters, workgroups and bytes are constructed or modelled: say so where you quote them.

## Cross-links (absolute URLs)

- learn-aws deep dive 2, IAM policies: https://phoebefu6.github.io/learn-aws-with-phoebe/courses/b2-iam-policies-as-code.html
- learn-aws deep dive 3, Glue catalog: https://phoebefu6.github.io/learn-aws-with-phoebe/courses/b3-the-glue-catalog.html
- learn-aws deep dive 4, Athena pay per byte: https://phoebefu6.github.io/learn-aws-with-phoebe/courses/b4-athena-pay-per-byte.html
- learn-aws deep dive 8, IAM and cost bench: https://phoebefu6.github.io/learn-aws-with-phoebe/courses/b8-the-iam-and-cost-bench.html
- learn-data-access-control (concepts): https://phoebefu6.github.io/learn-data-access-control-with-phoebe/ ; row-level:
  https://phoebefu6.github.io/learn-data-access-control-with-phoebe/courses/b3-row-level-security.html ; roles and attributes:
  https://phoebefu6.github.io/learn-data-access-control-with-phoebe/courses/a2-roles-and-attributes.html
- learn-medallion-lake-aws (Gold tables): https://phoebefu6.github.io/learn-medallion-lake-aws-with-phoebe/courses/05-gold-tables-people-query.html
- learn-aws-foundation roles and trust: https://phoebefu6.github.io/learn-aws-foundation-with-phoebe/courses/04-roles-trust-and-oidc.html ;
  CloudWatch: https://phoebefu6.github.io/learn-aws-foundation-with-phoebe/courses/06-cloudwatch-and-the-reachability-bench.html
- learn-amazon-quick (Lake Formation reaches only direct Athena queries): https://phoebefu6.github.io/learn-amazon-quick-with-phoebe/courses/02-cost-data-path-controls.html
- Hub: https://phoebefu6.github.io/learn-with-phoebe/

## Footer chain and session titles

Footer left: "Session N of 6 · learn-lake-formation-athena-with-phoebe · by Phoebe Fu &nbsp;·&nbsp; 📚 <a href="https://phoebefu6.github.io/learn-with-phoebe/">Learn with Phoebe ↗</a>"
Footer right: "<a href="0(N-1)-....html">← Prev: <title></a> &nbsp;·&nbsp; <a href="0(N+1)-....html">Next: <title> →</a>".

Session titles and files (exact, sentence case, one accent span in h1):
1. `01-who-sees-what-the-aws-way.html` · Who sees what, the AWS way
2. `02-lf-tags-grant-by-label.html` · LF-Tags: grant by label, not by table
3. `03-pii-by-column-row-and-cell.html` · PII by column, row and cell
4. `04-athena-workgroups-and-byte-limits.html` · Athena workgroups and byte limits
5. `05-read-only-sql-roles-apps-cannot-escape.html` · Read-only SQL roles apps cannot escape
6. `06-audit-and-the-access-bench.html` · Audit and the access bench
