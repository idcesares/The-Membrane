# Visual review rubric

Review the rendered page, slide, image or PDF. Passing the build establishes useful technical facts; the review below checks what a reader receives. Answer each question with evidence from the actual output, and fix a failed check before handoff. The last column shows a common way to miss each one, because a miss is often easier to recognize than a success.

| Check | Question | What a miss looks like |
|---|---|---|
| Purpose | Within a few seconds, can someone identify the subject and the main idea or next action? | Several things compete, or the title names a topic and the point comes three paragraphs later. |
| Hierarchy | Is the first read obvious, followed by a clear supporting element? Do headings, labels and body copy have distinct roles? | Everything is bold, or a label is as loud as the heading above it. |
| Register | Do the human/digital choices match the meaning? Would labels and structure still explain the relationship without color? | Terracotta and teal alternate as decoration. Remove the color and the relationship is gone. |
| Composition | Does the arrangement reveal what the reader came to see? Check alignment, spacing and rhythm with the defaults. What does each adjustment make clearer? | Centered blocks of equal size, in an order that could be shuffled without anyone noticing. |
| Grouping | Cover the words and ignore the color. Can you still tell [what belongs together](roots.md#gather)? | Every gap is the same, so boxes and lines do the work that space should do. |
| Density | At the intended viewing size, is every label and qualification readable? Was copy edited or content split before type was shrunk? | Type got smaller until the text fit. |
| Evidence | Are methods, sources, uncertainty and limitations near the claims they qualify? Are every sample figure and illustrative scenario visibly identified? | A number has no source, or a sample figure looks like a real result. |
| Contrast | Do text and controls meet the specification in both themes, including on tinted surfaces, gradients and interaction states? | Light mode passes and a tinted card in dark mode was never looked at. |
| Access | Can someone follow the reading order and operate every control with a keyboard? Are focus, labels, touch targets and diagram equivalents present? | The mouse reaches something that the keyboard skips, or a drawing carries a fact that no text says. |
| [Liveness](generative.md#liveness-through-interaction) | What would the reader lose if the control disappeared? Try one gesture, then pause. Is the result still clear? | The control changes the picture and nothing about what the reader understands. |
| Progressive usefulness | Delay a drawing or result. What can someone already read or do? Are gaps clear? Check that choices and focus survive when the rest arrives. | A blank area with a spinner, or a late result that takes away focus and the choice already made. |
| Adaptation | Does the page reflow at 360px and with enlarged text? Does reduced motion preserve the complete information and usable state? | The page scrolls sideways at 360px, or reduced motion leaves a step out. |
| Export | Are margins, type, images and page breaks intact in the actual exported file, with no clipping and with sample labels still visible? | The preview looked right and nobody opened the file. |

For a page, check both themes at a phone width and a large screen. For fixed artwork, review its intended size and the smaller size at which it will be encountered. For a deck, inspect every canvas and the exported pages, not just the cover. The 30-word default applies to calm spoken slides; an evidence canvas can be denser if its hierarchy, qualifications and readable type hold up.

If a check does not apply, record why. For example, a static PNG has no keyboard controls, but still needs an accompanying text description when shared on a platform that supports one. A print-only piece needs a print contrast/readability review rather than a dark-mode variant.

At handoff, name the composition choice, what was checked, and any sample content still needing replacement. Distinguish automated checks from visual judgment; neither substitutes for the other.
