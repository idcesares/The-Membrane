# Osmosis

Put one thing beside another. What they have in common crosses over, and a form begins there. Osmosis is how Membrane generates: the engine under its roots, its visuals and the pieces an agent makes on the spot.

[Try it with two photographs](../../examples/osmosis.html). Threads of color leave one, look for a similar color in the other and make a drawing between them. The photographs stay whole. Then switch to two words, and letters cross in their place.

## What can come in

| What comes in | Where it comes from | Where to see it |
|---|---|---|
| A question | A root and a *what if* | [Seven roots](roots.md), each with 128 versions |
| A material | Photographs, words, a series, a sound, a place | [Two photographs or two words](../../examples/osmosis.html) |
| An idea | A request, and an agent composing on the spot | [Generating on demand](generative.md) |

## Three steps

1. **Read.** Find what the material already has. It may be colors, light, proportion, letters or a gesture. Leave chance out of it.
2. **Cross.** See what exists on both sides. That goes through. What only one side has stops on the way, where people can see it.
3. **Give it a form.** Draw what crossed, at the size and in the place the material asks for.

The second step answers the third question of [Start from the idea](generative.md#start-from-the-idea): what crosses over?

## What stays the same

- The material is whole. A photograph keeps its frame and its colors. A word keeps its letters.
- The same material makes the same drawing.
- Every mark has a reason someone could point to.
- Whatever found no match is shown as it is. Two things can have little in common, and that is worth seeing too.
- The drawing is complete when it is still. Movement and touch show how it came about.

Everything else is open: the form, the color, the rhythm, the medium and how many things come in.

## Begin with a question

- What if the light of one side pushed the other?
- What if whoever has no match told the story?
- What if three things touched?
- What if what crossed over were a sound, a date or a place?

Bring your own, from the material in front of you. A pair of photographs may ask for threads. A pair of maps, a season of rain or a list of names may ask for something nobody has drawn yet.

## A film made this way

[One line, all the way through](../../examples/osmosis.html#osmosis-film-title) is what happens when an idea comes in. The idea is that a line never changes, and what comes with it decides what it becomes.

- **What crosses.** One line goes from arc to path, bar and route without ever leaving the frame. A dot falls out of the question and comes back as sea, rain and puddle.
- **What waits.** The map has no place for the puddle, so it stays outside, where people can see it, until the grid bends and lets it in.
- **What stays the same.** Every frame depends only on its moment in time, so the same code always makes the same film.

The scene is in [`scripts/motion/one-line`](https://github.com/idcesares/The-Membrane/tree/master/scripts/motion/one-line). Change what comes with the line and it becomes another film.

## Use the engine

[`osmosis.mjs`](../../examples/osmosis.mjs) knows nothing about the page around it. `readPhoto` and `readWord` turn a material into points. `cross` pairs what is alike and keeps what is left. `draw` returns SVG. For a new material, write another reader and keep the other two steps, or let the material suggest its own crossing.

For a piece generated in a sandbox, follow [the contract](generative.md#the-sandbox-contract) as well. For one that changes with time, see [Living Membrane](living.md).
