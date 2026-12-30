---
name: acceptance-qa
description: "Acceptance check of implemented work against its plan: a quick self-run acceptance loop every round, a deep check with real-browser evidence only on request. Use after an implementer agent reports done, or when the user asks whether implemented work is correct or has logic gaps."
---

Acceptance is the planner's independent layer. The implementer has already self-checked; your job is to find what its checks cannot see. Treat every claim in its report as a **hypothesis** until you hold **evidence** for it.

## Quick check (every round, the default)

You are the acceptance reviewer; the user only does a final check once you report the round as done. Each round favours speed, but you own the verdict:
1. Re-run the project's existing tests/harnesses; anything touching money (prices, totals, the plan's golden-path numbers) must pass here, since that is cheap text and a money bug must never slip through.
2. Shoot the screens that show this round's work items (usually 2–4) in one batched command, and run the overflow and end-marker probes on them.
3. Look at each image against each numbered item of this round and the plan's exact strings for those items. Note every mismatch or breakage.
4. Any fail goes to the **same implementer** via `send_message` (using its `conversationId` so it keeps its context), batched into one message: item, what you saw, what the plan says. Re-shoot and re-check only the failed items when it reports back; repeat until all pass.
5. Only then report to the user with the image paths: what changed, what the implementer fixed in the loop, anything needing their decision. Their feedback goes to the same implementer the same way.

## Deep check (only when the user asks)

Run the Steps below in full only when the user asks whether everything works or whether any logic gaps remain. Scale step 4 by risk:
- **Light**: the work only changes look and layout. Step 4 is: shoot and view every touched screen, and run the probes.
- **Full**: the work touches money, prices, payment, permissions, data writes or business rules. Step 4 is every bullet below, and you walk the golden paths yourself.

## Steps

1. **Load the contract.** Read the plan's numbered work list, its keep-as-is list, and its done criteria, then the implementer's report. Done when you can name, for each numbered item, what observable change proves it.

2. **Scope the diff.** Run `git diff --stat` and read the diff. Done when every numbered item maps to a change, and every change maps to an item (anything else is scope creep, and anything on the keep-as-is list that moved is a regression).

3. **Re-run the cheap checks** the project already has (tests, typecheck, lint, harnesses). Done when they pass on your run, not on the report's word.

4. **Gather independent evidence**, the part the implementer cannot fake:
   - **UI**: shoot every touched screen and sheet, top and bottom, in one batched shell command (or ask the implementer for that shot set via `send_message` when the screens need long setup). Look at each image against each item.
   - **Layout facts** a picture hides: run the overflow and end-marker probes yourself on every touched scrolling screen that has a fixed bar. They print text, so they are cheap.
   - **Copy**: spot-check exact strings against the plan, in every locale the project ships.
   - **Data claims** in the report ("X includes Y", "price is Z"): verify against the source data, since implementers misstate facts.
   - **Golden paths** in the plan (fixed inputs with expected numbers): walk them and compare digit by digit (Full level).

   Light level is done after the first two bullets. Done when every numbered item and every done criterion has a pass or fail backed by evidence you produced.

5. **Close the loop.** For each fail, send concrete findings (item number, what you saw, what the plan says) to the same implementer with `send_message`, then re-check only the failed items once it reports back. Done when every item passes, or the remaining fails need a decision from the user.

6. **Report** to the user in their usual format: what passed, what was fixed in the loop, what you could not verify, what needs their decision. Leave committing to the user's explicit request.

## Screenshot and probe scripts

Both live in `./scripts/` (inside this skill directory, e.g. `~/.gemini/config/plugins/claude-workflow/skills/acceptance-qa/scripts/`) and need only Node and an installed Chrome (or set `CHROME=`). They inject a snippet into a copy of a local HTML page, wait for fonts, then drive the page. The header comment of each file lists every option.

- `shoot.js --page app.html --out shots/step2 --device 390x844 --snippet s.js --offsets 0,99999 --scroller '.scroll'` gives one stitched image of the screen at the top and at the bottom.
- `probe.js --page app.html --device 390x844 --snippet s.js` prints what the snippet passes to `qaReport(...)`. Built in: `qaReport(qaOverflow('#root'))` lists elements sticking out horizontally; `qaReport(await qaEndMark('.scroll', '.bottom-bar'))` says whether the last content is fully visible above the fixed bar.
- Snippets get `clk(sel)`, `typ(sel, v)` (fires input), `chg(sel, v)` (fires change), `wait(ms)` and `$q(sel)`, and may use `await`. Define project-specific helpers at the top of the snippet. A snippet that throws shows a red `QA ERR` banner on the image and an `ERR` line from the probe.
- Keep snippets and images in the session scratchpad, never in the repo.

## Gotchas

- **jsdom and unit tests cannot see layout.** A green harness says nothing about overlap, clipping or width; only a real browser does.
- **Headless Chrome will not render narrower than about 500px**, so a plain `--window-size=390,...` silently gives a 500px-wide page. Use `--device`, which renders inside an iframe of the exact size.
- **Fonts load late** and shift text after first paint. The scripts await `document.fonts.ready`; keep that if you write your own.
- **Smooth scrolling never advances in headless Chrome**, so `scrollIntoView({behavior:'smooth'})` looks like "the tap did nothing". Before calling it a bug, re-run with the snippet line `const _si=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(o){return _si.call(this,{...o,behavior:'auto'})};`.
- **Pages that re-render on every action** replace the DOM: look elements up again after each click instead of holding a reference from before it.
- **Pages served by a dev server** (React, Next.js…): `shoot.js --url` takes a plain screenshot but cannot inject a snippet. If the project already has Playwright or Puppeteer, drive the flow with that instead.
