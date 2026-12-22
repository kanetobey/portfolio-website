// HALFTONE PORTRAIT — a photo arrives as newsprint dots that develop from
// the bottom up, then resolve into the real photo. It plays once and ends
// on the plain <img>: when it is done there is no canvas and nothing running.
//
// Markup:   <div data-halftone style="color: (dot ink)"><img src="…" alt="…"></div>
//           The wrapper must size the image (the usual avatar/hero frame).
// How:      plain 2D canvas, no WebGL. The photo is read once at low
//           resolution; each dot of a 45° grid is sized by how dark the
//           photo is there (or how bright, when the ink is lighter than the
//           photo's surroundings, as in a dark theme).
// Fallback: reduced motion, no canvas, an image the page isn't allowed to
//           read (a cross-origin file), or a device that can't keep up —
//           the plain photo, immediately.
// API:      WebEffects.halftone.play(wrapper)   run it (again)

(function () {
    const API = (window.WebEffects = window.WebEffects || {});
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = () =>
        motion.matches || document.documentElement.classList.contains("fx-reduce");

    const DURATION = 1900; // ms, start to plain photo
    const SAMPLE = 120; // the photo is read at this many pixels across
    const ANGLE = Math.PI / 4; // classic 45° screen
    const SLOW_FRAME = 60; // ms; a frame slower than this counts as missed…
    const SLOW_LIMIT = 4; // …and this many of them ends the effect early
    const running = new WeakMap(); // wrapper -> cancel()

    const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

    function inkOf(host) {
        const m = getComputedStyle(host).color.match(/[\d.]+/g) || [0, 0, 0];
        const [r, g, b] = m.map(Number);
        return { css: `rgb(${r}, ${g}, ${b})`, dark: 0.2126 * r + 0.7152 * g + 0.0722 * b < 140 };
    }

    // Read the photo the way object-fit: cover shows it, at low resolution.
    function sample(img, w, h) {
        const sw = SAMPLE;
        const sh = Math.max(1, Math.round((SAMPLE * h) / w));
        const c = document.createElement("canvas");
        c.width = sw;
        c.height = sh;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        const scale = Math.max(sw / img.naturalWidth, sh / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, (sw - dw) / 2, (sh - dh) / 2, dw, dh);
        return { data: ctx.getImageData(0, 0, sw, sh).data, sw, sh }; // throws if cross-origin
    }

    function buildDots(img, w, h, darkInk) {
        const { data, sw, sh } = sample(img, w, h);
        const cell = Math.min(Math.max(w / 54, 4.5), 9); // dot pitch in CSS px
        const cos = Math.cos(ANGLE);
        const sin = Math.sin(ANGLE);
        const reach = Math.ceil(Math.hypot(w, h) / cell / 2) + 1;
        const rowHeight = cell;
        const rows = []; // dots grouped into horizontal bands, top to bottom

        for (let u = -reach; u <= reach; u++) {
            for (let v = -reach; v <= reach; v++) {
                const x = w / 2 + (u * cos - v * sin) * cell;
                const y = h / 2 + (u * sin + v * cos) * cell;
                if (x < -cell || y < -cell || x > w + cell || y > h + cell) continue;

                const px = Math.min(sw - 1, Math.max(0, Math.round((x / w) * (sw - 1))));
                const py = Math.min(sh - 1, Math.max(0, Math.round((y / h) * (sh - 1))));
                const i = (py * sw + px) * 4;
                const alpha = data[i + 3] / 255;
                const light = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
                const weight = (darkInk ? 1 - light : light) * alpha;
                if (weight < 0.04) continue;

                // area, not radius, tracks the tone — that is what makes it read as a photo
                const r = cell * 0.74 * Math.sqrt(weight);
                const band = Math.min(Math.max(Math.floor(y / rowHeight), 0), Math.ceil(h / rowHeight));
                (rows[band] = rows[band] || []).push(x, y, r);
            }
        }
        return { rows, rowHeight };
    }

    // Stop anything in flight and clear every trace of it.
    function reset(host) {
        const cancel = running.get(host);
        if (cancel) cancel();
        host.classList.remove("is-developing", "is-developed");
        host.style.removeProperty("--halftone-solid");
        host.style.removeProperty("--halftone-edge");
        const old = host.querySelector(":scope > .halftone__dots");
        if (old) old.remove();
    }

    // The resting state: the plain photo and nothing else.
    function finish(host) {
        reset(host);
        host.classList.add("is-developed");
    }

    function play(host) {
        const img = host.querySelector(":scope > img");
        reset(host);
        if (!img || reduced()) return finish(host);

        const begin = () => {
            const w = host.clientWidth;
            const h = host.clientHeight;
            if (!w || !h || !img.naturalWidth) return finish(host);

            let dots;
            const ink = inkOf(host);
            try {
                dots = buildDots(img, w, h, ink.dark);
            } catch (error) {
                return finish(host); // can't read the pixels: the plain photo
            }

            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            if (!ctx) return finish(host);
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            canvas.className = "halftone__dots";
            canvas.setAttribute("aria-hidden", "true");
            ctx.scale(dpr, dpr);
            ctx.fillStyle = ink.css;

            let frame = 0;
            let stopped = false;
            running.set(host, () => {
                stopped = true;
                cancelAnimationFrame(frame);
                running.delete(host);
            });

            host.classList.add("is-developing");
            host.append(canvas);

            const started = performance.now();
            let previous = started;
            let slowFrames = 0;
            const draw = (now) => {
                if (stopped) return;
                // A device that keeps missing frames gets the plain photo now
                // rather than a stuttering animation.
                if (now - previous > SLOW_FRAME && ++slowFrames >= SLOW_LIMIT) return finish(host);
                previous = now;
                const t = Math.min((now - started) / DURATION, 1);

                // The photo is uncovered from the bottom: fully solid below
                // `solid`, fading out up to `edge` (both in % of the height).
                host.style.setProperty("--halftone-solid", ((t - 0.58) / 0.42) * 100 + "%");
                host.style.setProperty("--halftone-edge", ((t - 0.42) / 0.42) * 100 + "%");

                ctx.clearRect(0, 0, w, h);
                for (let band = 0; band < dots.rows.length; band++) {
                    const row = dots.rows[band];
                    if (!row) continue;
                    const p = 1 - (band * dots.rowHeight) / h; // 0 at the bottom, 1 at the top
                    const grow = ease((t - 0.45 * p) / 0.18); // dots swell in, bottom first
                    if (grow <= 0) continue;
                    const resolve = ease((t - 0.42 - 0.42 * p) / 0.16); // then give way to the photo
                    if (resolve >= 1) continue;

                    const size = grow * (1 - 0.35 * resolve);
                    ctx.globalAlpha = 1 - resolve;
                    ctx.beginPath();
                    for (let i = 0; i < row.length; i += 3) {
                        const r = row[i + 2] * size;
                        ctx.moveTo(row[i] + r, row[i + 1]);
                        ctx.arc(row[i], row[i + 1], r, 0, 6.2832);
                    }
                    ctx.fill();
                }

                if (t < 1) frame = requestAnimationFrame(draw);
                else finish(host);
            };
            frame = requestAnimationFrame(draw);
        };

        if (img.complete && img.naturalWidth) begin();
        else {
            img.addEventListener("load", begin, { once: true });
            img.addEventListener("error", () => finish(host), { once: true });
        }
    }

    API.halftone = { play };

    const start = () => document.querySelectorAll("[data-halftone]").forEach(play);
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();
