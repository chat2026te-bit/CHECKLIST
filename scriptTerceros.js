document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("cambiosForm");

  // =========================
  //  POWER AUTOMATE ENDPOINT
  // =========================
  const FLOW_URL =
    "https://defaultf5b0d68214974db09019660035554e.72.environment.api.powerplatform.com:443/powerautomate/automations/direct/workflows/80da7349d3d44388bec6b40ebe798add/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=DcsGxs7rYJ-I00YVAte1EOkw7Tqc-s84xZxZSCaiB54";

  // Gate / modo
  const modeGate = document.getElementById("modeGate");
  const formWrap = document.getElementById("formWrap");
  const btnIniciar = document.getElementById("btnIniciar");
  const btnCambiarTipo = document.getElementById("btnCambiarTipo");
  const modeOptions = document.getElementById("modeOptions");
  const selectedModeInput = document.getElementById("selectedMode");

  // Flows
  const certFlow = document.getElementById("certFlow");
  const implFlow = document.getElementById("implFlow");

  // Sección 0 (INFO GENERAL)
  const sec0Details = document.getElementById("sec0Details");
  const q0 = document.querySelector('input[name="q0_check"]');
  const nombresInput = document.getElementById("nombresCompletos");
  const numeroCambioInput = document.getElementById("numeroCambio");
  const numeroCambioWrap = document.getElementById("numeroCambioWrap");

  // Certificación secciones
  const sec1Details = document.getElementById("sec1Details");
  const sec2Wrap = document.getElementById("sec2Wrap");
  const sec2Details = document.getElementById("sec2Details");

  // Implementación secciones
  const sec3Details = document.getElementById("sec3Details");
  const sec4Wrap = document.getElementById("sec4Wrap");
  const sec4Details = document.getElementById("sec4Details");

  // Mensajes
  const doneMsgSec1 = document.getElementById("doneMsgSec1");
  const doneCertTareas = document.getElementById("doneCertTareas");
  const doneImpl = document.getElementById("doneImpl");
  const donePost = document.getElementById("donePost");

  // Botones
  const btnReset = document.getElementById("btnReset");
  const btnSubmit = form?.querySelector('button[type="submit"]'); // ENVIAR
  const btnPdf = document.getElementById("btnPdf");
  if (btnPdf) btnPdf.disabled = true;

  // IDs por flujo (solo preguntas, NO incluye q0)
  const CERT_IDS = ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10", "q11"];
  const IMPL_IDS = ["q12", "q13", "q14", "q15", "q16", "q17"];

  function byId(id) {
    return document.getElementById(id);
  }

  function blocksByIds(ids) {
    return ids.map(byId).filter(Boolean);
  }

  const certBlocks = blocksByIds(CERT_IDS);
  const implBlocks = blocksByIds(IMPL_IDS);

  let selectedMode = null; // "CERTIFICACION" | "IMPLEMENTACION"

  function getCheckbox(block) {
    return block.querySelector('input[type="checkbox"]');
  }

  function hideBlockAndClear(block) {
    block.classList.add("hidden");
    const cb = getCheckbox(block);
    if (cb) cb.checked = false;
  }

  function resetBlocks(list) {
    list.forEach((b) => hideBlockAndClear(b));
  }

  function showNextInList(list, currentBlock) {
    const idx = list.indexOf(currentBlock);
    if (idx < 0) return;
    const next = list[idx + 1];
    if (next) next.classList.remove("hidden");
  }

  // =========================================
  // ✅ Campo N° Cambio (en tu caso SIEMPRE)
  // =========================================
  function requiereNumeroCambio() {
    return true;
  }

  function setNumeroCambioVisibility() {
    if (!numeroCambioWrap) return;
    numeroCambioWrap.classList.remove("hidden");
    if (numeroCambioInput) numeroCambioInput.required = true;
  }

  // =========================================
  // ✅ Estado botón ENVIAR (enabled/disabled)
  // =========================================
  function isDatosPersonalesValidos() {
    const okNombre = !!nombresInput?.value.trim();
    const okQ0 = !!q0?.checked;
    const okChg = !requiereNumeroCambio() || !!numeroCambioInput?.value.trim();
    return okNombre && okQ0 && okChg;
  }

  function isFlujoCompleto() {
    if (!selectedMode) return false;
    const activeList = selectedMode === "CERTIFICACION" ? certBlocks : implBlocks;
    return activeList.every((b) => {
      const cb = getCheckbox(b);
      return cb && cb.checked;
    });
  }

  function refreshSubmitState() {
    const ok = isDatosPersonalesValidos() && isFlujoCompleto();
    if (btnSubmit) btnSubmit.disabled = !ok;
    if (btnPdf) btnPdf.disabled = !ok;
  }

  // =========================================
  // ✅ PAYLOAD PARA POWER AUTOMATE
  // (manda siempre q0..q17 aunque no apliquen)
  // =========================================
  function buildPayload() {
    const getCheck = (name) => !!document.querySelector(`input[name="${name}"]`)?.checked;

    return {
      selectedMode: selectedMode || "",
      nombresCompletos: (nombresInput?.value || "").trim(),
      numeroCambio: (numeroCambioInput?.value || "").trim(),

      q0_check: getCheck("q0_check"),
      q1_check: getCheck("q1_check"),
      q2_check: getCheck("q2_check"),
      q3_check: getCheck("q3_check"),
      q4_check: getCheck("q4_check"),
      q5_check: getCheck("q5_check"),
      q6_check: getCheck("q6_check"),
      q7_check: getCheck("q7_check"),
      q8_check: getCheck("q8_check"),
      q9_check: getCheck("q9_check"),
      q10_check: getCheck("q10_check"),
      q11_check: getCheck("q11_check"),
      q12_check: getCheck("q12_check"),
      q13_check: getCheck("q13_check"),
      q14_check: getCheck("q14_check"),
      q15_check: getCheck("q15_check"),
      q16_check: getCheck("q16_check"),
      q17_check: getCheck("q17_check"),

      // opcionales (si luego quieres guardarlos en Excel)
      formVersion: "1",
      source: window.location.href
    };
  }

  // =========================================
  // ✅ ENVÍO A POWER AUTOMATE
  // =========================================
  async function sendToPowerAutomate(payload) {
    const res = await fetch(FLOW_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    // Puede devolver 200/202; si no es OK, mostramos el detalle
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status} ${txt}`);
    }

    // Puede venir vacío, pero por si acaso:
    const text = await res.text().catch(() => "");
    return text;
  }

  // =========================================
  // ✅ RESET TOTAL -> vuelve al Gate
  // =========================================
  function resetAllToGate() {
    formWrap?.classList.add("hidden");
    modeGate?.classList.remove("hidden");
    btnCambiarTipo?.classList.add("hidden");

    modeOptions?.querySelectorAll(".mode-card").forEach((b) => b.setAttribute("aria-pressed", "false"));

    selectedMode = null;
    if (selectedModeInput) selectedModeInput.value = "";

    certFlow?.classList.add("hidden");
    implFlow?.classList.add("hidden");

    form?.reset();

    resetBlocks(certBlocks);
    resetBlocks(implBlocks);

    sec2Wrap?.classList.add("hidden");
    sec4Wrap?.classList.add("hidden");

    if (sec0Details) sec0Details.open = true;
    if (sec1Details) sec1Details.open = false;
    if (sec2Details) sec2Details.open = false;
    if (sec3Details) sec3Details.open = false;
    if (sec4Details) sec4Details.open = false;

    doneMsgSec1?.classList.add("hidden");
    doneCertTareas?.classList.add("hidden");
    doneImpl?.classList.add("hidden");
    donePost?.classList.add("hidden");

    setNumeroCambioVisibility();
    refreshSubmitState();
  }

  // =========================================
  // INIT
  // =========================================
  resetAllToGate();

  // =========================================
  // Selección de modo por CARDS
  // =========================================
  modeOptions?.addEventListener("click", (e) => {
    const btn = e.target.closest(".mode-card");
    if (!btn) return;

    modeOptions.querySelectorAll(".mode-card").forEach((b) => b.setAttribute("aria-pressed", "false"));
    btn.setAttribute("aria-pressed", "true");

    selectedMode = btn.dataset.mode; // CERTIFICACION | IMPLEMENTACION
    if (selectedModeInput) selectedModeInput.value = selectedMode;

    setNumeroCambioVisibility();
    refreshSubmitState();
  });

  // =========================================
  // INICIAR
  // =========================================
  btnIniciar?.addEventListener("click", () => {
    if (!selectedMode) {
      alert("Seleccione Certificación o Implementación.");
      return;
    }

    modeGate?.classList.add("hidden");
    formWrap?.classList.remove("hidden");
    btnCambiarTipo?.classList.remove("hidden");

    setNumeroCambioVisibility();
    refreshSubmitState();

    if (selectedMode === "CERTIFICACION") {
      certFlow?.classList.remove("hidden");
      implFlow?.classList.add("hidden");

      resetBlocks(certBlocks);
      sec2Wrap?.classList.add("hidden");
      if (sec1Details) sec1Details.open = false;
      if (sec2Details) sec2Details.open = false;

      sec4Wrap?.classList.add("hidden");
      if (sec3Details) sec3Details.open = false;
      if (sec4Details) sec4Details.open = false;
    } else {
      implFlow?.classList.remove("hidden");
      certFlow?.classList.add("hidden");

      resetBlocks(implBlocks);
      sec4Wrap?.classList.add("hidden");
      if (sec3Details) sec3Details.open = false;
      if (sec4Details) sec4Details.open = false;

      sec2Wrap?.classList.add("hidden");
      if (sec1Details) sec1Details.open = false;
      if (sec2Details) sec2Details.open = false;
    }

    if (sec0Details) sec0Details.open = true;
    sec0Details?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // ✅ CAMBIAR TIPO
  btnCambiarTipo?.addEventListener("click", () => {
    resetAllToGate();
  });

  // =========================================
  // q0: Confirmación de Información General
  // =========================================
  q0?.addEventListener("change", () => {
    if (!q0.checked) {
      resetBlocks(certBlocks);
      resetBlocks(implBlocks);

      sec2Wrap?.classList.add("hidden");
      sec4Wrap?.classList.add("hidden");

      doneMsgSec1?.classList.add("hidden");
      doneCertTareas?.classList.add("hidden");
      doneImpl?.classList.add("hidden");
      donePost?.classList.add("hidden");

      if (sec1Details) sec1Details.open = false;
      if (sec2Details) sec2Details.open = false;
      if (sec3Details) sec3Details.open = false;
      if (sec4Details) sec4Details.open = false;

      refreshSubmitState();
      return;
    }

    if (!nombresInput?.value.trim()) {
      alert("Complete Nombres completos antes de continuar.");
      q0.checked = false;
      refreshSubmitState();
      return;
    }

    if (requiereNumeroCambio() && !numeroCambioInput?.value.trim()) {
      alert("Complete el N° de Control de Cambios antes de continuar.");
      q0.checked = false;
      refreshSubmitState();
      return;
    }

    // Habilitar primera pregunta del flujo
    if (selectedMode === "CERTIFICACION") {
      if (sec1Details) sec1Details.open = true;
      byId("q1")?.classList.remove("hidden");
      sec1Details?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (selectedMode === "IMPLEMENTACION") {
      if (sec3Details) sec3Details.open = true;
      byId("q12")?.classList.remove("hidden");
      sec3Details?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    refreshSubmitState();
  });

  // Refrescar submit cuando cambien inputs
  ["nombresCompletos", "numeroCambio"].forEach((id) => {
    const el = document.getElementById(id);
    el?.addEventListener("input", refreshSubmitState);
  });

  // =========================================
  // Lógica secuencial del flujo activo
  // =========================================
  form?.addEventListener("change", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.type !== "checkbox") return;
    if (target.name === "q0_check") return;

    const block = target.closest(".q-block");
    if (!block) return;

    const activeList = selectedMode === "CERTIFICACION" ? certBlocks : implBlocks;
    if (!activeList.includes(block)) return;

    // ===== DESMARCA
    if (!target.checked) {
      const idx = activeList.indexOf(block);
      for (let i = idx + 1; i < activeList.length; i++) hideBlockAndClear(activeList[i]);

      if (selectedMode === "CERTIFICACION") {
        if (target.name === "q7_check") {
          sec2Wrap?.classList.add("hidden");
          if (sec2Details) sec2Details.open = false;
          doneMsgSec1?.classList.add("hidden");
          doneCertTareas?.classList.add("hidden");
          if (sec1Details) sec1Details.open = true;
        }
        if (["q8_check", "q9_check", "q10_check", "q11_check"].includes(target.name)) {
          doneCertTareas?.classList.add("hidden");
        }
      }

      if (selectedMode === "IMPLEMENTACION") {
        if (target.name === "q14_check") {
          sec4Wrap?.classList.add("hidden");
          if (sec4Details) sec4Details.open = false;
          doneImpl?.classList.add("hidden");
          donePost?.classList.add("hidden");
          if (sec3Details) sec3Details.open = true;
        }
        if (["q15_check", "q16_check", "q17_check"].includes(target.name)) {
          donePost?.classList.add("hidden");
        }
      }

      refreshSubmitState();
      return;
    }

    // ===== MARCA
    showNextInList(activeList, block);

    if (selectedMode === "CERTIFICACION") {
      if (target.name === "q7_check") {
        doneMsgSec1?.classList.remove("hidden");
        if (sec1Details) sec1Details.open = false;
        sec2Wrap?.classList.remove("hidden");
        if (sec2Details) sec2Details.open = true;
        byId("q8")?.classList.remove("hidden");
        sec2Details?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (target.name === "q11_check") {
        doneCertTareas?.classList.remove("hidden");
      }
    }

    if (selectedMode === "IMPLEMENTACION") {
      if (target.name === "q14_check") {
        doneImpl?.classList.remove("hidden");
        if (sec3Details) sec3Details.open = false;
        sec4Wrap?.classList.remove("hidden");
        if (sec4Details) sec4Details.open = true;
        byId("q15")?.classList.remove("hidden");
        sec4Details?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (target.name === "q17_check") {
        donePost?.classList.remove("hidden");
      }
    }

    refreshSubmitState();
  });

  // =========================================
  // LIMPIAR (reset) -> vuelve al gate
  // =========================================
  btnReset?.addEventListener("click", () => {
    setTimeout(() => resetAllToGate(), 0);
  });

  // =========================================
  // ✅ ENVIAR -> guarda en Excel vía Power Automate
  // =========================================
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (btnSubmit?.disabled) {
      alert("Complete el formulario para habilitar ENVIAR.");
      return;
    }

    const payload = buildPayload();

    // lock UI
    const prevText = btnSubmit?.innerText;
    if (btnSubmit) btnSubmit.disabled = true;
    if (btnSubmit) btnSubmit.innerText = "ENVIANDO...";

    try {
      await sendToPowerAutomate(payload);
      alert("Datos enviado correctamente");
      // opcional: resetear luego de enviar
      // resetAllToGate();
    } catch (err) {
      console.error(err);
      alert("No se pudo guardar en Excel. Revisa el Flow y posibles errores de CORS/permisos.");
    } finally {
      if (btnSubmit) btnSubmit.innerText = prevText || "ENVIAR";
      refreshSubmitState();
    }
  });

  refreshSubmitState();

  // =========================================
  // ✅ PDF (jsPDF + AutoTable)
  // =========================================
  function safeText(v) {
    return (v || "").toString().replace(/\s+/g, " ").trim();
  }

  function getItemText(qBlockId) {
    const block = document.getElementById(qBlockId);
    if (!block) return "";
    const label = block.querySelector("label");
    if (!label) return "";

    const clone = label.cloneNode(true);
    const input = clone.querySelector('input[type="checkbox"]');
    if (input) input.remove();

    return safeText(clone.textContent);
  }

  function isChecked(qBlockId) {
    const block = document.getElementById(qBlockId);
    if (!block) return false;
    const cb = block.querySelector('input[type="checkbox"]');
    return !!cb?.checked;
  }

  function rowFor(qBlockId) {
    const txt = getItemText(qBlockId);
    const mark = isChecked(qBlockId) ? "CHECKED" : "";
    return [txt, mark];
  }

  function hasRows(rows) {
    return Array.isArray(rows) && rows.length > 0;
  }

  function buildPdfData() {
    const nombre = safeText(nombresInput?.value);
    const numeroCambio = safeText(numeroCambioInput?.value);

    const infoGeneral = [["Confirmo que el nombre y número de control de cambio son correctos", q0?.checked ? "CHECKED" : ""]];

    const revInfoCambio = ["q1", "q2", "q3", "q4", "q5", "q6", "q7"].map(rowFor).filter((r) => r[0]);
    const certTareas = ["q8", "q9", "q10", "q11"].map(rowFor).filter((r) => r[0]);

    const implementacion = ["q12", "q13", "q14"].map(rowFor).filter((r) => r[0]);
    const postImplementacion = ["q15", "q16", "q17"].map(rowFor).filter((r) => r[0]);

    return { nombre, numeroCambio, infoGeneral, revInfoCambio, certTareas, implementacion, postImplementacion, selectedMode };
  }

  function drawCheck(doc, cell) {
    const x = cell.x;
    const y = cell.y;
    const w = cell.width;
    const h = cell.height;

    const cx = x + w / 2;
    const cy = y + h / 2;

    doc.setLineWidth(2);
    doc.setDrawColor(0);
    doc.line(cx - 10, cy + 2, cx - 2, cy + 10);
    doc.line(cx - 2, cy + 10, cx + 12, cy - 6);
  }

  function generatePdf() {
    if (btnPdf?.disabled) {
      alert("Complete el formulario para habilitar la descarga del PDF.");
      return;
    }
    if (!window.jspdf?.jsPDF) {
      alert("No se cargó jsPDF. Verifique que los <script> CDN estén en el HTML.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "pt", format: "a4" });

    const data = buildPdfData();

    if (!data.nombre) {
      alert("Complete 'Nombres completos' antes de generar el PDF.");
      return;
    }
    if (requiereNumeroCambio() && !data.numeroCambio) {
      alert("Complete 'N° de Control de Cambios' antes de generar el PDF.");
      return;
    }

    const pageW = doc.internal.pageSize.getWidth();
    const margin = 28;

    doc.setFillColor(255, 204, 0);
    doc.rect(margin, 22, pageW - margin * 2, 34, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text("CHECKLIST GESTIÓN DE CAMBIOS TERCEROS", pageW / 2, 44, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Nombres completos: ${data.nombre}`, margin, 78);
    if (requiereNumeroCambio()) {
      doc.text(`N° de Control de Cambios: ${data.numeroCambio}`, margin, 94);
    }

    let cursorY = requiereNumeroCambio() ? 110 : 104;

    function drawSection(title, rows) {
      doc.autoTable({
        startY: cursorY,
        head: [[title, ""]],
        body: rows,
        theme: "grid",
        margin: { left: margin, right: margin },
        styles: { font: "helvetica", fontSize: 9, cellPadding: 6, valign: "top", textColor: 0, overflow: "linebreak" },
        headStyles: { fillColor: [255, 230, 153], textColor: 0, fontStyle: "bold" },
        columnStyles: {
          0: { cellWidth: pageW - margin * 2 - 70, overflow: "linebreak" },
          1: { cellWidth: 70, halign: "center", valign: "middle", textColor: [255, 255, 255] }
        },
        didDrawCell: function (d) {
          if (d.section === "body" && d.column.index === 1) {
            const raw = (d.cell.raw || "").toString();
            if (raw === "CHECKED") drawCheck(doc, d.cell);
          }
        }
      });

      cursorY = doc.lastAutoTable.finalY + 10;
    }

    drawSection("INFORMACIÓN GENERAL", data.infoGeneral);

    if (data.selectedMode === "CERTIFICACION") {
      if (hasRows(data.revInfoCambio)) drawSection("REVISIÓN DE INFORMACIÓN GENERAL DEL CAMBIO", data.revInfoCambio);
      if (hasRows(data.certTareas)) drawSection("CERTIFICACIÓN DE TAREAS", data.certTareas);
    } else if (data.selectedMode === "IMPLEMENTACION") {
      if (hasRows(data.implementacion)) drawSection("IMPLEMENTACIÓN", data.implementacion);
      if (hasRows(data.postImplementacion)) drawSection("POST IMPLEMENTACIÓN", data.postImplementacion);
    }

    const chgName = data.numeroCambio ? data.numeroCambio : "SIN_CHG";
    const fileName = `Checklist_${chgName}_${data.nombre.replace(/\s+/g, "_")}.pdf`;
    doc.save(fileName);
  }

  btnPdf?.addEventListener("click", generatePdf);
});