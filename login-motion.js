(() => {
  "use strict";
  const panel = document.querySelector("#view-login .ll");
  const mark = panel.querySelector(".llogo");
  const button = document.querySelector("#lbtn");
  const enabled = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

  function reset() {
    panel.classList.remove("motion-lit");
    panel.style.removeProperty("--light-x");
    panel.style.removeProperty("--light-y");
    mark.style.removeProperty("transform");
    button.style.removeProperty("translate");
  }

  panel.addEventListener("pointermove", event => {
    if (!enabled.matches || event.pointerType !== "mouse") return;
    const rect = panel.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    panel.style.setProperty("--light-x", `${x * 100}%`);
    panel.style.setProperty("--light-y", `${y * 100}%`);
    panel.classList.add("motion-lit");
    mark.style.transform = `perspective(500px) rotateX(${(0.5 - y) * 6}deg) rotateY(${(x - 0.5) * 6}deg)`;
  });
  panel.addEventListener("pointerleave", reset);
  button.addEventListener("pointermove", event => {
    if (!enabled.matches || event.pointerType !== "mouse") return;
    const rect = button.getBoundingClientRect();
    button.style.translate = `${((event.clientX - rect.left) / rect.width - 0.5) * 4}px ${((event.clientY - rect.top) / rect.height - 0.5) * 4}px`;
  });
  const release = () => button.style.removeProperty("translate");
  button.addEventListener("pointerleave", release);
  button.addEventListener("blur", release);
  enabled.addEventListener("change", reset);
})();
