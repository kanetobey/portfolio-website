// targeting element from html file for hamburger menu //

function toggleMenu() {
    const menu = document.querySelector(".menu-links");
    const icon = document.querySelector(".hamburger-icon");
    const isOpen = menu.classList.toggle("open");
    icon.classList.toggle("open", isOpen);
    // keep screen readers in sync with what's on screen
    icon.setAttribute("aria-expanded", String(isOpen));
}

// light / dark mode toggle //
// The starting theme is set by the inline script in index.html so the page
// never paints the wrong one first. This only handles clicks after that.

function applyTheme(next) {
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    syncThemeColor(next);
}

// The new theme sweeps out of the toggle that was clicked as a growing
// circle (a "dark mode wipe") instead of swapping in one frame. Browsers
// without the View Transitions API, and visitors who prefer reduced
// motion, get the instant swap they always had.
function toggleTheme(event) {
    const next =
        document.documentElement.getAttribute("data-theme") === "dark"
            ? "light"
            : "dark";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!document.startViewTransition || reduced) {
        applyTheme(next);
        return;
    }

    // the circle grows from the center of whichever toggle was pressed
    let x = window.innerWidth / 2;
    let y = 0;
    const btn = event && event.currentTarget instanceof Element ? event.currentTarget : null;
    if (btn) {
        const r = btn.getBoundingClientRect();
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
    }
    // just far enough to reach the viewport's furthest corner
    const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready
        .then(() => {
            document.documentElement.animate(
                {
                    clipPath: [
                        `circle(0px at ${x}px ${y}px)`,
                        `circle(${radius}px at ${x}px ${y}px)`,
                    ],
                },
                {
                    duration: 450,
                    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
                    // clip the NEW page's snapshot — the old theme sits
                    // beneath and is eaten by the growing circle
                    pseudoElement: "::view-transition-new(root)",
                }
            );
        })
        .catch(() => {}); // a skipped transition still applied the theme
}

// keeps the mobile browser chrome matching the page instead of staying cream
function syncThemeColor(theme) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        meta.setAttribute("content", theme === "dark" ? "#101413" : "#faf9f6");
    }
}

// Follow the system setting as it changes, until a choice has been saved.

window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", (event) => {
        if (!localStorage.getItem("theme")) {
            const theme = event.matches ? "dark" : "light";
            document.documentElement.setAttribute("data-theme", theme);
            syncThemeColor(theme);
        }
    });

syncThemeColor(document.documentElement.getAttribute("data-theme"));

// job durations //
// Each span carries its own dates in the HTML (data-span-from / data-span-to),
// so the markup stays the source of truth and the current role keeps counting
// on its own instead of going stale like the old hardcoded "3+ years" did.
// Leaving off data-span-to means "until now".

function formatSpan(from, to) {
    let months =
        (to.getFullYear() - from.getFullYear()) * 12 +
        (to.getMonth() - from.getMonth());

    // A job started on the 30th isn't a month old on the 1st.
    if (to.getDate() < from.getDate()) months--;
    if (months < 0) months = 0;

    const years = Math.floor(months / 12);
    const rest = months % 12;
    const parts = [];

    if (years) parts.push(years + (years === 1 ? " year" : " years"));
    if (rest) parts.push(rest + (rest === 1 ? " month" : " months"));

    return parts.join(" ") || "Less than a month";
}

function updateSpans() {
    document.querySelectorAll("[data-span-from]").forEach((el) => {
        // parsed as local midnight — a bare "YYYY-MM-DD" is treated as UTC and
        // can land on the previous day for anyone west of Greenwich
        const from = new Date(el.dataset.spanFrom + "T00:00:00");
        const to = el.dataset.spanTo
            ? new Date(el.dataset.spanTo + "T00:00:00")
            : new Date();
        if (isNaN(from)) return; // bad date in the markup — leave the fallback text
        buildOdometer(el, formatSpan(from, to));
    });
}

// number odometer //
// A duration like "2 years 1 month" is rebuilt so every digit is a small
// window onto a strip of digits (see .odo in style.css). The strips sit on 0
// until the duration scrolls into view, then roll to their digit. After
// that, every 5-8 seconds while it is on screen, each digit rolls one full
// turn and lands on itself again. The real sentence stays in the page for
// screen readers; the rolling copy is hidden from them.

