# 10 High-Craft UI Transitions

A reference for the ten micro-interactions from the reel "10 High Craft
Transitions AI Won't Do Unless You Ask" (@theecommguy). Each entry covers
what the effect looks like, why it feels good, how it's built at a high
level, and where it could fit on this portfolio site.

A shared rule across all ten: they animate **real state** (on/off, loading,
selected, deleting) rather than decorating for its own sake. That's what
separates "high craft" from "busy". This site's motion system already
follows that rule — see the `--t-*` and `--ease-*` tokens in `style.css` —
so any of these can be added with the tokens that exist.

---

## 1) Toggle squash

**What you see:** A switch that doesn't just slide from off to on — the
knob squashes wider as it travels, then snaps back to a circle when it
lands, like something with real weight.

**Why it feels good:** The stretch-and-settle reads as momentum. A plain
linear slide reads as a PowerPoint; the squash makes the state change feel
physical and finished.

**How it's built:** The knob is one element animating `transform` only:
`translateX` for the travel plus a brief `scaleX(1.2) scaleY(0.9)` mid-flip,
settling back to `scale(1)`. A spring-ish ease (like this site's
`--ease-out`) does the settle for free. Never animate `left`/`width` — only
transforms stay smooth.

**On this site:** The light/dark and weather toggles are round icon buttons,
not switches, but the same squash-on-press idea is already there in the
global `:active { scale: 0.96 }` press state.

---

## 2) Hold to confirm

**What you see:** A "Hold to delete" button that fills with red from left
to right while you hold it down. Release too early and the fill drains
back; hold to the end and the action fires.

**Why it feels good:** It replaces an "Are you sure?" popup with the
confirmation built into the gesture itself. The fill is both progress bar
and warning — you can't delete by accident, and you never see a dialog.

**How it's built:** A background layer scales from `scaleX(0)` to
`scaleX(1)` over ~600–800ms, started on `pointerdown` and reversed on
`pointerup`/`pointerleave`. The action only fires if the fill animation
completes (listen for `animationend` or time the hold in JS).

**On this site:** Nothing destructive lives here, so there's no natural
home — but it's the right pattern for any future admin or form UI.

---

## 3) Magnetic button

**What you see:** As the cursor gets near a "Get started →" button, the
button leans toward it, following the cursor slightly inside a small
radius, then springs back to center when the cursor leaves.

**Why it feels good:** The UI meets you halfway. It makes the single most
important button on the page feel alive and makes it subtly easier to hit.

**How it's built:** JS listens to `mousemove` near the button, computes the
cursor offset from the button's center, and applies a fraction of it
(10–20%) as a `translate`. On `mouseleave`, transition back to zero with a
soft ease. Desktop-only — pointers "hover", fingers don't, so it must be
gated behind `@media (hover: hover)`.

**On this site:** A candidate for the hero's "Download CV" button — one
magnetic button per page is the taste rule; more becomes a funhouse.

---

## 4) Tap pill glide

**What you see:** A segmented control (Day / Week / Month / Year). Tapping
an option doesn't just restyle it — the highlight pill physically glides
from the old option to the new one.

**Why it feels good:** The motion draws a line between where you were and
where you went. Selection becomes a continuous object you can track, not
two unrelated repaints.

**How it's built:** One absolutely-positioned pill element behind the
labels, moved with `transform: translateX()` to the active option's
position (measure with `offsetLeft`/`offsetWidth`). The labels themselves
never move; only the pill animates.

**On this site:** If projects ever grow filter tabs ("All / Games / Tools"),
this is how the active tab should change.

---

## 5) Skeleton handoff

**What you see:** While content loads, a gray skeleton card holds its
shape — image block, title bar, text lines. The real content then fades in
*in place*: the gray image block becomes the photo, the bars become text,
nothing jumps.

**Why it feels good:** The layout is promised before the data arrives, so
the page never reflows. The handoff reads as the card "developing" like a
photo rather than popping in.

