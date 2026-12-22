// Demo page toolbar. Demo pages only — no effect depends on this file.
//
//   Replay          fires "demo:replay" on the document; each demo page
//                   listens and plays its effect again.
//   Reduced motion  toggles the "fx-reduce" class on <html>. Every effect
//                   treats that class exactly like the visitor's own
//                   prefers-reduced-motion setting, so the fallback can be
//                   reviewed without changing a system setting.
//   Dark            flips data-theme, to see the effect on both palettes.

(function () {
    const root = document.documentElement;
    const replay = () => document.dispatchEvent(new CustomEvent("demo:replay"));

    document.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-demo]");
        if (!btn) return;
        const action = btn.dataset.demo;

        if (action === "reduce") {
            const on = root.classList.toggle("fx-reduce");
            btn.setAttribute("aria-pressed", String(on));
        } else if (action === "dark") {
            const dark = root.dataset.theme !== "dark";
            root.dataset.theme = dark ? "dark" : "light";
            btn.setAttribute("aria-pressed", String(dark));
        }
        replay();
    });
})();
