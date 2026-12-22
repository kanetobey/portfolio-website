# Halftone portrait

A photo arrives as newsprint dots that swell in from the bottom, then give
way to the real photo. It plays once and ends on the plain `<img>`.

## Use

```html
<link rel="stylesheet" href="halftone-portrait.css">
<div class="avatar" data-halftone style="color: var(--accent)">
  <img src="portrait.webp" alt="…">
</div>
<script src="halftone-portrait.js"></script>
```

The wrapper must size the image (the usual avatar frame). The dots take the
wrapper's text `color`. When that colour is light, as in a dark theme, the
dots follow the photo's highlights instead of its shadows. Transparent parts
of the image get no dots.

To stop the photo flashing before the dots start, add this to the `<head>`:

```html
<script>document.documentElement.classList.add("fx-js");</script>
```

The photo is then held back until the script takes over, and shown anyway
after four seconds if the script never arrives.

| | |
| --- | --- |
| `WebEffects.halftone.play(wrapper)` | Run it (again). |

## Touch, reduced motion, fallbacks

- **Touch:** identical; it plays on load.
- **Reduced motion:** the plain photo, immediately.
- **Plain photo, immediately, also when:** canvas is unavailable, the image
  is from another site and cannot be read, the image fails to load, or the
  device misses four frames badly (the effect gives up rather than stutter).
- **No JavaScript:** the plain photo.

## Cost

The heaviest of the four, but brief and one-off. It is a plain 2D canvas, no
WebGL: about 1,800 dots redrawn each frame at phone size, for 1.9 seconds.
Measured at phone size it held 60 frames a second, and about 45 with the
processor slowed to a quarter speed. When it ends the canvas is removed and
the page is exactly as it would be without the effect.

## Fit for the portfolio

Good fit for the hero portrait: one clear moment on arrival, on the one
picture the page is about. Use it on that image only.
