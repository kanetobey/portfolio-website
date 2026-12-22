// CARD TILT — a card leans toward the pointer and a soft light follows it.
//
// Markup:   <article data-tilt> … </article>
// Pointer:  mouse or pen only. The lean is capped at a few degrees: enough
//           to feel the card respond, not enough to make text hard to read.
// Touch:    no pointer to follow, so each card gets one sweep of light the
//           first time it scrolls into view.
// Pausing:  a card with data-tilt-off (or inside one) is left alone — set
//           it while a card is flipped, open, or being dragged.
// Fallback: reduced motion gets neither the lean nor the sweep.
// API:      WebEffects.cardTilt.init(root?)   bind cards added later
//           WebEffects.cardTilt.sweep(card)   play the touch sweep on demand

(function () {
    const API = (window.WebEffects = window.WebEffects || {});
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = () =>
        motion.matches || document.documentElement.classList.contains("fx-reduce");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

    const MAX = 5; // degrees of lean at the card's edge
    const bound = new WeakSet();
    let sweepWatch = null;

    function lightOf(card) {
        let light = card.querySelector(":scope > .tilt-light");
        if (!light) {
            light = document.createElement("span");
            light.className = "tilt-light";
            light.setAttribute("aria-hidden", "true");
            card.append(light);
        }
        return light;
    }

    // Where the card sits on the page before any transform is applied.
    function layoutBox(el) {
        let left = 0;
        let top = 0;
        for (let node = el; node; node = node.offsetParent) {
            left += node.offsetLeft;
            top += node.offsetTop;
        }
        return { left, top, width: el.offsetWidth, height: el.offsetHeight };
    }

    function flatten(card) {
        card.classList.remove("is-tilting");
        card.style.setProperty("--tilt-rx", "0deg");
        card.style.setProperty("--tilt-ry", "0deg");
    }

    function bindPointer(card) {
        let frame = 0;
        let last = null;

        const apply = () => {
            frame = 0;
            if (!last || reduced() || card.closest("[data-tilt-off]")) {
                flatten(card);
                return;
            }
            // Measured from the card's layout position, which ignores
            // transforms, so the lean can't feed back into its own reading.
            const box = layoutBox(card);
            const x = Math.min(Math.max((last.pageX - box.left) / box.width, 0), 1);
            const y = Math.min(Math.max((last.pageY - box.top) / box.height, 0), 1);
            card.style.setProperty("--tilt-ry", ((x - 0.5) * 2 * MAX).toFixed(2) + "deg");
            card.style.setProperty("--tilt-rx", ((0.5 - y) * 2 * MAX).toFixed(2) + "deg");
            card.style.setProperty("--tilt-gx", (x * 100).toFixed(1) + "%");
            card.style.setProperty("--tilt-gy", (y * 100).toFixed(1) + "%");
            card.classList.add("is-tilting");
        };

        card.addEventListener("pointermove", (event) => {
            if (event.pointerType === "touch") return;
            last = event;
            if (!frame) frame = requestAnimationFrame(apply);
        });
        card.addEventListener("pointerleave", () => {
            last = null;
            if (frame) cancelAnimationFrame(frame);
            frame = 0;
            flatten(card);
        });
    }

    function sweep(card) {
        if (reduced() || card.closest("[data-tilt-off]")) return;
        const light = lightOf(card);
        light.classList.remove("is-sweeping");
        void light.offsetWidth; // restart the animation if it already ran
        light.classList.add("is-sweeping");
        light.addEventListener(
            "animationend",
            () => light.classList.remove("is-sweeping"),
            { once: true }
        );
    }

    function init(root) {
        const cards = (root || document).querySelectorAll("[data-tilt]");
        const touch = !finePointer.matches;

        if (touch && !sweepWatch && "IntersectionObserver" in window) {
            sweepWatch = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (!entry.isIntersecting) return;
                        sweepWatch.unobserve(entry.target);
                        sweep(entry.target);
                    });
                },
                { threshold: 0.6 }
            );
        }

        cards.forEach((card) => {
            if (bound.has(card)) {
                if (touch && sweepWatch) sweepWatch.observe(card); // re-arm on re-init
                return;
            }
            bound.add(card);
            lightOf(card);
            if (touch) {
                if (sweepWatch) sweepWatch.observe(card);
            } else {
                bindPointer(card);
            }
        });
    }

    API.cardTilt = { init, sweep };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => init());
    } else {
        init();
    }
})();