const ODO_ROLL = 900; // ms one digit takes to roll — matches .odo__strip
const ODO_STAGGER = 110; // ms each later digit waits — matches .odo__strip
const ODO_GAP_MIN = 5000; // shortest wait between repeat rolls
const ODO_GAP_MAX = 8000; // longest wait between repeat rolls

function buildOdometer(el, text) {
    const spoken = document.createElement("span");
    spoken.className = "visually-hidden";
    spoken.textContent = text;

    const shown = document.createElement("span");
    shown.setAttribute("aria-hidden", "true");
    let index = 0;
    for (const char of text) {
        if (char < "0" || char > "9") {
            shown.append(char);
            continue;
        }
        const cell = document.createElement("span");
        cell.className = "odo";
        const strip = document.createElement("span");
        strip.className = "odo__strip";
        strip.style.setProperty("--d", char);
        strip.style.setProperty("--i", index++); // later digits start later
        // 0-9 twice: the second run is what a repeat roll travels through,
        // so the digit keeps turning the same way instead of rewinding
        for (let n = 0; n <= 19; n++) {
            const digit = document.createElement("span");
            digit.textContent = n % 10;
            strip.append(digit);
        }
        cell.append(strip);
        shown.append(cell);
    }

    el.textContent = "";
    el.append(spoken, shown);

    // Without an observer the digits would be stuck on 0 — a wrong number
    // is worse than no animation, so show the right one straight away.
    if (!("IntersectionObserver" in window)) {
        el.classList.add("is-rolled");
        return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;

    function scheduleRoll() {
        const gap = ODO_GAP_MIN + Math.random() * (ODO_GAP_MAX - ODO_GAP_MIN);
        setTimeout(rollAgain, gap);
    }

    // Roll every digit on one full turn, then, once they have all landed,
    // jump back to the same digit in the first run of 0-9. The jump is
    // invisible (same digit, no transition) and leaves room to roll again.
    function rollAgain() {
        scheduleRoll();
        if (!inView || document.hidden || reduced.matches) return;
        el.style.setProperty("--turn", 1);
        setTimeout(() => {
            el.classList.add("is-snapping");
            el.style.removeProperty("--turn");
            void el.offsetWidth; // apply the jump before transitions come back
            el.classList.remove("is-snapping");
        }, ODO_ROLL + (index - 1) * ODO_STAGGER + 150);
    }

    const observer = new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        if (!inView || el.classList.contains("is-rolled")) return;
        el.classList.add("is-rolled");
        if (index) scheduleRoll(); // "Less than a month" has nothing to roll
    });
    observer.observe(el);
}

updateSpans();

// project card flip //
// "Details" turns a card over; the corner arrow (or Escape) turns it back.
// Focus follows the flip so keyboard users land on the face they can see.

function setFlip(card, flipped, moveFocus = true) {
    // one card open at a time — four open backs is a wall of text and the
    // grid loses its shape
    if (flipped) {
        document.querySelectorAll(".project-card.is-flipped").forEach((other) => {
            if (other !== card) setFlip(other, false, false);
        });
    }

    card.classList.toggle("is-flipped", flipped);
    card.querySelector(".project-flip").setAttribute("aria-expanded", String(flipped));
    card.querySelector(".project-card__back").setAttribute("aria-hidden", String(!flipped));
    if (!moveFocus) return;

    // Follow the rotation rather than a hardcoded delay, so the timing can
    // never drift out of sync with the CSS. The timeout is only a fallback
    // for when the transition doesn't fire (reduced motion, hidden tab).
    const inner = card.querySelector(".project-card__inner");
    const target = card.querySelector(flipped ? ".project-unflip" : ".project-flip");
    let done = false;
    const land = () => {
        if (done) return;
        done = true;
        inner.removeEventListener("transitionend", onEnd);
        target.focus({ preventScroll: true });
    };
    const onEnd = (event) => {
        if (event.propertyName === "transform") land();
    };
    inner.addEventListener("transitionend", onEnd);
    setTimeout(land, 600);
}

