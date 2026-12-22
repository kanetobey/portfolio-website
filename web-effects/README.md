# web-effects

Small, self-contained motion components. Each one is a CSS file plus a
script with no dependencies, and comes with a demo page.

**Status: under review.** Nothing in this folder is loaded by the portfolio
site yet. The demo pages are how to judge each effect before it is wired in.

| Effect | Folder | What it does | Phone equivalent |
| --- | --- | --- | --- |
| Deal-in cards | `deal-in/` | Cards land one after another, each from a slight angle | Same, triggered by scrolling |
| Card tilt | `card-tilt/` | A card leans toward the mouse and a soft light follows it | One band of light crosses each card as it scrolls into view |
| Halftone portrait | `halftone-portrait/` | A photo arrives as newsprint dots, then becomes the real photo | Same |
| Draw-open pictures | `draw-open/` | A picture is uncovered from one edge instead of fading in | Same, triggered by scrolling |

`together/demo.html` runs all four on one page, to judge the combination.

## Viewing the demos

The pages need a web server (the scripts use relative paths). From the
repository root:

```
python3 -m http.server 8000
```

then open `http://localhost:8000/web-effects/deal-in/demo.html` and so on.
Each demo has a toolbar: **Replay**, **Reduced motion** (shows the fallback
without changing a system setting) and **Dark**.

## Rules every effect follows

- **Nothing is hidden unless the script arms it.** With JavaScript off, or
  if a script fails to load, the content is simply there.
- **Reduced motion** (`prefers-reduced-motion: reduce`, or the class
  `fx-reduce` on `<html>`) gets a still or fade-only version.
- **No hover-only behaviour.** Every pointer effect has a touch equivalent.
- **They clean up.** Once an effect has finished it removes its own classes
  and inline properties, so the host page's hover, press and layout styles
  are never fighting leftovers.
- **Nothing essential lives in a canvas.** The one canvas (halftone) is
  decoration over a real `<img>` and is removed when it finishes.
- Scripts register on `window.WebEffects` and start themselves from data
  attributes. No build step.

## Use at most one or two per page

All four at once is more motion than a portfolio page needs; see the fit
notes in each README. `demo-assets/` holds demo-only copies of the site's
own images and `shared/` holds the demo pages' toolbar and stand-in card
styles — neither is part of any effect.
