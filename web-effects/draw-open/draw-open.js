// DRAW-OPEN — a picture is uncovered instead of fading in.
//
// Markup:   <div data-draw-open><img src="…" alt="…"></div>
//           data-draw-open="top" (default) | "left" | "center"
//           data-draw-delay="350"   optional extra delay in ms, e.g. to
//                                   wait for the card it sits in to land
// Trigger:  when the frame scrolls into view, once. Frames that enter
//           together open one after another.
// Fallback: reduced motion gets a plain fade. No IntersectionObserver, or
//           no JavaScript, and the picture is simply there.
// API:      WebEffects.drawOpen.init(root?)    arm frames added later
//           WebEffects.drawOpen.replay(root?)  close and play again

(function () {
    const API = (window.WebEffects = window.WebEffects || {});
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = () =>
        motion.matches || document.documentElement.classList.contains("fx-reduce");

    let observer = null;
    const cleanups = new WeakMap();

    // Once open, drop every trace so the host's own styles are all that's left.
    function release(frame) {
        clearTimeout(cleanups.get(frame));
        cleanups.delete(frame);
        frame.classList.remove("draw-armed", "draw-gentle", "is-open");
        frame.style.removeProperty("--draw-i");
        frame.style.removeProperty("--draw-wait");
    }

    function open(frame, order) {
        const wait = Number(frame.dataset.drawDelay) || 0;
        const gentle = frame.classList.contains("draw-gentle");
        frame.style.setProperty("--draw-i", order);
        frame.style.setProperty("--draw-wait", gentle ? "0ms" : wait + "ms");
        frame.classList.add("is-open");
        const total = gentle ? 320 + order * 60 : 1300 + order * 120 + wait;
        cleanups.set(frame, setTimeout(() => release(frame), total + 100));
    }

    function init(root) {
        if (!("IntersectionObserver" in window)) return;
        if (!observer) {
            observer = new IntersectionObserver(
                (entries) => {
                    entries
                        .filter((entry) => entry.isIntersecting)
                        .forEach((entry, order) => {
                            observer.unobserve(entry.target);
                            open(entry.target, order);
                        });
                },
                { threshold: 0.2 }
            );
        }
        const gentle = reduced();
        (root || document).querySelectorAll("[data-draw-open]").forEach((frame) => {
            if (frame.classList.contains("draw-armed")) return;
            frame.classList.toggle("draw-gentle", gentle);
            frame.classList.add("draw-armed");
            observer.observe(frame);
        });
    }

    function replay(root) {
        (root || document).querySelectorAll("[data-draw-open]").forEach((frame) => {
            if (observer) observer.unobserve(frame);
            release(frame);
        });
        void document.documentElement.offsetWidth; // commit the rest state first
        init(root);
    }

    API.drawOpen = { init, replay };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => init());
    } else {
        init();
    }
})();