document.addEventListener("click", (event) => {
    if (!event.target.closest) return;
    const open = event.target.closest(".project-flip");
    const close = event.target.closest(".project-unflip");
    if (open) setFlip(open.closest(".project-card"), true);
    else if (close) setFlip(close.closest(".project-card"), false);
});

document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const flipped = document.querySelector(".project-card.is-flipped");
    if (flipped) setFlip(flipped, false);
});


// scroll reveal //
// Sections and cards rise into place once, the first time they come into
// view. The hiding styles only exist under html.js, which the inline script
// in the head sets — so with JS off nothing is ever hidden.

function initReveal() {
    const targets = document.querySelectorAll("[data-reveal]");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // No observer support, or the visitor asked for less motion: show
    // everything immediately rather than leaving it stuck at opacity 0.
    if (reduced || !("IntersectionObserver" in window)) {
        targets.forEach((el) => el.classList.add("is-revealed"));
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                reveal(entry.target);
            });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    function reveal(el) {
        el.classList.add("is-revealed");
        observer.unobserve(el); // once each, never again
        if (el.classList.contains("section__text__p1")) decodeText(el);
    }

    // A jump — a nav anchor, End, a fast flick — can move the viewport past a
    // section between frames, so it never intersects and would stay invisible
    // forever. This sweeps up anything the viewport has already passed.
    let queued = false;
    function sweep() {
        queued = false;
        let remaining = 0;
        targets.forEach((el) => {
            if (el.classList.contains("is-revealed")) return;
            if (el.getBoundingClientRect().top < window.innerHeight) reveal(el);
            else remaining++;
        });
        if (!remaining) window.removeEventListener("scroll", onScroll);
    }
    function onScroll() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(sweep);
    }

    targets.forEach((el) => observer.observe(el));
    window.addEventListener("scroll", onScroll, { passive: true });
    sweep(); // anything on screen at load shows without waiting

    // the hero's label is on screen from the start, so it has no reveal to
    // ride on — it decodes as the page opens
    document
        .querySelectorAll(".section__text__p1:not([data-reveal])")
        .forEach(decodeText);
}

// text decode //
// The small mono label above a heading arrives scrambled and settles into
// its words from the left, once, as its section is revealed. Only the
// characters change: the label is monospace, so its width never moves.
// Called from initReveal only, so it never runs under reduced motion. The
// real words stay readable to screen readers the whole time.

const DECODE_GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+<>/=";
const DECODE_LEAD = 140; // ms of pure scramble before the first letter lands
const DECODE_STEP = 42; // ms between one letter landing and the next
const DECODE_CHURN = 55; // ms between reshuffles of the unsettled letters

function decodeText(el) {
    const text = el.textContent;
    const chars = [...text];

    const spoken = document.createElement("span");
    spoken.className = "visually-hidden";
    spoken.textContent = text;
    const shown = document.createElement("span");
    shown.setAttribute("aria-hidden", "true");
    el.textContent = "";
    el.append(spoken, shown);

    const start = performance.now();
    let lastChurn = -Infinity;
    let scramble = [];

    function frame(now) {
        const landed = Math.floor((now - start - DECODE_LEAD) / DECODE_STEP);
        if (landed >= chars.length) {
            el.textContent = text; // done — back to the plain original
            return;
        }
        if (now - lastChurn >= DECODE_CHURN) {
            lastChurn = now;
            scramble = chars.map(
                () => DECODE_GLYPHS[Math.floor(Math.random() * DECODE_GLYPHS.length)]
            );
        }
        // spaces and punctuation hold still so the words keep their shape
        shown.textContent = chars
            .map((char, i) => (i < landed || !/[a-z0-9]/i.test(char) ? char : scramble[i]))
            .join("");
        requestAnimationFrame(frame);
    }
    frame(start); // first scramble now, so the label is never blank for a frame
}

initReveal();

// project filter //
// The tabs above the grid show every project or just one category. The
// highlight is a single pill that glides to the pressed tab: its position
// and width are read off the tab itself and handed to the stylesheet as
// custom properties, so the only thing that animates is a transform. It is
// measured again on resize and once the webfonts land, because both change
// how wide a tab is.

