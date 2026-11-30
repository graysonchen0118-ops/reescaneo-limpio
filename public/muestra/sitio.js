// Envío del formulario, lista de puestos y números de la portada.
window.enviarConsulta = function (f) {
  var nombre = document.getElementById("f-nombre").value;
  var texto = document.getElementById("f-texto").value;
  var estado = document.getElementById("f-estado");
  estado.textContent = "Enviando...";
  fetch("/sitio/recibir", { method: "POST" })
    .then(function (r) { return r.json(); })
    .then(function (r) {
      estado.textContent = "Consulta enviada. Su número es " + r.numero + ".";
      f.reset();
      window.avisarPanel({ tipo: "consulta", nombre: nombre, texto: texto });
    })
    .catch(function () { estado.textContent = "No se pudo enviar. Pruebe de nuevo."; });
  return false;
};
window.verPuestos = function () {
  var l = document.getElementById("puestos");
  l.hidden = !l.hidden;
};
document.querySelectorAll("[data-cifra]").forEach(function (n) {
  if (window.countUp && window.countUp.CountUp) new window.countUp.CountUp(n, Number(n.dataset.cifra), { duration: 1.6, separator: "." }).start();
});
