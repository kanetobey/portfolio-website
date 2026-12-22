# Deal-in cards

Cards land one after another, each from a slight angle that leans toward
the middle of the grid, like cards dealt onto a table.

## Use

```html
<link rel="stylesheet" href="deal-in.css">
<div data-deal>
  <article>…</article>
  <article>…</article>
</div>
<script src="deal-in.js"></script>
```

The cards are the container's direct children, or, if any descendants are
marked `data-deal-card`, exactly those. Hidden cards are skipped.

| | |
| --- | --- |
| Trigger | Each card is dealt when it scrolls into view. Cards arriving together are staggered 110 ms apart. |
| `WebEffects.dealIn.deal(container)` | Deal again, for example after a filter changes which cards are shown. |
| `WebEffects.dealIn.stop(container)` | Cancel and show everything. |

## Touch, reduced motion, no JavaScript

- **Touch:** identical; it is scroll-triggered, not pointer-triggered.
- **Reduced motion:** the cards fade in where they are. No travel, no rotation.
- **No JavaScript / no IntersectionObserver:** the cards are simply there.

## Cost

Low. It moves and fades whole cards, which the browser can do without
redrawing them. Measured at phone size it held 60 frames a second, including
with the processor slowed to a quarter speed. Nothing runs after the last
card lands.

## Fit for the portfolio

Good fit for the Projects grid, where it would **replace** the current
fade-up reveal on the cards (running both would double the entrance). It
also suits the filter tabs: changing the filter re-deals the matching cards.