(function () {
    const filter = document.querySelector(".project-filter");
    if (!filter) return;
    const tabs = Array.from(filter.querySelectorAll(".project-filter__tab"));
    const cards = Array.from(document.querySelectorAll("#projects .project-card"));
    const rows = Array.from(document.querySelectorAll("#projects .about-containers"));

    function movePill() {
        const active = filter.querySelector('.project-filter__tab[aria-pressed="true"]');
        if (!active) return;
        filter.style.setProperty("--pill-x", active.offsetLeft + "px");
        filter.style.setProperty("--pill-w", active.offsetWidth + "px");
        // armed only once there is a real measurement — until then the
        // pressed tab paints its own background (see style.css)
        filter.classList.add("is-ready");
    }

    function applyFilter(name) {
        tabs.forEach((tab) => {
            tab.setAttribute("aria-pressed", String(tab.dataset.filter === name));
        });
        movePill();

        cards.forEach((card) => {
            const show = name === "all" || card.dataset.category === name;
            // a card can't stay turned over somewhere nobody can see it —
            // it would come back showing its back, and hold the one open
            // slot setFlip() allows
            if (!show && card.classList.contains("is-flipped")) setFlip(card, false, false);
            if (show && card.hidden) {
                card.classList.add("is-entering");
                card.addEventListener(
                    "animationend",
                    () => card.classList.remove("is-entering"),
                    { once: true }
                );
            }
            card.hidden = !show;
        });

        // a row with nothing left in it would still hold its margin open
        rows.forEach((row) => {
            row.hidden = !row.querySelector(".project-card:not([hidden])");
        });
    }

    filter.addEventListener("click", (event) => {
        const tab = event.target.closest(".project-filter__tab");
        if (!tab || tab.getAttribute("aria-pressed") === "true") return;
        applyFilter(tab.dataset.filter);
    });

    window.addEventListener("resize", movePill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
    movePill();
})();

// toasts //
// Small confirmations that stack like a deck at the bottom of the screen:
// the newest sits in front and older ones step back behind it. Each toast's
// place in the deck is written to --i and the stylesheet turns that number
// into a transform, so adding or removing one re-deals the whole stack with
// a single transition. The container is a polite live region and exists
// from page load — screen readers only announce changes to a region they
// already knew about.

const showToast = (function () {
    const MAX = 3; // past this the stack stops reading as a deck
    const LIFE = 3500; // ms a toast stays up
    const stack = document.createElement("div");
    stack.className = "toast-stack";
    stack.setAttribute("aria-live", "polite");
    document.body.appendChild(stack);

    function current() {
        return Array.from(stack.children).filter(
            (toast) => !toast.classList.contains("is-leaving")
        );
    }

    // newest is last in the DOM, so count back from the end
    function deal() {
        const live = current();
        live.forEach((toast, n) => {
            toast.style.setProperty("--i", String(live.length - 1 - n));
        });
    }

    // The weather HUD is pinned to the same edge of the screen. Where the two
    // would overlap — always on a phone, where the HUD spans the width — the
    // stack sits above the HUD instead. On a wide screen the HUD is off to
    // the left of a centered toast and nothing moves.
    let watchedHud = null;
    const hudWatch =
        "ResizeObserver" in window
            ? new ResizeObserver(() => {
                  if (stack.children.length) clearHud();
              })
            : null;

    function clearHud() {
        const hud = document.querySelector(".weather-hud");
        const front = stack.lastElementChild;
        let lift = 0;
        if (hud && front) {
            const box = hud.getBoundingClientRect();
            const left = (window.innerWidth - front.offsetWidth) / 2;
            const right = left + front.offsetWidth;
            const GAP = 12;
            if (box.right + GAP > left && box.left - GAP < right) {
                lift = window.innerHeight - box.top;
            }
        }
        stack.style.setProperty("--toast-lift", lift + "px");

        // the HUD opens and closes; follow it while a toast is up
        if (hudWatch && hud !== watchedHud) {
            hudWatch.disconnect();
            watchedHud = hud;
            if (hud) hudWatch.observe(hud);
        }
    }

    function dismiss(toast) {
        if (toast.classList.contains("is-leaving")) return;
        toast.classList.add("is-leaving");
        deal();
        // Removal follows the fade rather than a guessed delay; the timeout
        // is only the fallback for when no transition fires (hidden tab).
        let gone = false;
        const remove = () => {
            if (gone) return;
            gone = true;
            toast.remove();
        };
        toast.addEventListener("transitionend", (event) => {
            if (event.target === toast && event.propertyName === "opacity") remove();
        });
        setTimeout(remove, 600);
    }

    function show(message) {
        const toast = document.createElement("div");
        toast.className = "toast is-entering";
        // wrapped so the words can fade on their own once a toast is no
        // longer the front one
        const text = document.createElement("span");
        text.className = "toast__text";
        text.textContent = message;
        toast.appendChild(text);
        stack.appendChild(toast);

        const live = current();
        if (live.length > MAX) dismiss(live[0]);
        deal();
        clearHud();

        // Reading a layout value commits the entering state before it is
        // taken away again — without it there is nothing to transition from.
        void toast.offsetWidth;
        toast.classList.remove("is-entering");
        setTimeout(() => dismiss(toast), LIFE);
    }

    window.addEventListener("resize", () => {
        if (stack.children.length) clearHud();
    });

    return show;
})();

// copy email //
// The button beside the address puts it on the clipboard and says so with a
// toast. Both strings live on the button in index.html (data-copy and
// data-toast). The Clipboard API is missing on plain http, and a browser
// that has it can still refuse — either way the visitor is told plainly and
// shown the address, rather than getting a confirmation that isn't true.

document.addEventListener("click", (event) => {
    if (!event.target.closest) return;
    const btn = event.target.closest(".copy-email");
    if (!btn) return;
    const text = btn.dataset.copy;
    const failed = () => showToast("Couldn't copy — the address is " + text);

    if (!navigator.clipboard || !navigator.clipboard.writeText) {
        failed();
        return;
    }
    navigator.clipboard
        .writeText(text)
        .then(() => showToast(btn.dataset.toast || "Copied"), failed);
});

// contact form //
// Netlify collects the submission; this only takes over the sending, so the
// page stays where it is and the Send button can report on what it started.
// A post this small has no real upload progress, so the bar is honest about
// that: the stylesheet eases it toward 90% while the request is out, and it
// only completes — and the check only draws — once the response is back.
// With JavaScript off none of this runs and the form posts normally.

(function () {
    const form = document.querySelector(".contact-form");
    if (!form || !window.fetch) return;
    const send = form.querySelector(".contact-send");
    const status = form.querySelector(".contact-form__status");
    const error = form.querySelector(".contact-form__error");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Long enough for the button to finish becoming a bar before it has to
    // become something else. A reply can land inside one frame, and the
    // morph would be cut off mid-way. Pointless when nothing animates.
    const MIN_SENDING = 700;

    function setState(state) {
        form.classList.toggle("is-sending", state === "sending");
        form.classList.toggle("is-sent", state === "sent");
        // aria-disabled rather than disabled: a disabled button drops
        // keyboard focus on the floor mid-request
        if (state === "sending") send.setAttribute("aria-disabled", "true");
        else send.removeAttribute("aria-disabled");
        // set here, not sitting in the markup, so the live region has a
        // change to announce
        status.textContent = state === "sent" ? status.dataset.message : "";
    }

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (form.classList.contains("is-sending")) return;
        error.hidden = true;
        setState("sending");

        const request = fetch("/", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams(new FormData(form)).toString(),
        }).then(
            // fetch only rejects when the network fails — a 404 or a 500
            // still resolves, so the status has to be checked by hand
            (response) => response.ok,
            () => false
        );
        const settle = new Promise((resolve) => {
            setTimeout(resolve, reduced.matches ? 0 : MIN_SENDING);
        });

        Promise.all([request, settle]).then(([ok]) => {
            if (!ok) {
                // what was typed stays put so it can be sent again
                setState("idle");
                error.hidden = false;
                return;
            }
            const onButton = document.activeElement === send;
            form.reset();
            setState("sent");
            // the button is about to disappear; don't strand the keyboard
            if (onButton) status.focus({ preventScroll: true });
        });
    });

    // typing again after a send brings the button back for the next message
    form.addEventListener("input", () => {
        if (form.classList.contains("is-sent")) setState("idle");
    });
})();

