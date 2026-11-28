(() => {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let rafId = 0;
  let activeEl = null;
  let clientX = 0;
  let clientY = 0;

  const commit = () => {
    rafId = 0;
    if (!activeEl) return;
    const rect = activeEl.getBoundingClientRect();
    activeEl.style.setProperty("--lg-x", `${(clientX - rect.left).toFixed(1)}px`);
    activeEl.style.setProperty("--lg-y", `${(clientY - rect.top).toFixed(1)}px`);
  };

  document.addEventListener(
    "pointermove",
    (e) => {
      const target = e.target instanceof Element ? e.target.closest(".lg-interactive") : null;
      if (!target) return;
      activeEl = target;
      clientX = e.clientX;
      clientY = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(commit);
    },
    { passive: true }
  );
})();
