# Card tilt

Under a mouse, a card leans up to 5 degrees toward the pointer while a soft
light follows along its surface and border. It springs back flat when the
pointer leaves.

## Use

```html
<link rel="stylesheet" href="card-tilt.css">
<article data-tilt>…</article>
<script src="card-tilt.js"></script>
```

| | |
| --- | --- |
| `--tilt-light` | Colour of the light. Defaults to `--accent`. |
| `data-tilt-off` | On the card or any ancestor: leave this card alone. Set it while a card is doing something else, such as showing its flipped side. |
| `WebEffects.cardTilt.init(root?)` | Bind cards added after load. |
| `WebEffects.cardTilt.sweep(card)` | Play the touch light sweep on demand. |

The script adds one empty `<span class="tilt-light" aria-hidden="true">`
inside each card for the light. It never covers clicks.

## Touch, reduced motion, no JavaScript

- **Touch:** no tilt (there is no pointer to lean toward). Each card gets a
  single band of light across it, once, when most of it is on screen.
- **Reduced motion:** nothing; the card stays flat and unlit.
- **No JavaScript:** nothing; a plain card.

## Cost

Low, and only while a mouse is moving over a card: one small update per
frame, on one card. On a phone it is one short CSS animation per card.
Nothing runs otherwise.

## Fit for the portfolio

The weakest fit of the four. The project cards already lift on hover and
flip to show details; a tilt is a third movement on the same card, and it
must be paused with `data-tilt-off` while a card is flipped or the two 3D
effects would fight. On phones it reduces to a light sweep that adds little.
Worth using only if the hover lift is removed in its favour.