// magnetic button //
// The hero's main button leans toward the cursor once it comes within
// reach, and springs back to center when it leaves. The pull is written
// to CSS custom properties so the stylesheet can compose it with the
// hover lift and press states. Pointer devices only — fingers don't
// hover — and skipped under reduced motion.

(function () {
    const btn = document.querySelector(".btn-magnetic");
    if (!btn) return;
    const able = window.matchMedia(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );

    const RANGE = 72; // px beyond the button's edges where the pull engages
    const PULL = 0.25; // fraction of the cursor's offset the button follows
    let magX = 0;
    let magY = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;

    function setPull(x, y) {
        magX = x;
        magY = y;
        btn.style.setProperty("--mag-x", x.toFixed(1) + "px");
        btn.style.setProperty("--mag-y", y.toFixed(1) + "px");
    }

    function update() {
        raf = 0;
        const r = btn.getBoundingClientRect();
        // the rect moves with the pull itself — subtract it to get the
        // button's resting center, or the magnet chases its own tail
        const bx = r.left + r.width / 2 - magX;
        const by = r.top + r.height / 2 - magY;
        const dx = cx - bx;
        const dy = cy - by;
        const near =
            Math.abs(dx) < r.width / 2 + RANGE && Math.abs(dy) < r.height / 2 + RANGE;
        if (near) setPull(dx * PULL, dy * PULL);
        else if (magX || magY) setPull(0, 0);
    }

    function onMove(event) {
        cx = event.clientX;
        cy = event.clientY;
        if (!raf) raf = requestAnimationFrame(update);
    }

    function bind() {
        if (able.matches) document.addEventListener("mousemove", onMove, { passive: true });
        else {
            document.removeEventListener("mousemove", onMove);
            if (magX || magY) setPull(0, 0);
        }
    }
    able.addEventListener("change", bind);
    bind();
})();

