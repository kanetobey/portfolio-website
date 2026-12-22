# Draw-open pictures

A picture is uncovered instead of fading in: it draws open from one edge
while the image eases back from slightly enlarged to its true size.

## Use

```html
<link rel="stylesheet" href="draw-open.css">
<div class="thumb" data-draw-open>
  <img src="shot.webp" alt="…">
</div>
<script src="draw-open.js"></script>
```

The wrapper frames the picture, so it needs `overflow: hidden` (and a
`border-radius` if the picture has rounded corners).

| | |
| --- | --- |
| `data-draw-open` | `top` (default), `left` or `center`: where it opens from. |
| `data-draw-delay="350"` | Extra wait in ms, for example until the card it sits in has landed. |
| Trigger | When the frame scrolls into view, once. Frames entering together open 120 ms apart. |
| `WebEffects.drawOpen.init(root?)` | Arm frames added after load. |
| `WebEffects.drawOpen.replay(root?)` | Close and play again. |

## Touch, reduced motion, no JavaScript

- **Touch:** identical; it is scroll-triggered.
- **Reduced motion:** the picture fades in. No wipe, no scaling.
- **No JavaScript / no IntersectionObserver:** the picture is simply there.

## Cost

Low to moderate. The browser redraws the picture's area on each frame while
it opens (about a second per picture). Measured at phone size it held 59–60
frames a second, including with the processor slowed to a quarter speed.
Nothing runs once a picture is open.

## Fit for the portfolio

Good fit for the About photo, and for project thumbnails if the cards
themselves stay still. Combined with deal-in on the same cards it is a
second entrance on top of the first; `together/demo.html` shows that
combination so it can be judged.
