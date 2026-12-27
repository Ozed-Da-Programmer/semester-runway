# Semester Runway

**[Try it live](https://ozed-da-programmer.github.io/semester-runway/)**

Shows a student the chance their money runs out before the semester ends, when it could happen and what would help most.

![A student in a paper boat on a sea of coins, with a button to start](docs/images/start.png)

| If the money runs out | The real risk | A plan that works |
| --- | --- | --- |
| ![The boat stuck on dry sand in week 9](docs/images/aground.png) | ![100 small boats, 40 of them aground](docs/images/answer.png) | ![The easiest plan, with the student in a graduation cap](docs/images/plan.png) |

These show the example student built into the app, not a real person.

- **Sail your semester.** You are in a paper boat and the sea is your money. Answer six short questions, then see if you stay afloat.
- **Make it you.** Choose your sailor's skin, hair and top, then sail for the campus island. A quiet, original ukulele tune plays along, with a volume slider and mute.
- **See the real risk.** 1,000 possible semesters, shown as 100 boats you can count.
- **Find your best plan.** Tests 189 mixes of spending, work and fee payments, and picks the easiest safe one.
- **Sail the same hard semester again.** With your plan switched on, and the same luck as before.
- **Follow it every week.** One safe spending number, updated by a quick check-in, with a calendar reminder.
- **Compare ways to pay school fees.** At once, in parts, by borrowing or by working, with the full cost of each.
- **Share your result.** A picture to post or send, made on your device, with no money amounts on it.
- **Works in any currency, no sign-up.** It guesses yours from your device's clock, and one tap changes it. Your numbers never leave your device.

Built for Cosmo Hacks 2026. The first working version is in `reference/prototype.html`.

## Run it

```
npm install
npm run dev      # open the site while working on it
npm test         # model checks
npm run e2e      # browser checks at phone and laptop sizes (needs Google Chrome)
```

How the numbers work, in plain English: [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md)

## AI use

Claude (Anthropic) suggested the idea and wrote the prototype, the simulation and its tests. In this rebuild, Claude Code also writes the code, tests and documentation, and drew the visual directions. Tony Osaze Praise, a Statistics student at the University of Lagos, leads the project and makes the decisions.
