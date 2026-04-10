// Fade in the cinema bars after a short delay
requestAnimationFrame(() => {
  setTimeout(() => {
    document.getElementById("top")?.classList.add("show");
    document.getElementById("bottom")?.classList.add("show");
    document.getElementById("label")?.classList.add("show");
  }, 50);
});
