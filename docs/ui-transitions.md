# 20 High-Craft UI Transitions + 9 Web Effects

A reference for the micro-interactions from the two-part reel series
"10 High Craft Transitions AI Won't Do Unless You Ask" (@theecommguy) —
items 1–10 from part one, 11–20 from part two. Each entry covers what the
effect looks like, why it feels good, how it's built at a high level, and
where it could fit on this portfolio site. Part 3 adds the nine heavier
"web effects" (E1–E9) from the web effects brief, with the rules that
brief sets for them. The short list of what's worth actually adding here
is at the bottom.

A shared rule across the twenty transitions: they animate **real state** (on/off,
loading, selected, deleting) rather than decorating for its own sake.
That's what separates "high craft" from "busy". This site's motion system
already follows that rule — see the `--t-*` and `--ease-*` tokens in
`style.css` — so any of these can be added with the tokens that exist.

---

# Part 1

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

**On this site:** ✅ Shipped — the light/dark and weather toggles are round
icon buttons rather than switches, so the squash is on the press: they go
wider and shorter under the pointer and spring back past round on release
(TOGGLE SQUASH in `style.css`, riding the `--ease-spring` token).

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

**On this site:** ✅ Shipped — the hero's "Download CV" button
(`.btn-magnetic` in `style.css`, the `magnetic button` block in
`script.js`). Desktop pointers only, off under reduced motion, and one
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

**On this site:** ✅ Built — the All / Games / Tools tabs above the project
grid (`.project-filter` in `style.css`, the `project filter` block in
`script.js`). The tabs share one width, so the pill only ever translates;
it is re-measured on resize and once the webfonts load. Each card's
`data-category` decides which tab shows it.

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

**On this site:** ✅ Shipped — the Cuh Golf playable preview. While the game
downloads, the phone frame shows blocks sitting exactly where the title
screen's logo, tagline and buttons will be (positions measured from the
real game), with one soft highlight sweeping across; the game fades in over
them when the iframe reports loaded (SKELETON HANDOFF in `style.css`,
`setPreview` in `script.js`).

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

**On this site:** ✅ Built — the contact form's Send button
(`.contact-send` in `style.css`, the `contact form` block in `script.js`).
It thins into the bar with a `clip-path` rather than a size animation, so
the box never resizes and nothing around it moves. A post this small has no
real upload progress, so the bar eases toward 90% while the request is out
and only completes when the response arrives.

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

**On this site:** ✅ Shipped — the hamburger menu now scales open from the
icon's corner (`.menu-links` in `style.css`: `transform-origin: top right`
plus a visibility gate that keeps the closed menu's links out of the tab
order).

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

**On this site:** ✅ Built — the heart at the foot of every feature log
(`.like` in `docs/feature-log/template.html`). It's a private "I liked
this" kept in the reader's own browser, not a counter — there's no server
behind a log to count on. Instead of a flat `inset()` the fill is a block
with a wavy top edge sliding up inside the heart's outline, so the surface
ripples as it rises; the pop lands as it reaches the top.

---

# Part 2

No duplicates of part 1 in here — two entries are close cousins of part-1
patterns, and each of those says exactly how it differs.

## 11) Dark mode wipe

**What you see:** Flipping the theme toggle doesn't swap the colors in one
frame — the dark theme spreads across the page as a growing ink blot from
the toggle itself ("Same page, new mood"), swallowing the light theme as
it goes.

**Why it feels good:** The whole page changing at once is a jolt; a wipe
gives the change a direction and an origin, so your eye follows it instead
of re-reading the page. It makes the biggest visual change on the site
feel intentional.

**How it's built:** The modern way is the View Transitions API:
`document.startViewTransition(() => setTheme())`, then animate the new
snapshot's `clip-path` from a tiny circle at the toggle's coordinates to
one large enough to cover the viewport. Fallback for other browsers is
simply the instant swap.

**Not a duplicate of #1 (Toggle squash):** that one animates the switch
*control* itself; this one animates what the switch *does to the page*.
They compose — a real product would use both.

**On this site:** ✅ Shipped — `toggleTheme()` in `script.js` runs the
theme swap inside a View Transition and grows the circle from whichever
toggle was clicked (the DARK MODE WIPE section in `style.css` turns off
the default cross-fade). Browsers without the API, and reduced-motion
visitors, get the instant swap they always had.

---

## 12) Number odometer

**What you see:** A stat (1,248 → 3,905 → 12,640) doesn't blink to its new
value — each digit rolls vertically like a mechanical odometer or airport
departure board, and digits that don't change stay still.

