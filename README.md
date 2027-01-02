# Portfolio Website

My personal portfolio site — Kane Tobey. Plain HTML, CSS, and JavaScript. No
build step, no frameworks, no dependencies.

**Live:** https://kanetobey-portfolio.netlify.app

## Running it locally

Open `index.html` in a browser. That's it.

To use a local server instead (nicer for refreshing as you edit):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## The files

| File | What's in it |
| --- | --- |
| `index.html` | All the page content and text |
| `style.css` | All the styling — colors, fonts, spacing |
| `mediaqueries.css` | Only the responsive rules (tablet and phone) |
| `script.js` | Hamburger menu, light/dark toggle, card flip, project filter, copy button + toasts, contact form |
| `weather.js` | Weather mode — the live sky. Nothing else touches it |
| `signals.js` | Tells the crash log when the page breaks (see "Crash log") |
| `assets/` | Images, icons, and the resume PDF |
| `tests/` | The checks that run on every pull request (see "Tests") |
| `docs/` | How new work gets written up — see [presenting-features.md](docs/presenting-features.md) |

## Where to change text

Everything you'd want to reword lives in `index.html`, in this order:

| Line | What it is |
| --- | --- |
| 49, 87 | Your name in the top-left corner — **change both**, one is for desktop and one is for mobile |
| 143–145 | The intro: "Hello, I'm" / your name / your job title |
| 149 | Which file the **Download CV** button opens |
| 204, 208 | The Experience box — job titles and their **start dates** (see below) |
| 220–227 | The Education box — your degrees |
| 233–236 | The About Me paragraph |
| 248–341 | Skills lists — Development, Information Technology, Quality Assurance |
| 357–359 | The project filter tabs — All / Games / Tools (see "Adding a project") |
| 373, 440, 501, 560, 614, 666 | Project names (each name also repeats on the card's back) |
| 721, 746 | Contact email and LinkedIn |
| 728, 800 | The email again — what the copy button copies, and the fallback in the form's error message. **Change these with line 721** |
| 729 | The "Email copied" pop-up text |
| 768–786 | The contact form — its heading, field labels and button text |
| 795, 799 | The form's "Message sent" confirmation and its "didn't send" error |
| 815 | Copyright line in the footer |

The page title and the description that shows up in Google are lines 6–7.

### Job durations update themselves

The Experience box doesn't store "3 years" as text — it stores the start date
and works the rest out, so your current role's tenure stays right without you
touching it:

```html
<span data-span-from="2024-11-04">1 year 9 months</span><br>Manual QA Engineer
<span data-span-from="2021-08-02" data-span-to="2024-11-04">3 years 3 months</span><br>Support Specialist
```

Leave off `data-span-to` and it counts to today. The text inside the span is
only a fallback for when JavaScript is off — `formatSpan()` in `script.js`
overwrites it on load. **To change a job, edit the dates, not the words.**
The numbers roll into place like an odometer the first time they scroll into
view, then roll again every 5–8 seconds while they're on screen. That's
automatic; to change the timing, edit `ODO_GAP_MIN` / `ODO_GAP_MAX` in
`script.js`.

Each `<section>` starts with a small green label and then a big heading:

```html
<p class="section__text__p1">Get To Know More</p>   <!-- small mono label -->
<h1 class="title">About Me</h1>                     <!-- the big heading -->
```

The small label unscrambles into its words as the section appears. Just
type the words you want; the effect reads whatever text is there.

The sections are `#profile`, `#about`, `#experience`, `#projects`, `#contact`,
in that order down the page.

## Two things to watch out for

**The name appears twice.** Lines 49 and 87. There are two navigation bars —
one shows on desktop, the other on phones — so changing one leaves the other
stale.

**Editing the nav means editing it twice too.** The desktop links start at
line 51 and the mobile links at line 129. Both lists need the same items.

## Adding a project

Projects sit in rows of two. Copy an existing `details-container` block
(lines 430–488, the NBA Hangman card, is a complete simple one) and paste
it inside an `about-containers` div, then change four things: the image
path, the `<h2>` title, the link URLs, and the category.

The category is the `data-category="games"` on the card's first line. It
decides which filter tab the card shows under — `games` or `tools`; every
card shows under **All**. To add a new tab, copy one of the three buttons on
lines 357–359 and give it a new `data-filter` word, then use that same word
as the `data-category` of the cards that belong to it. Nothing else needs
changing — the sliding highlight measures the tabs itself.

If a project has no GitHub link, delete that `<a>` and leave just the Live
Demo button — that's what Sneaky Links and Pocket Bird do.

A card's back can also embed the live project in a phone-shaped frame — the
Cuh Golf card does this with its `project-preview` block. It's optional:
only copy it for a project whose live URL works well at phone size. The
game only downloads when someone actually opens the preview, and on phones
it stays collapsed behind a button so it can't hijack scrolling.

## The contact form

The form in the Contact section is a **Netlify form** — Netlify receives the
messages, there is no server of your own to run. Two things to know:

- **It needs switching on once.** In the Netlify dashboard open the site,
  go to **Forms**, and choose **Enable form detection**, then deploy again
  — switching it on does nothing until the next deploy. Until that's done
  the form shows its "didn't send" message, which points people at your
  email address instead.
- **Messages land in the dashboard**, under Forms → `contact`. To get them
  by email as well, add one under Forms → Submission notifications.
- **A test message that never shows up is probably in the spam list.**
  Netlify filters submissions, and `test@test.com` with "test" as the
  message looks like spam. Use a real address and a real sentence.

It can't be tested from `python3 -m http.server` or by opening the file —
both refuse the submission, so you'll see the error message. That's the
form behaving correctly; it only really sends from the Netlify site.

The copy button next to your email address needs the browser's permission
to write to the clipboard. If a browser refuses, the pop-up says so and
shows the address instead of claiming it was copied.

## Images

Project images go in `assets/`. Keep them around 900px wide and save as
`.webp` — the photos here are WebP because the original PNGs were 4.6 MB
between them, which is a slow load on phone data. To convert one:

```bash
python3 -c "from PIL import Image; im=Image.open('in.png'); im.save('out.webp','WEBP',quality=82)"
```

**The share picture.** `assets/share.jpg` is what people see when the link is
texted or posted, and `assets/apple-touch-icon.png` is the Home Screen icon. If
your name, job title, portrait or colours change, run
`python3 docs/share-image.py` to draw both again.

Icons are PNG and only need to be ~128px, since they display at 32px.

## Changing how it looks

**Start at the top of `style.css`.** Every colour and size is a variable in
the `:root` block, so you can restyle the whole site from about 20 lines:

```css
--accent: #0f5d52;   /* the green on buttons, labels and hover states */
--bg: #faf9f6;       /* page background */
--ink: #12161a;      /* headings */
--radius: 14px;      /* how rounded the cards are */
--container: 68rem;  /* how wide the content gets */
```

Change `--accent` and the buttons, section labels, skill tags, link hovers
and focus outlines all move together.

Below that the file follows the page: nav, hero, cards, experience,
projects, contact, footer. A few things worth knowing:

- Fonts are **Manrope** (headings and body) and **JetBrains Mono** (the small
  uppercase labels and skill tags), loaded in `index.html` line 29.
- Buttons are `.btn-color-1` (filled) and `.btn-color-2` (outlined).
- `.title` is every big section heading; `.section__text__p1` is every small
  mono label above one.
- Sections size themselves to their content. Don't put a fixed `height` on
  one — that was the old approach and it left large empty gaps.

`mediaqueries.css` has three breakpoints and only overrides what changes:

| Width | What happens |
| --- | --- |
| 60rem (960px) | Hero and About stop being two columns; text centres |
| 48rem (768px) | Desktop nav swaps to the hamburger menu |
| 34rem (544px) | Phone — cards and skills go single column |

If something looks right on desktop but broken on your phone, the fix usually
belongs in `mediaqueries.css`, not in `style.css`.

## Weather mode

The cloud button in the nav swaps the site into a live sky: real time of day,
real cloud cover, real rain and lightning for wherever the visitor is. It lives
entirely in `weather.js`.

**It is off by default and loads nothing until pressed** — no network request,
no canvas, no animation loop. A normal visit costs exactly what it did before.
Once someone turns it on, the choice is remembered in `localStorage`.

**Where the data comes from.** [Open-Meteo](https://open-meteo.com), which needs
no API key and allows browser requests. That's the whole reason it was picked —
a keyed service would mean putting a secret in `weather.js` where anyone can
read it. Location comes from the browser's geolocation prompt; if the visitor
declines, it falls back to Boca Raton.

### Changing it

Everything tunable is at the top of `weather.js`:

```js
var FALLBACK = { lat: 26.3683, lon: -80.1289, label: "BOCA RATON, FL" };
var CACHE_TTL = 10 * 60 * 1000;   // how long before it refetches
```

- **Colours** — the `SKY` array holds the gradient keyframes from deep night
  (`t: -1`) through sunrise (`t: 0`) to noon (`t: 1`). Edit those RGB triples to
  restyle the sky.
- **How dark it gets** — `drawSky()` lays a scrim over the sky scaled by how
  bright that sky actually is, so white page text stays readable at noon. If
  text ever looks washed out, raise the `0.95` multiplier there.
- **How much weather** — the intensity slider in the HUD, remembered per
  visitor. The `describe()` function maps WMO weather codes to what gets drawn.
- **Theme** — `[data-weather="on"]` in `style.css`. It's a separate attribute
  from `data-theme`, so light/dark still works underneath; it just sits below
  the dark block in the file so it wins on source order.

### Things it deliberately does

- Stops the animation loop when the tab is hidden
- Sheds particles automatically if frames actually drop, rather than assuming
  a device is slow
- Draws a static sky with no particles under `prefers-reduced-motion`
- Falls back to a clock-driven sky if the API is unreachable, rather than
  showing a broken page
- Keeps both canvases `pointer-events: none` so the page stays fully clickable
  underneath the rain
- Asks an iPhone to share its tilt only when the button is tapped, because
  Apple allows nothing else. If you come back with the sky already on, turn it
  off and on to get the tilt

## Tests

GitHub opens the site in Safari's engine and in Chromium at iPhone size on every
pull request. It presses the main buttons, looks for errors, sideways scrolling
and targets under 44px, and checks the share picture. Nothing leaves the test
machine, so the contact form, the weather service and the crash log are never
used. To run it yourself:

```bash
npm install --no-save --no-package-lock --prefix tests playwright@1
tests/node_modules/.bin/playwright install webkit chromium
node --test tests/*.test.mjs
```

## Deploying

Netlify is connected to this repo. Pushing to `main` deploys automatically —
there's no build step, so the site is live within about a minute.

## Crash log

If the page breaks in someone's browser, `signals.js` tells the shared crash log at
[murder-cycle.netlify.app/crashes](https://murder-cycle.netlify.app/crashes). It sends the error,
file, line, browser and a random id made at the first crash. It sends nothing until something
breaks, and nothing at all with Do Not Track on. The original of the file is in the
Murder-Cycle repo: change it there, then copy it here.

Its tag sits on line 8 of `index.html`, in what was an empty line, so the line numbers above still hold.

## Change log

- **2026-12-30** — Added the crash log: `signals.js` and its tag in `index.html`.
- **2027-01-01** — Phone and sharing pass:
  - A shared link now shows a picture (`assets/share.jpg`), and the site has an
    iPhone Home Screen icon. `docs/share-image.py` draws both.
  - Every button and link can be hit with a 44px fingertip, including the menu
    button. The look is the same, apart from a little more room between the
    footer links, the two contact links and the social icons on a phone.
  - Turning on weather mode asks an iPhone for its tilt, so the sky can move with
    the phone. With reduced motion on, the still sky no longer goes blank when
    the window changes size.
  - The NBA Hangman and QR Code Generator cards describe version 2.0 of each.
    "Trouble-shooting" says "Experienced" like the others. The nav blur works in
    older Safari.
  - Added tests (see "Tests"). `index.html` grew by seven lines, so the line
    numbers above moved.
