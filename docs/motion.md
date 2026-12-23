# Motion

How the dot gets through the homepage and the projects page, and how to give it another stop.

## The homepage

`journey.ts` smooths the scroll position into one playhead and hands every scene its own progress from 0 to 1. A scene answers two questions: what does it look like at this progress, and where is the dot. Between scenes the dot follows a line it draws on the page. Visitors who prefer reduced motion, or have no JavaScript, get the same sentence as plain sections.

### Add a scene

1. Add its clause to `CLAUSES` in `src/config/navigation.ts`, somewhere before the last one, whose scene ends the sentence and floods the page. The clause is also its address, and TypeScript now names every place that misses something.
2. Say in `scenes.ts` how long it is scrolled and which way the dot takes to it.
3. Draw it as an Astro component, place it in `Journey.astro`, and write its script, which `journey.ts` starts. `scripts/scene.ts` has what a script gets and what it answers.
4. If it has something to press, make that work without motion too, in `scripts/static.ts`.
5. Say it in the last sentence as well, in `Contact.astro`.

## The projects page

`scripts/tour.ts` leads the dot from the title past every project to the last sentence. It slips behind the dark screen of an exhibit, opens it and grows into a disc in that project's color. `scripts/wake.ts` tells the exhibit that it's its turn, and with `scripts/hand.ts` the dot shows there how it works, until a visitor takes over. Everything scrolls normally. With reduced motion or without JavaScript the exhibits are open from the start.

### Add a project

1. Describe it in `src/features/projects/data.ts`. Its texts, links, colors and place on the page, the first sentence and the data for search engines all come from there.
2. Build its exhibit as an Astro component with a `<Disc />`, something to try, and a dark screen that says which part is which: `data-glass` is the screen, `data-lights-up` the picture on it, and `data-sinks` whatever rises with the dot. `Project.astro` does the rest.
3. Load its script with `onApproach` and let it begin with `onWake`, both from `scripts/wake.ts`.
4. Name it in `EXHIBITS` in `Tour.astro`, and in the description in `src/pages/projects.astro`.

The third exhibit is the homepage itself in a small window, so it never goes out of date.
