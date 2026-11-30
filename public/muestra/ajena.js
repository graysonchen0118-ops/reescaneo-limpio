// El panel manda la transparencia de la capa engañosa.
window.addEventListener("message", function (e) {
  if (e.source !== window.parent || !e.data || typeof e.data.opacidad !== "number") return;
  document.getElementById("capa").style.opacity = String(Math.max(0, Math.min(1, e.data.opacidad)));
});
