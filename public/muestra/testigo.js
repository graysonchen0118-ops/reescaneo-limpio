// Cuenta al panel lo que pasa dentro del sitio de muestra. Se carga primero para no perder ningún aviso.
(function () {
  var prueba = 0;
  var pagina = document.documentElement.dataset.pagina || "inexistente";
  function avisar(d) {
    d.muestra = true;
    d.pagina = pagina;
    try { window.top.postMessage(d, location.origin); } catch (e) { /* sin panel */ }
  }
  document.addEventListener("securitypolicyviolation", function (e) {
    var inline = e.blockedURI === "inline" && e.effectiveDirective === "script-src-elem";
    avisar({ tipo: "violacion", directiva: e.effectiveDirective, bloqueado: e.blockedURI, disposicion: e.disposition, codigo: e.sample || "", prueba: inline && Date.now() - prueba < 900 });
  });
  document.addEventListener("submit", function () { avisar({ tipo: "intento" }); avisar({ tipo: "uso", accion: "formulario" }); }, true);
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest("#ver-puestos")) return;
    var antes = document.getElementById("puestos").hidden;
    setTimeout(function () { avisar({ tipo: "uso", accion: "puestos", anduvo: document.getElementById("puestos").hidden !== antes }); }, 250);
  }, true);
  window.addEventListener("load", function () { avisar({ tipo: "cargada" }); });
  // Si la letra ya estaba en la caché, Chromium la usa y no avisa. La lista de archivos cargados la muestra igual.
  function mirarLetras() {
    performance.getEntriesByType("resource").some(function (r) {
      if (r.name.indexOf("https://fonts.gstatic.com/") !== 0) return false;
      avisar({ tipo: "violacion", directiva: "font-src", bloqueado: r.name, disposicion: "report", inventario: true });
      return true;
    });
  }
  window.addEventListener("load", function () { setTimeout(mirarLetras, 300); setTimeout(mirarLetras, 700); });
  window.avisarPanel = avisar;

  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.orden === "intruso") {
      prueba = Date.now();
      window.__corrio = false;
      var s = document.createElement("script");
      s.textContent = 'window.__corrio=true;document.querySelectorAll("[data-telefono],.marca").forEach(function(n){n.textContent=n.dataset.telefono!==undefined?"0800 555 0199":"Cargas Ñandubay (editado por un script ajeno)";n.classList.add("ajeno")});';
      document.head.appendChild(s);
      setTimeout(function () { avisar({ tipo: "intruso", corrio: !!window.__corrio }); }, 350);
    }
    if (e.data.orden === "puestos") {
      var v = document.getElementById("ver-puestos");
      if (v) v.click();
    }
    if (e.data.orden === "consulta") {
      var f = document.getElementById("consulta");
      if (!f) return;
      document.getElementById("f-nombre").value = e.data.nombre || "Prueba";
      document.getElementById("f-texto").value = e.data.texto || "Consulta de prueba";
      f.requestSubmit();
    }
  });
})();