**Why it feels good:** Rolling digits show that the number *moved*, and
roughly how far. A blink says "new number"; a roll says "it grew" — which
is the actual story a stat is telling.

**How it's built:** Each digit is a vertical strip of 0–9 inside an
element with `overflow: hidden`; changing a digit translates its strip to
the new row. CSS-only versions exist now too (`@property` + transitioning
a registered custom property on a counter).

**On this site:** ✅ Shipped — the self-computing job durations in the
Experience box (`data-span-from` spans). Each digit rolls up from 0 the
first time the duration scrolls into view, then every 5–8 seconds it rolls
one full turn and lands on the same digit again, for as long as it is on
screen (`buildOdometer` in `script.js`, `.odo` in `style.css`). The repeat
is skipped off screen, in a background tab, and for anyone who asks for
reduced motion. Screen readers get the plain sentence, never the rolling
digits.

---

## 13) Text decode

**What you see:** A headline arrives as scrambled glyphs
(`Details m*Xe the prod\52`) and resolves character by character into the
real sentence ("Details make the product"), left to right.

**Why it feels good:** It gives a line of text a moment of arrival without
moving anything — the layout is stable the whole time, only the characters
settle. Reads as terminal/hacker texture, so it suits mono/technical
brands.

**How it's built:** JS replaces each character with random glyphs for a
few frames, locking in the real character on a stagger from the left.
Hold width steady with a monospace font or `ch`-based sizing so the line
doesn't jitter. Run it once per page load at most, and skip it entirely
under reduced motion.

**On this site:** ✅ Shipped — the mono uppercase labels above each heading
("BROWSE MY RECENT", "GET TO KNOW MORE") decode once as their section is
revealed (`decodeText` in `script.js`). Spaces and punctuation hold still
so the words keep their shape, and it never runs under reduced motion.
One-shot only; decoding on every scroll would get old fast.

---

## 14) Drag lift

**What you see:** Dragging a row in a to-do list ("Write the script",
"Record the voice"…) lifts it — it grows a shadow, scales up a touch, and
tilts slightly with the drag — while the other rows slide apart to make
room, and it settles back flat when dropped.

**Why it feels good:** The lift answers "which one am I holding?" with
physics instead of a highlight color. Depth = picked up; the parting rows
show where it will land before you commit.

**How it's built:** On drag start, apply `scale(1.03)`, a larger
`box-shadow`, and a degree or two of `rotate` to the dragged row; animate
the siblings' `transform: translateY` as the drop target changes (FLIP
technique). The row never leaves the DOM — everything is transforms.

**On this site:** Nothing is reorderable here — toolbox only.

---

## 15) Avatar fan-out

**What you see:** A tight overlapping stack of avatars spreads apart on
hover so each face is fully visible, each one popping slightly as the fan
opens, then tucks back together.

**Why it feels good:** The stack says "a group"; the fan answers "who,
exactly" without a click or a tooltip list. Information on approach,
tucked away at rest.

**How it's built:** Avatars overlap via negative `margin-left`; on
container hover, transition each avatar's `translateX` outward with a tiny
stagger. Pure CSS.

**On this site:** No avatar groups — toolbox only. (The nearest analogue,
fanning out a project's tech icons, would be decoration rather than
information, which is the wrong reason.)

---

## 16) Toast stack

**What you see:** Notifications ("Upload complete", "New comment",
"Changes saved") don't pile up in a column — new ones land on top while
older ones scale down and peek out behind, like a deck of cards; the stack
expands on hover.

**Why it feels good:** Three stacked toasts occupy the space of one, so
feedback never buries the UI. The depth also encodes recency — front is
newest, no timestamps needed.

