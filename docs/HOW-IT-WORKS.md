# How it works

Plain-English notes on what the app does. Kept up to date as it is built.

## The idea

Nobody knows exactly how a semester will go. So instead of one forecast, the app plays out 1,000 possible semesters using your numbers and counts how many of them run out of money. If 320 of the 1,000 do, the risk is about 32 in 100.

## What happens in each week of a semester

1. Allowance comes in, if it is due. Sometimes it is one or two weeks late.
2. Weekly spending goes out. It is a bit different every week: never below zero, and big overspends are likelier than big savings. (This is a lognormal distribution.)
3. Any big cost due that week goes out.
4. There is a small chance of a surprise cost.

If the balance drops below zero at the end of any week, that semester counts as running out.

## Choices worth knowing

- **Same luck every time.** The random numbers start from a fixed seed, so the same plan always gets the same answer, and two plans can be compared fairly.
- **Why we say "about".** 1,000 semesters is a sample. For the example student, 30 other seeds gave answers from 30% to 35%.
- **When the next allowance is due.** The first prototype assumed 4 weeks. It matters a lot: for the example student the risk is about 32% if it is due in week 4 and about 3% in week 2. The app now takes the week as an input.
- **Odd numbers.** Blank or negative amounts count as zero. A cost due before week 1 is counted in week 1. A cost due after the last week is left out. In both cases the app returns a note saying so.

## Where the code is

- `src/model/model.ts`: the simulation
- `src/model/clean.ts`: makes typed-in numbers safe
- `src/worker/`: runs the simulation in the background so the page never freezes
- `src/model/model.test.ts`: the checks
