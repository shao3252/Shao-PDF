/* SHAO PDF theme switcher — remembers the selected theme on this device. */
(() => {
  "use strict";
  const key = "shao-pdf-theme";
  const saved = localStorage.getItem(key);
  const initial = saved === "light" || saved === "dark" ? saved : "dark";
  document.documentElement.dataset.theme = initial;
  const meta = document.querySelector('meta[name="theme-color"]');
  const update = theme => {
    document.documentElement.dataset.theme = theme;
    if (meta) meta.content = theme === "light" ? "#f7f7fb" : "#09090f";
    const button = document.getElementById("themeToggle");
    if (button) {
      button.textContent = theme === "dark" ? "☀ Light theme" : "☾ Dark theme";
      button.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
      button.setAttribute("aria-pressed", String(theme === "light"));
    }
  };
  document.addEventListener("DOMContentLoaded", () => {
    const nav = document.querySelector(".top-nav");
    if (!nav || document.getElementById("themeToggle")) return;
    const button = document.createElement("button");
    button.id = "themeToggle";
    button.className = "theme-toggle";
    button.type = "button";
    button.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      localStorage.setItem(key, next);
      update(next);
    });
    nav.appendChild(button);
    update(document.documentElement.dataset.theme || "dark");
  });
})();