**How it's built:** Toasts are absolutely positioned in the same corner;
each toast's index drives `translateY(-index * 8px) scale(1 - index *
0.05)` plus decreasing opacity. On hover, re-lay them out into a list.
(Sonner popularised this pattern.)

**On this site:** ✅ Built — the copy button beside the contact email
raises an "Email copied" toast (`.toast-stack` in `style.css`, the `toasts`
block in `script.js`). Three at most, each gone after 3.5 seconds. There's
no expand-on-hover: a toast here holds nothing to read twice or click, so
the stack never takes pointer events. It sits above the weather HUD
wherever the two would overlap.

---

## 17) Swipe actions

**What you see:** Swiping a list row sideways slides it over to reveal
action buttons underneath — Archive (blue), Delete (red) — and the row
springs back if released early.

**Why it feels good:** Actions live inside the item they act on, hidden
until the gesture asks for them — no row of buttons cluttering every item.
The spring-back makes it explorable without commitment.

**How it's built:** Pointer events track horizontal drag and translate the
row; the buttons sit in a layer beneath. Past a threshold, snap open to
the buttons' width; otherwise animate back to zero. Needs
`touch-action: pan-y` so vertical scrolling still works.

**Not a duplicate of #2 (Hold to confirm):** both guard destructive
actions, but hold-to-confirm stretches *time* (keep pressing) while swipe
actions stretch *space* (pull to reveal, then tap). Swipe suits lists;
hold suits a single prominent button.

**On this site:** No managed lists — toolbox only.

---

## 18) Checkmark draw

**What you see:** On success, a circle draws itself around the point, then
the check stroke draws through it — the mark is *written*, not stamped.

**Why it feels good:** A drawn check has a beginning and an end, which
mirrors "we finished something". It's the difference between a receipt
printing and one being slapped down.

**How it's built:** SVG `<circle>` and `<path>`, each animated with the
classic `stroke-dasharray` / `stroke-dashoffset` trick — set the dash to
the path's length and transition the offset to 0. Stagger the check to
start as the circle completes. Pure CSS once the class lands.

**On this site:** ✅ Built — the contact form's success state
(`.contact-check` in `style.css`), chained straight off #6: the full bar
gathers into a point, the ring draws around that point, then the tick.
`pathLength="1"` on both shapes makes the dash maths unit-length, so
nothing is measured in JS.

---

## 19) Carousel depth

**What you see:** A card carousel (Orbit, Tide, Bloom, Halo) where the
active card stands front and center at full size while neighbours shrink,
dim, and tuck behind its edges; advancing swaps roles smoothly.

**Why it feels good:** Flat carousels make every card equal, so none feels
chosen. Depth gives the active card obvious priority while keeping
the neighbours visible as a "there's more" cue.

**How it's built:** Each card's offset from the active index drives
`translateX`, `scale`, `opacity`, and `z-index`; one transition on
`transform` animates the role swap. (CSS `scroll-driven` animations can
now do a scroll-linked version without JS.)

**On this site:** Could present the six project cards on phones, but it
hides all but one project at a time — the current grid serves a resume's
"show everything" job better. Noted, not recommended.

---

## 20) Delete collapse

**What you see:** Deleting a row doesn't leave a hole — the row shrinks
and fades, and the list closes the gap in one continuous motion, so the
list is visibly *rearranging* rather than re-rendering.

**Why it feels good:** Objects in the real world don't blink out of
existence. The collapse confirms exactly which item left and keeps your
place in the list while everything settles.

**How it's built:** Animate the leaving row to `opacity: 0; scale: 0.95`
and its `height`/`margin` to 0 (or grid-template-rows 1fr→0fr), remove it
from the DOM on `transitionend`. The height animation is what pulls the
siblings up smoothly.

**Not a duplicate of #2 (Hold to confirm):** hold-to-confirm is *before*
the delete (the decision); this is *after* it (the consequence). A crafted
delete flow chains them: hold fills → row collapses.

**On this site:** Nothing deletable — toolbox only.

---

# Part 3 — Web effects

Nine larger effects from the web effects brief, numbered E1–E9 so they
don't collide with the transitions above. These are a different weight
class: the twenty transitions are a few lines of CSS on a control, while
most of these are a canvas, a shader or a library. The brief's rules and
working method are kept with them, below the nine.

Reference demos — to look at, never to copy code or assets from:
`getlayers.ai/layer/` altitude, dantora, relay, stride, northwall,
stackside, creative-director, herbier-blanc.

One of the nine is a duplicate of a transition already in this file and
two are close cousins; each of those says so.

## E1) Fluid sim

**What you see:** A soft, inky field behind the page content. Moving the
pointer stirs it — color and motion swirl out from the cursor and fade.

**Why it feels good:** The page answers every movement, so even an empty
hero feels alive. It's atmosphere, not information.

**How it's built:** A WebGL canvas behind the content running a fluid
simulation; pointer movement adds velocity and color that swirl and fade.
Cap the simulation resolution, and pause it when the canvas is off-screen
or the tab is hidden.

**On this site:** Not built, and not recommended. Weather mode already
owns the "living background" slot (a 2D canvas sky behind the content),
and two animated backgrounds would fight. It is also the heaviest effect
here for a phone: a shader running every frame.

---

## E2) Image trail

**What you see:** Moving the pointer leaves a trail of images behind it —
a new one appears every few centimetres of travel, then shrinks and fades.

**Why it feels good:** It turns idle cursor movement into a quick flick
through the work. Fast, playful, very "studio site".

**How it's built:** Track pointer distance; every ~90px, show the next
image from a list at the pointer position, then fade and scale it out.
Reuse a small pool of elements rather than creating new ones, and preload
the images.

**On this site:** Not built. It could run in the hero using the six
project thumbnails, but it is a pointer effect: phones would need a drag
or scroll-triggered version, and the hero already has the label decode
and the magnetic button. Low priority.

---

## E3) Scroll-driven 3D

**What you see:** A 3D scene behind or beside the text whose camera or
object moves as you scroll — scroll down and you travel through it; scroll
back and it rewinds.

**Why it feels good:** Scroll becomes a scrubber, so the reader controls
the pace. Nothing plays without them.

**How it's built:** A Three.js scene whose camera or object follows a path
tied to scroll progress, not to time. Lazy-load the scene, and keep the
text readable over it.

**On this site:** Not built, and not a fit: there is no 3D subject to
show, and it means loading a large 3D library for decoration.

---

## E4) 3D carousel

**What you see:** Cards arranged around an invisible cylinder. Dragging,
swiping or scrolling spins it; the card facing you is the active one.

**Why it feels good:** The ring shows there is more on either side, and
spinning it by hand is more satisfying than pressing an arrow.

**How it's built:** Cards placed around a virtual cylinder with CSS 3D
transforms (`rotateY` plus `translateZ`); drag, swipe or scroll rotates
the whole ring. The front card is the active one and must be keyboard
reachable.

**Close cousin of #19 (Carousel depth):** both put one card forward. #19
fakes depth on a flat row with scale, opacity and `z-index`; this one is a
real 3D ring you rotate. Same job, different build and feel.

**On this site:** Not built, for the same reason as #19: it would hide all
but one or two projects at a time, and a resume's job is to show them all.

---

## E5) Mask reveal

**What you see:** A photo doesn't fade in — it is uncovered. A shape
(a wipe, a growing circle, a set of bars) opens to show the picture.

**Why it feels good:** A reveal has a direction and an edge, so the image
feels placed on the page rather than loaded onto it.

**How it's built:** Reveal the photo through an animated `clip-path` or
`mask`, triggered when it scrolls into view or on interaction.

**Close cousin of #11 (Dark mode wipe):** the same technique, an animated
`clip-path`. #11 uncovers the whole page's new theme from the toggle; this
uncovers a single photo.

**On this site:** Not built — and the best fit of the nine. The About
photo and the project thumbnails sit inside blocks the scroll-reveal
system (`data-reveal`) already brings in, so a mask reveal is a CSS change
on state that already exists: no canvas, no library, almost no cost.

---

## E6) Halftone shader

**What you see:** An image or video drawn as a grid of dots, like
newsprint — bigger dots where the picture is dark, smaller where it's
light.

**Why it feels good:** It gives ordinary photos a strong, consistent
printed look, and it holds up when the image moves.

**How it's built:** A fragment shader samples the image or video and draws
dots sized by brightness. The plain image must be there as the fallback.

**On this site:** Not built. The hero portrait is the only candidate. It
is a look rather than a response to anything, so it is optional: worth it
only if the site wants one showpiece effect.

---

## E7) Text scramble — already here as #13

Characters cycle through random glyphs and settle left to right, with the
real text kept in the DOM for screen readers, run once and not on a loop.
That is **#13 Text decode**, shipped on the section labels. Not added a
second time; the brief's rules for it (real text in the DOM, one run)
are the ones #13 already follows.

---

## E8) Ripple

**What you see:** Touching or pointing at an image sends ripples out from
that spot, bending the picture like the surface of water, then settling.

**Why it feels good:** It makes a flat image feel like a surface you can
touch. Unlike most pointer effects it works naturally with a tap.

**How it's built:** A displacement shader; ripples start at the pointer or
tap position and decay.

**On this site:** Not built. It could sit on the hero portrait, but it
answers no state — nothing happened except a touch — so it is decoration.

---

## E9) Hover preview

**What you see:** A plain list of links. Hovering one makes a floating
image appear and follow the pointer, showing that item.

**Why it feels good:** The list stays compact and scannable, and the
picture shows up only for the item you're considering.

**How it's built:** A list of links plus one floating image element that
follows the pointer and swaps its source for the hovered item. On touch
screens the previews must show inline or on tap.

**Not a duplicate of E2 (Image trail):** both float images at the pointer.
The trail is ambient and cycles through images as you move; the preview is
tied to one link and tells you about it.

**On this site:** Not built. The project cards already show their
thumbnails, so there is no text-only list for it to help. It would fit if
a compact project list or a feature-log index is added.

---

## Rules for every effect (from the brief)

- **Mobile first.** Design at 390px wide, respect safe-area insets, use
  touch-friendly tap targets. No hover-only behaviour: every cursor effect
  needs a touch equivalent (tap, drag or scroll-triggered), and E9 must
  show previews inline or on tap on touch screens.
- **Reduced motion.** Respect `prefers-reduced-motion`: swap to a static
  or gentle version.
- **Performance budget.** Stay near 60fps on a mid-range phone. If the
  device is weak or WebGL is missing, fall back to a static image or a
  CSS-only version. Never block the page loading on an effect.
- **One or two effects per page, at most.** They support the content.
- **Accessibility.** Content stays readable, selectable and keyboard
  navigable; nothing essential lives only inside a canvas.
- **Assets.** Only own or properly licensed images and fonts.

## How to work on an effect (from the brief)

1. Ask which page and which effect(s), and what the page is for.
2. Build each effect as a small self-contained component with a demo
   page, so it can be reused across projects.
3. Show desktop and 390px mobile versions, plus the reduced-motion
   fallback, before wiring it into the real site.
4. State the performance cost in plain words, and say so if an effect is
   a bad fit for the page.
5. Keep reusable components in a shared folder or repo (`web-effects`)
   with a short README per effect.

---

# Which of these fit this portfolio

The honest shortlist, best fit first. "Fit" means the site already has the
state the transition animates — nothing here requires inventing a feature
to justify an animation.

**Worth adding:**

1. **Dark mode wipe (#11)** — ✅ shipped. The theme toggle exists in both
   navs; this is the single highest-impact upgrade in either reel.
2. **Magnetic button (#3)** — ✅ shipped. The hero's "Download CV" button,
   desktop only (`hover: hover`). One button, once.
3. **Origin-aware menu (#7)** — ✅ shipped. The hamburger menu scales open
   from the icon's corner instead of the old slide.
4. **Number odometer (#12)** — ✅ shipped. The computed job-duration
   numbers roll in when they first scroll into view.
5. **Toggle squash (#1)** — ✅ shipped. Press-squash and spring-back on the
   theme/weather icon buttons.
6. **Skeleton handoff (#5)** — ✅ shipped. The Cuh Golf preview shows a
   skeleton of the game's title screen while the iframe loads.
7. **Text decode (#13)** — ✅ shipped. The mono section labels, once per
   page load, skipped under reduced motion. The most "flavor" and least
   "function" of the list.

**Built with the feature each one needed:** these four had no state to
animate until the feature existed, so each arrived together with it.

- **Tap pill glide (#4)** — ✅ built, with the project filter tabs.
- **Button to progress (#6) + checkmark draw (#18)** — ✅ built, with the
  contact form.
- **Toast stack (#16)** — ✅ built, with the copy-email button.
- **Liquid heart (#10)** — ✅ built, as the like button on the feature logs.

**No home here (toolbox only):** hold to confirm (#2), search expand (#8),
velocity tilt (#9), drag lift (#14), avatar fan-out (#15), swipe actions
(#17), carousel depth (#19), delete collapse (#20).

**The nine web effects (Part 3):** one is already here, one is a good
next step, and the rest are weighed against the brief's own limit of one
or two effects per page — a page that already carries twelve transitions.

- **Already shipped:** text scramble (E7), as text decode (#13).
- **Best next:** mask reveal (E5) on the About photo and the project
  thumbnails. CSS only, and it animates a reveal that already happens.
- **Possible as a single showpiece, pick at most one:** halftone shader
  (E6) on the hero portrait, or image trail (E2) in the hero.
- **Only with a new feature:** hover preview (E9), if a text-only project
  list or feature-log index is added.
- **Not recommended here:** fluid sim (E1) — weather mode already fills
  that slot; scroll-driven 3D (E3) — nothing to show in 3D; 3D carousel
  (E4) — hides the projects; ripple (E8) — decoration with no state.

---

## Why "AI won't do these unless you ask"

Each of these costs extra markup, a transform origin, or a few lines of
pointer math that a plain implementation doesn't need — so a generated UI
defaults to the plain version. The fix is simply to ask for the named
pattern. This file exists so those names are on hand.
