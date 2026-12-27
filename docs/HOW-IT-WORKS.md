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

## The screens

You are a student in a paper boat. The sea is your money.

- **Questions.** Six short ones, one per screen. The sea moves as you answer. This part is simple arithmetic ("on paper"), not the simulation, and it leaves out late money and surprises.
- **Voyage.** One real semester out of the 1,000, week by week. If any run out, we pick one that runs out in the usual week, and label it "a hard one". Running out leaves the boat on the sand. Reaching the end earns the student a graduation cap. So does any plan at 10 in 100 or lower.
- **Answer.** 100 of the 1,000 semesters as small boats. They are picked so the number aground always equals the number in the headline. Those aground are kept together, because studies found that scattered ones make a risk look bigger than it is.
- **Best plan, fees, your plan.** One decision per screen. Each choice reruns the 1,000 semesters, and the sea and the student's face change with the risk.

## Finding the best plan

The app tries every mix of:

- spending 0% to 40% less, in steps of 5%
- working 0 to 12 hours a week, in steps of 2
- paying fees at once, in 3 parts, or with a loan

That is 9 x 7 x 3 = 189 plans, each tested on the same 1,000 semesters. A plan is "safe" if 10 or fewer semesters in 100 run out. Among the safe ones, the easiest has the lowest effort score: 1 point for each 5% cut, each 2 hours of work, or splitting the fees, and 6 points for borrowing. **These points are our own judgement**, not a scientific scale. Borrowing scores high because it costs money and has to be repaid.

It is fast because all the random numbers are drawn once and reused for every plan. A test checks that this shortcut gives exactly the same risk as the full simulation.

## Sailing again with your plan

Every semester has its own fixed random numbers, so we can replay **the same one** with the plan switched on. Late allowances and surprise costs happen in the same weeks as before. Nothing is staged: if the plan would not have saved that semester, the boat still runs aground. A test checks that the easiest plan does rescue the example semester in all 53 currencies that have example numbers.

## The weekly number and check-in

"Keep to" is the most you can spend each week while staying at 10 in 100 or lower, rounded down. It is never shown higher than your own plan. At a check-in you type what you have left. The app drops the finished weeks, starts again from your real balance and finds the number again. "Usually has by now" means the middle result of the 1,000 semesters at that week.

If an allowance is due but has not arrived, the app does not know that, so leave it out and check in again when it lands. The reminder is a calendar file made on the device. It holds the site's link and no amounts of money.

## Ways to pay fees

- **At once:** the full fee leaves in the week it is due.
- **In 3 parts:** three equal payments, 4 weeks apart, or closer if the semester ends sooner. A school's extra charge can be added.
- **Borrow:** the loan pays the fee, so nothing leaves during the semester. That makes it look very safe, so the app always shows the total owed afterwards. Interest is simple and monthly.
- **Work:** the fewest hours a week, up to 20, that bring the risk to 10 in 100.

## Currency

Any currency the browser knows can be used. The first guess comes from the device's time zone. The example numbers are resized for each common currency so they look sensible. **They are not exchange rates**, and the app never converts a student's own numbers.

## The share picture

The picture is drawn on the student's own device, so nothing is uploaded. It shows the risk, hours and percentages, but never an amount of money. The words are chosen in `src/results/words.ts`. It only says a plan helped if the risk really went down.

## The sailor, the island and the sound

The student can change how the sailor looks. The choice stays in this browser. The campus island gets closer each week, and on the results screens it is close when the plan is safe. Quiet music starts after the first tap, because browsers do not allow it sooner. It can be turned down or muted at any time, the choice is remembered, and it pauses when the page is hidden. The music is an original 16-bar ukulele loop written for this app in `src/scene/music.ts`. The other sounds are made from tones and noise in `src/scene/sound.ts`, so there are no audio files and nobody else's copyright.

## The water

The surface is a row of 28 points joined by springs. A payment pushes some points and the push spreads along the row. Only a thin strip along the surface is redrawn each frame. The deep water below just slides up and down, which keeps cheap phones smooth. The boat sits on the surface and tilts with its slope. All the drawings are code (SVG), so there are no image files to download.

## Where the code is

- `src/model/model.ts`: the simulation
- `src/model/clean.ts`: makes typed-in numbers safe
- `src/model/fast.ts`: the quick version used to compare many plans
- `src/model/choices.ts`: school fees, choices and the plan finder
- `src/model/checkin.ts`, `src/trip.ts`, `src/Following.tsx`: following a plan week by week
- `src/model/currency.ts`: currencies and example numbers
- `src/scene/`: the sky, the sea and the boat
- `src/steps/`, `src/Voyage.tsx`, `src/results/`: the questions, the voyage and the results
- `src/worker/`: runs the simulation in the background so the page never freezes
- `src/model/*.test.ts` and `e2e/`: the checks
