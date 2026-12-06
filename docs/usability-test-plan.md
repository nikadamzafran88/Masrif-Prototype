# SKEB modules: usability test plan

Status: plan only. No real users have been tested yet. This document is what to run with real people before launch. The accessibility checks in the last section were run on the prototype.

## 1. Goals

1. Find where first-time users get stuck, hesitate or make mistakes in the six modules (Islamic, Takaful, Smart Money, Market, Family, Education Fund).
2. Check that people trust the money steps (escrow, refund, allowance, payment limits) and understand what happens next.
3. Produce a ranked list of fixes before the backend work starts.

## 2. Who to test

Five to eight people per round. Five finds most of the serious problems; run a second round after fixes.

| Group | Why | Count |
|---|---|---|
| Student, 18 to 25, uses e-wallets daily | Market, Education Fund, Smart Money | 2 |
| Parent with a child aged 12 to 17 | Family | 2 |
| Adult, 35+, less comfortable with apps | Islamic, Takaful, plain-language check | 2 |
| Screen-reader or large-text user | Accessibility, any module | 1 or 2 |

Recruit by task fit, not by friendliness. Do not use the team or the developers.

## 3. Setup

- Device: the participant's own phone if possible, otherwise a phone-sized window (390 x 844) on the deployed prototype.
- Reset sample data before each session (Settings, reset demo data) so every person starts from the same state.
- Tell the participant it is a prototype with sample data and that the app is being tested, not them.
- Ask them to think aloud. Do not help or explain. If they are stuck for 2 minutes, note it as a failure and give a neutral hint ("what would you try next?").
- One facilitator, one note-taker. Record the screen and audio only with written consent.
- 45 minutes per session: 5 minutes intro, 30 minutes tasks, 10 minutes questions.

## 4. Tasks

Give each task as a goal, never as the name of a button. Pick four to five tasks per person, rotating so every task gets at least three attempts.

| # | Module | Task (read aloud) | Success looks like | Watch for |
|---|---|---|---|---|
| 1 | Islamic | You want to give RM 20 to a cause you care about. Do it and find your receipt. | Gift made, receipt opened | Finding where giving starts; confusing zakat with sadaqah |
| 2 | Islamic | Check if you may qualify for zakat help. | Eligibility result read and understood | Reading level of questions; trust in the answer |
| 3 | Takaful | Find out what cover costs for you and buy it. | Plan chosen, payment done | Understanding what is covered; price clarity |
| 4 | Takaful | Something went wrong and you want to make a claim. | Claim submitted | Document upload; knowing the claim status |
| 5 | Smart Money | Find out where most of your money went this month. | Top category named correctly | Reading the chart; finding the saving goal |
| 6 | Smart Money | Start a learning path and earn a badge. | Path started, lesson done | Motivation; the single Badges button |
| 7 | Market | Buy a halal-certified item from a shop. | Order placed, escrow understood | Search, filters, cart, address, payment |
| 8 | Market | The item has not come and you want your money back. | Help screen reached, refund requested | Finding Get help; trust in escrow wording |
| 9 | Market | You are a student. Find the cheapest notebook. | Student price found | Student deals shelf vs search |
| 10 | Family | You are a parent. Set RM 50 weekly pocket money for your child. | Allowance saved | Presets; understanding the schedule |
| 11 | Family | Your child keeps buying games. Stop that. | Games blocked | Finding limits; understanding what a block does |
| 12 | Family | You are the child. Pay for a bus top-up, then a game. | Bus ok, game declined with a clear reason | Reading the decline message; asking for money |
| 13 | Education Fund | Find a scholarship you can apply for and apply. | Application submitted | Matching, documents, reading the declaration |
| 14 | Education Fund | Your offer arrived. Accept it and see when money comes. | Offer accepted, schedule read | Understanding instalment dates |

## 5. What to measure

Per task:

- Completion: done without help, done with a hint, failed.
- Time on task (seconds).
- Errors: wrong taps, back-outs, wrong screens entered. Count each.
- Confidence: after each task ask "How sure are you that it worked?" 1 (not at all) to 5 (completely sure).

Per person, at the end:

- SUS (System Usability Scale), the ten standard questions, scored 0 to 100. Under 68 is below average.
- Three questions: What was clearest? What was most confusing? Would you trust this with your own money? Why or why not?

Targets for this round:

| Measure | Target |
|---|---|
| Completion without help | 80% or more of tasks |
| Median time, simple task (1, 5, 10) | under 90 seconds |
| Median time, longer task (3, 7, 13) | under 4 minutes |
| Confidence | average 4 or more |
| SUS | 75 or more |

## 6. Severity and what to do with findings

Rate each problem found:

| Level | Meaning | Action |
|---|---|---|
| 4 Blocker | Cannot complete the task, or money or trust is at risk | Fix before next round |
| 3 Major | Completes with difficulty, or 3 or more people fail | Fix in this release |
| 2 Minor | Slows people down, no failure | Schedule |
| 1 Polish | Preference or small wording | Backlog |

A problem seen by two or more participants is a finding. A problem seen once is a note. Write findings as "Participant did X, expected Y, saw Z", never as opinions.

## 7. Accessibility checks to repeat with real assistive technology

Run on a real phone with TalkBack (Android) or VoiceOver (iOS), plus a hardware keyboard on desktop:

1. Every screen can be completed with the screen reader only, in a sensible reading order.
2. Every button and field has a spoken name (done in the prototype: no unnamed controls).
3. Errors and results are announced (status and alert regions exist on error messages).
4. Dropdowns open and select with the keyboard (arrow keys, Enter, Escape).
5. Text size at 200% does not clip or hide actions.
6. Colour is never the only signal (chips also carry words).

## 8. Checks already done on the prototype (not a substitute for the tests above)

Date: 6 December 2026. Method: scripted scan in the built-in browser at 390 px wide, light and dark themes.

- Colour contrast (WCAG AA, 4.5 to 1 for normal text): the six modules were scanned on their main screens in both themes. The scan found a real dark-mode bug (green and red backgrounds stayed light under light text, so chips such as Active, Done and Declined were unreadable) and a few weak greys. All were fixed. Screens deeper in each flow (checkout, claim forms, application steps) were not scanned and should be rechecked.
- Names: every button, link and field in the scanned screens has an accessible name.
- Headings: each module screen uses level 2 headings under the page title.
- Focus: buttons and inputs show a visible focus ring; the search box now shows one on its outer shape.
- Structure: Market offers and categories were marked as lists of buttons, which screen readers read incorrectly; they are now plain groups with a label.
- Not checked: real screen readers, text zoom, reduced motion, colour-blind simulation.

## 9. Output

After each round, one page with: participants (no names), task completion table, SUS, top ten findings ranked by severity with a proposed fix, and what to retest.