**How it's built:** The skeleton has the exact same dimensions as the real
content (same card, placeholder classes on the children). When data lands,
swap classes and crossfade with `opacity` — because the geometry matches,
only pixels change, not layout. The gray blocks usually carry a slow
shimmer gradient while waiting.

**On this site:** The Cuh Golf playable preview already does the cheap
version: the iframe's backing is painted the game's felt green so there's
no white flash while it loads.

---

## 6) Button to progress

**What you see:** An "Upload" button that, when clicked, morphs into a
thin progress bar — the pill collapses, the bar fills 0→100%, then resolves
into a done state.

**Why it feels good:** The button doesn't abandon you after the click; it
*becomes* the status of the thing it started. One object carries the whole
story: intent → work → done.

**How it's built:** Animate the button's `width`/`height`/`border-radius`
to the bar's shape (this is one of the rare justified size animations, or
use a FLIP transform), fade the label out, then drive a `scaleX` fill from
upload progress events. Reverse or swap to a checkmark at 100%.

**On this site:** No uploads here, but the same "control becomes its own
status" idea would fit a future contact form's Send button.

---

## 7) Origin-aware menu

**What you see:** A "⋯" button opens a dropdown (Rename, Duplicate, Share
link, Move to…, Delete) that scales open *from the corner where the button
is* — not from the menu's own center, and not just appearing.

**Why it feels good:** The menu visibly comes out of the thing you pressed,
so the cause-and-effect is never ambiguous. Menus that pop in from nowhere
feel detached from their trigger.

**How it's built:** Set `transform-origin: top right` (whichever corner
touches the trigger) and animate from `scale(0.9); opacity: 0` to
`scale(1); opacity: 1` in ~150ms. The origin is the entire trick — the same
animation with `center` origin loses the effect.

**On this site:** The hamburger menu is a slide-down today; giving
`.menu-links` a `transform-origin: top right` scale-in would be this exact
pattern.

---

## 8) Search expand

**What you see:** A lone magnifying-glass icon that, when clicked, unfolds
into a full search input — the icon slides to become the field's leading
icon, the input stretches open, the cursor is ready.

**Why it feels good:** Search stays out of the way until wanted, then
arrives already focused. The icon doesn't get replaced by a field — it
*becomes part of* the field, so nothing on screen is discarded.

**How it's built:** The input starts at a collapsed width (just wide enough
for the icon) and animates `width` open on click (or `max-width` /
grid-template-columns for smoother composites). Call `.focus()` when the
expansion ends, and collapse back on blur if empty.

**On this site:** No search yet — relevant only if the feature-log index or
projects list ever grows one.

---

## 9) Velocity tilt

**What you see:** A slider whose floating value bubble tilts in the
direction you're dragging — the faster the drag, the steeper the lean —
then rights itself when you stop.

**Why it feels good:** It's physics as feedback: the bubble behaves like
it's being pulled through air. You *feel* your own drag speed, which makes
fine adjustment at the ends more deliberate.

**How it's built:** On each pointer move, compute velocity (distance since
last frame), map it to a clamped rotation (±15° or so), and apply
`rotate()` to the bubble with a short smoothing transition so it eases back
to 0° when movement stops.

**On this site:** No sliders in the UI — this one's purely for the toolbox.

---

## 10) Liquid heart

**What you see:** A like button where the heart doesn't just switch to red
— it fills from the bottom like liquid pouring in, with a little overshoot
pop at the end.

**Why it feels good:** Filling is more satisfying than swapping. The
animation gives a tiny emotional reward proportional to the gesture, which
is exactly what a "like" is for.

**How it's built:** Two stacked hearts: an outline on top, a filled heart
below revealed by an animated `clip-path: inset()` rising from 100% to 0%
(or an SVG mask). Finish with a quick `scale(1.15) → 1` pop. Pure CSS once
triggered by a class toggle.

**On this site:** If the feature-log pages ever get reactions, this is the
one to use.

---

## Why "AI won't do these unless you ask"

Each of these costs extra markup, a transform origin, or a few lines of
pointer math that a plain implementation doesn't need — so a generated UI
defaults to the plain version. The fix is simply to ask for the named
pattern. This file exists so those names are on hand.