// playable preview //
// A card back can embed its live project in a phone-shaped frame. The iframe
// only gets its src the first time the preview is shown, so visitors who
// never open it never download the game. On wide screens flipping the card
// opens it automatically; on phones it stays collapsed behind the button so
// the embedded game can't capture the page scroll.

function setPreview(preview, open) {
    const stage = preview.querySelector(".project-preview__stage");
    const toggle = preview.querySelector(".project-preview__toggle");
    if (open) {
        const frame = stage.querySelector("iframe[data-src]");
        if (frame) {
            // Skeleton handoff: blocks shaped like the screen that is
            // coming hold the phone until the iframe reports loaded, then
            // the real thing fades in over them (styles in style.css).
            const phone = frame.parentElement;
            const skeleton = document.createElement("div");
            skeleton.className = "project-preview__skeleton";
            skeleton.setAttribute("aria-hidden", "true");
            ["is-logo", "is-tag", "is-btn", "is-btn-ghost"].forEach((name) => {
                const block = document.createElement("span");
                block.className = name;
                skeleton.append(block);
            });
            phone.prepend(skeleton);
            phone.classList.add("is-loading");
            frame.addEventListener(
                "load",
                () => {
                    phone.classList.remove("is-loading");
                    phone.classList.add("is-loaded");
                },
                { once: true }
            );

            frame.src = frame.dataset.src;
            frame.removeAttribute("data-src");
        }
    }
    stage.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Hide playable preview" : "Show playable preview";
}

document.addEventListener("click", (event) => {
    if (!event.target.closest) return;
    const toggle = event.target.closest(".project-preview__toggle");
    if (toggle) {
        const preview = toggle.closest(".project-preview");
        setPreview(preview, preview.querySelector(".project-preview__stage").hidden);
        return;
    }
    // flipping a card open on a wide screen expands its preview by itself
    const flip = event.target.closest(".project-flip");
    if (!flip) return;
    const preview = flip.closest(".project-card").querySelector(".project-preview");
    if (preview && window.matchMedia("(min-width: 48.0625rem)").matches) {
        setPreview(preview, true);
    }
});
