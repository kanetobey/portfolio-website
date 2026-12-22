// DEAL-IN — cards land one after another like a dealt hand.
//
// Markup:   <div data-deal> …cards… </div>
//           The cards are the direct children, or, if any descendants are
//           marked data-deal-card, exactly those.
// Trigger:  each card is dealt when it scrolls into view. Cards that enter
//           together (a row of two, a whole grid on a tall screen) are
//           staggered; a single card entering alone lands at once. That
//           makes the same code right for a desktop grid and a phone column.
// Replay:   WebEffects.dealIn.deal(container) — call it after changing which
//           cards are shown (a filter) to deal the visible ones again.
// Fallback: reduced motion gets a plain fade with no travel. No
//           IntersectionObserver, or no JavaScript, and the cards are
//           simply there.

(function () {
    const API = (window.WebEffects = window.WebEffects || {});
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = () =>
        motion.matches || document.documentElement.classList.contains("fx-reduce");

    const TRAVEL = 620; // ms — matches the transform transition in deal-in.css
    const STAGGER = 110; // ms between cards — matches deal-in.css
    const GENTLE_STAGGER = 60;
    const LEAN = 0.6; // how far toward the group's middle a card starts
    const TILT = 6; // degrees, alternating

    const state = new WeakMap(); // container -> { observer, timers }

    function cardsOf(container) {
        const marked = container.querySelectorAll("[data-deal-card]");
        const all = marked.length ? [...marked] : [...container.children];
        return all.filter((card) => card.offsetParent !== null); // skip hidden ones
    }

    // Put a card back exactly as the host page had it.
    function release(card) {
        card.classList.remove("deal-card", "is-dealt");
        card.style.removeProperty("--deal-x");
        card.style.removeProperty("--deal-r");
        card.style.removeProperty("--deal-i");
    }

    function stop(container) {
        const s = state.get(container);
        if (!s) return;
        s.observer.disconnect();
        s.timers.forEach(clearTimeout);
        container.querySelectorAll(".deal-card").forEach(release);
        container.classList.remove("deal-ready", "deal-gentle");
        state.delete(container);
    }

    function deal(container) {
        stop(container);
        if (!("IntersectionObserver" in window)) return;

        const cards = cardsOf(container);
        if (!cards.length) return;
        const gentle = reduced();
        const timers = [];

        // Measure while everything is still at rest, then hide.
        const box = container.getBoundingClientRect();
        const middle = box.left + box.width / 2;
        cards.forEach((card, n) => {
            const r = card.getBoundingClientRect();
            const lean = (middle - (r.left + r.width / 2)) * LEAN;
            card.style.setProperty("--deal-x", lean.toFixed(1) + "px");
            card.style.setProperty("--deal-r", (n % 2 ? TILT : -TILT) + "deg");
            card.classList.add("deal-card");
        });
        container.classList.toggle("deal-gentle", gentle);
        container.classList.add("deal-ready");
        void container.offsetWidth; // commit the hidden state before any card lands

        let remaining = cards.length;
        const observer = new IntersectionObserver(
            (entries) => {
                const arriving = entries
                    .filter((entry) => entry.isIntersecting)
                    .map((entry) => entry.target)
                    .sort((a, b) => cards.indexOf(a) - cards.indexOf(b));

                arriving.forEach((card, order) => {
                    observer.unobserve(card);
                    card.style.setProperty("--deal-i", order);
                    card.classList.add("is-dealt");

                    const wait = gentle
                        ? 260 + order * GENTLE_STAGGER
                        : TRAVEL + order * STAGGER;
                    timers.push(
                        setTimeout(() => {
                            release(card);
                            if (--remaining === 0) stop(container);
                        }, wait + 80)
                    );
                });
            },
            { threshold: 0.12 }
        );
        cards.forEach((card) => observer.observe(card));
        state.set(container, { observer, timers });
    }

    API.dealIn = { deal, stop };

    const start = () => document.querySelectorAll("[data-deal]").forEach(deal);
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();
