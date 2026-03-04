document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("cambiosForm");

  // =========================
  //  POWER AUTOMATE ENDPOINT
  // =========================
  const FLOW_URL = "https://defaultf5b0d68214974db09019660035554e.72.environment.api.powerplatform.com:443/powerautomate/automations/direct/workflows/5c198562aeeb49a0bc3d8f3c1a78f866/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=cob_FbSuL5IBxw7ulxlJAJ4quu3HN3FJ1M6iRUE8y6M";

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

  // Info general
  const secInfoDetails = document.getElementById("secInfoDetails");
  const nombresInput = document.getElementById("nombresCompletos");
  const numeroCambioInput = document.getElementById("numeroCambio");
  const numeroCambioWrap = document.getElementById("numeroCambioWrap");
  const q0 = document.getElementById("infoConfirm"); 
  const doneInfo = document.getElementById("doneInfo");

  // Certificación: secciones / wraps
  const secPreDetails = document.getElementById("secPreDetails");
  const secRevWrap = document.getElementById("secRevWrap");
  const secRevDetails = document.getElementById("secRevDetails");
  const secCertWrap = document.getElementById("secCertWrap");
  const secCertDetails = document.getElementById("secCertDetails");
  const secPersWrap = document.getElementById("secPersWrap");
  const secPersDetails = document.getElementById("secPersDetails");

  // Implementación: secciones / wraps
  const secImplDetails = document.getElementById("secImplDetails");
  const secPostWrap = document.getElementById("secPostWrap");
  const secPostDetails = document.getElementById("secPostDetails");

  // Mensajes
  const donePre = document.getElementById("donePre");
  const doneRev = document.getElementById("doneRev");
  const doneCert = document.getElementById("doneCert");
  const donePers = document.getElementById("donePers");
  const doneImpl = document.getElementById("doneImpl");
  const donePost = document.getElementById("donePost");

  // Botones
  const btnReset = document.getElementById("btnReset");
  const btnSubmit = form?.querySelector('button[type="submit"]');
  const btnPdf = document.getElementById("btnPdf");
  if (btnPdf) btnPdf.disabled = true;

  // ===== Pre requisitos blocks (q-block) + inputs internos
  const preBlocks = [
    document.getElementById("pre1"),
    document.getElementById("pre2"),
    document.getElementById("pre3"),
    document.getElementById("pre4"),
  ].filter(Boolean);

  const pre_aut_coord = document.getElementById("pre_aut_coord");
  const pre_aut_banco = document.getElementById("pre_aut_banco");
  const pre_matriz_infra = document.getElementById("pre_matriz_infra");

  // CMDB
  const cmdbReasonWrap = document.getElementById("cmdbReasonWrap");
  const cmdbReason = document.getElementById("cmdbReason");
  const btnCmdbNext = document.getElementById("btnCmdbNext"); // <-- debe existir en el HTML

  // ===== Revisión / Cert / Personal / Impl / Post (convertimos cada q-block en lista secuencial)
  const revBlocks = Array.from(secRevDetails?.querySelectorAll(".q-block") || []);
  const certBlocks = Array.from(secCertDetails?.querySelectorAll(".q-block") || []);
  const persBlocks = Array.from(secPersDetails?.querySelectorAll(".q-block") || []);
  const implBlocks = Array.from(secImplDetails?.querySelectorAll(".q-block") || []);
  const postBlocks = Array.from(secPostDetails?.querySelectorAll(".q-block") || []);

  let selectedMode = null; // "CERTIFICACION" | "IMPLEMENTACION"

  // =========================
  // Helpers
  // =========================
  const show = (el) => el && el.classList.remove("hidden");
  const hide = (el) => el && el.classList.add("hidden");

  function getCheckbox(block) {
    return block?.querySelector('input[type="checkbox"]') || null;
  }

  function hideBlockAndClear(block) {
    if (!block) return;
    hide(block);

    // limpia checkbox si existe
    const cb = getCheckbox(block);
    if (cb) cb.checked = false;

    // si es pre4 (CMDB) limpiar radios + reason + boton
    if (block.id === "pre4") {
      form
        .querySelectorAll('input[name="cmdb_aplica"]')
        .forEach((r) => (r.checked = false));
      if (cmdbReason) cmdbReason.value = "";
      hide(cmdbReasonWrap);
      if (btnCmdbNext) btnCmdbNext.disabled = true;
    }
  }

  function resetBlocks(list) {
    list.forEach((b) => hideBlockAndClear(b));
  }

  function showFirst(list) {
    if (list[0]) show(list[0]);
  }

  function showNext(list, currentBlock) {
    const idx = list.indexOf(currentBlock);
    if (idx < 0) return;
    const next = list[idx + 1];
    if (next) show(next);
  }

  function clearFrom(list, startIndex) {
    for (let i = startIndex; i < list.length; i++) hideBlockAndClear(list[i]);
  }

  function getCmdbValue() {
    const r = form.querySelector('input[name="cmdb_aplica"]:checked');
    return r ? r.value : "";
  }

  function cmdbOk() {
    const v = getCmdbValue();
    if (v === "SI") return true;
    if (v === "NA") return !!cmdbReason?.value.trim();
    return false;
  }

  // =========================================
  // Validaciones base
  // =========================================
  function requiereNumeroCambio() {
    return true;
  }

  function setNumeroCambioVisibility() {
    if (!numeroCambioWrap) return;
    show(numeroCambioWrap);
    if (numeroCambioInput) numeroCambioInput.required = true;
  }

  function isDatosGeneralesValidos() {
    const okNombre = !!nombresInput?.value.trim();
    const okQ0 = !!q0?.checked;
    const okChg = !requiereNumeroCambio() || !!numeroCambioInput?.value.trim();
    return okNombre && okQ0 && okChg;
  }

  function allCheckedByBlocks(blocks, opts = {}) {
    // opts: { cmdbInPre: true }
    for (const b of blocks) {
      if (!b) continue;

      if (opts.cmdbInPre && b.id === "pre4") {
        if (!cmdbOk()) return false;
        continue;
      }

      const cb = getCheckbox(b);
      if (!cb || !cb.checked) return false;
    }
    return true;
  }

  function isFlujoCompleto() {
    if (!selectedMode) return false;

    if (selectedMode === "CERTIFICACION") {
      return (
        allCheckedByBlocks(preBlocks, { cmdbInPre: true }) &&
        allCheckedByBlocks(revBlocks) &&
        allCheckedByBlocks(certBlocks) &&
        allCheckedByBlocks(persBlocks)
      );
    }

    return allCheckedByBlocks(implBlocks) && allCheckedByBlocks(postBlocks);
  }

  function refreshSubmitState() {
    const ok = isDatosGeneralesValidos() && isFlujoCompleto();
    if (btnSubmit) btnSubmit.disabled = !ok;
    if (btnPdf) btnPdf.disabled = !ok;
  }

  // =========================================
  // RESET TOTAL -> vuelve al Gate
  // =========================================
  function resetAllToGate() {
    hide(formWrap);
    show(modeGate);
    hide(btnCambiarTipo);

    modeOptions
      ?.querySelectorAll(".mode-card")
      .forEach((b) => b.setAttribute("aria-pressed", "false"));
    selectedMode = null;
    if (selectedModeInput) selectedModeInput.value = "";

    hide(certFlow);
    hide(implFlow);

    form?.reset();

    // Ocultar todo lo secuencial
    resetBlocks(preBlocks);
    resetBlocks(revBlocks);
    resetBlocks(certBlocks);
    resetBlocks(persBlocks);
    resetBlocks(implBlocks);
    resetBlocks(postBlocks);

    hide(secRevWrap);
    hide(secCertWrap);
    hide(secPersWrap);
    hide(secPostWrap);

    // cerrar details
    if (secInfoDetails) secInfoDetails.open = true;
    if (secPreDetails) secPreDetails.open = false;
    if (secRevDetails) secRevDetails.open = false;
    if (secCertDetails) secCertDetails.open = false;
    if (secPersDetails) secPersDetails.open = false;
    if (secImplDetails) secImplDetails.open = false;
    if (secPostDetails) secPostDetails.open = false;

    // mensajes
    hide(doneInfo);
    hide(donePre);
    hide(doneRev);
    hide(doneCert);
    hide(donePers);
    hide(doneImpl);
    hide(donePost);

    hide(cmdbReasonWrap);
    if (btnCmdbNext) btnCmdbNext.disabled = true;

    setNumeroCambioVisibility();
    if (btnIniciar) btnIniciar.disabled = true;
    refreshSubmitState();
  }

  // INIT
  resetAllToGate();

  // =========================================
  // Selección modo por cards
  // =========================================
  modeOptions?.addEventListener("click", (e) => {
    const btn = e.target.closest(".mode-card");
    if (!btn) return;

    modeOptions
      .querySelectorAll(".mode-card")
      .forEach((b) => b.setAttribute("aria-pressed", "false"));
    btn.setAttribute("aria-pressed", "true");

    selectedMode = btn.dataset.mode; // CERTIFICACION | IMPLEMENTACION
    if (selectedModeInput) selectedModeInput.value = selectedMode;

    setNumeroCambioVisibility();
    if (btnIniciar) btnIniciar.disabled = false;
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

    hide(modeGate);
    show(formWrap);
    show(btnCambiarTipo);

    // reset secuencias
    resetBlocks(preBlocks);
    resetBlocks(revBlocks);
    resetBlocks(certBlocks);
    resetBlocks(persBlocks);
    resetBlocks(implBlocks);
    resetBlocks(postBlocks);

    hide(secRevWrap);
    hide(secCertWrap);
    hide(secPersWrap);
    hide(secPostWrap);

    hide(donePre);
    hide(doneRev);
    hide(doneCert);
    hide(donePers);
    hide(doneImpl);
    hide(donePost);

    hide(cmdbReasonWrap);
    if (btnCmdbNext) btnCmdbNext.disabled = true;

    setNumeroCambioVisibility();

    if (selectedMode === "CERTIFICACION") {
      show(certFlow);
      hide(implFlow);
      if (secPreDetails) secPreDetails.open = false;
    } else {
      show(implFlow);
      hide(certFlow);
      if (secImplDetails) secImplDetails.open = false;
    }

    if (secInfoDetails) secInfoDetails.open = true;
    secInfoDetails?.scrollIntoView({ behavior: "smooth", block: "start" });
    refreshSubmitState();
  });

  // CAMBIAR TIPO
  btnCambiarTipo?.addEventListener("click", resetAllToGate);

  // =========================================
  // q0 Confirmación info general
  // =========================================
  q0?.addEventListener("change", () => {
    const checked = !!q0.checked;

    if (!checked) {
      hide(doneInfo);

      // cae todo
      resetBlocks(preBlocks);
      resetBlocks(revBlocks);
      resetBlocks(certBlocks);
      resetBlocks(persBlocks);
      resetBlocks(implBlocks);
      resetBlocks(postBlocks);

      hide(secRevWrap);
      hide(secCertWrap);
      hide(secPersWrap);
      hide(secPostWrap);

      hide(donePre);
      hide(doneRev);
      hide(doneCert);
      hide(donePers);
      hide(doneImpl);
      hide(donePost);

      if (secPreDetails) secPreDetails.open = false;
      if (secRevDetails) secRevDetails.open = false;
      if (secCertDetails) secCertDetails.open = false;
      if (secPersDetails) secPersDetails.open = false;
      if (secImplDetails) secImplDetails.open = false;
      if (secPostDetails) secPostDetails.open = false;

      hide(cmdbReasonWrap);
      if (btnCmdbNext) btnCmdbNext.disabled = true;

      refreshSubmitState();
      return;
    }

    // Validar antes de permitir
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

    show(doneInfo);

    // habilitar primer item del flujo
    if (selectedMode === "CERTIFICACION") {
      if (secPreDetails) secPreDetails.open = true;
      showFirst(preBlocks);
      secPreDetails?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (selectedMode === "IMPLEMENTACION") {
      if (secImplDetails) secImplDetails.open = true;
      showFirst(implBlocks);
      secImplDetails?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    refreshSubmitState();
  });

  // refrescar submit con inputs
  ["nombresCompletos", "numeroCambio"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", () => {
      refreshSubmitState();
    });
  });

  // =========================================
  // CMDB (SI/NA + razón) + avance manual con botón
  // =========================================
  form?.addEventListener("change", (e) => {
    const t = e.target;

    if (t && t.name === "cmdb_aplica") {
      const val = getCmdbValue();
      const pre4 = document.getElementById("pre4");

      if (val === "NA") {
        show(cmdbReasonWrap);
        if (btnCmdbNext) btnCmdbNext.disabled = !(cmdbReason?.value.trim());
      } else if (val === "SI") {
        hide(cmdbReasonWrap);
        if (cmdbReason) cmdbReason.value = "";
        if (btnCmdbNext) btnCmdbNext.disabled = true;

        // SI avanza normal al siguiente bloque (si existe)
        if (pre4 && !pre4.classList.contains("hidden")) {
          showNext(preBlocks, pre4);
        }
      } else {
        hide(cmdbReasonWrap);
        if (btnCmdbNext) btnCmdbNext.disabled = true;
      }

      // si pre4 está visible, cortamos flujo si aún NO cumple
      if (pre4 && !pre4.classList.contains("hidden")) {
        const idx = preBlocks.indexOf(pre4);

        if (!cmdbOk()) {
          clearFrom(preBlocks, idx + 1);
          hide(donePre);
          hide(secRevWrap);
          hide(secCertWrap);
          hide(secPersWrap);
          hide(doneRev);
          hide(doneCert);
          hide(donePers);
        }
      }

      refreshSubmitState();
    }
  });

  // Escribir en razón => solo habilita/deshabilita el botón, NO avanza
  cmdbReason?.addEventListener("input", () => {
    if (getCmdbValue() === "NA" && btnCmdbNext) {
      btnCmdbNext.disabled = !(cmdbReason?.value.trim());
    }
    refreshSubmitState();
  });

  // Click en CONTINUAR => avanza y sigue el flujo normal
  btnCmdbNext?.addEventListener("click", () => {
    if (getCmdbValue() !== "NA") return;

    if (!cmdbReason?.value.trim()) {
      alert("Especifique el motivo para N/A antes de continuar.");
      cmdbReason?.focus();
      return;
    }

    const pre4 = document.getElementById("pre4");
    if (!pre4) return;

    // mostrar siguiente bloque (si existe)
    showNext(preBlocks, pre4);

    // gatillar lógica normal para abrir la siguiente sección si ya corresponde
    refreshPreCompletionGate();

    const idx = preBlocks.indexOf(pre4);
    const next = preBlocks[idx + 1];
    (next || secRevDetails)?.scrollIntoView({ behavior: "smooth", block: "start" });

    refreshSubmitState();
  });

  // =========================================
  // Lógica secuencial: Pre requisitos (checkbox)
  // =========================================
  [pre_aut_coord, pre_aut_banco, pre_matriz_infra].forEach((el) => {
    el?.addEventListener("change", () => {
      // solo si estamos en cert y q0 ya está checked
      if (selectedMode !== "CERTIFICACION" || !q0.checked) return;

      const block = el.closest(".q-block");
      if (!block) return;

      // si desmarcan cualquier pre => reset de lo posterior
      if (!el.checked) {
        const idx = preBlocks.indexOf(block);
        clearFrom(preBlocks, idx + 1);

        hide(donePre);
        hide(secRevWrap);
        hide(secCertWrap);
        hide(secPersWrap);
        hide(doneRev);
        hide(doneCert);
        hide(donePers);

        if (secPreDetails) secPreDetails.open = true;
        if (secRevDetails) secRevDetails.open = false;
        if (secCertDetails) secCertDetails.open = false;
        if (secPersDetails) secPersDetails.open = false;

        refreshSubmitState();
        return;
      }

      // si marca, muestra siguiente bloque
      showNext(preBlocks, block);

      refreshSubmitState();
    });
  });

  // =========================================
  // Secuencial genérico para listas por .q-block
  // =========================================
  function wireSequentialList(blocks, onComplete, onUncomplete) {
    blocks.forEach((block) => {
      const cb = getCheckbox(block);
      if (!cb) return;

      cb.addEventListener("change", () => {
        if (!q0.checked) {
          cb.checked = false;
          return;
        }

        const idx = blocks.indexOf(block);

        if (!cb.checked) {
          clearFrom(blocks, idx + 1);

          onUncomplete?.(block, cb);
          refreshSubmitState();
          return;
        }

        showNext(blocks, block);

        if (allCheckedByBlocks(blocks)) onComplete?.(block, cb);

        refreshSubmitState();
      });
    });
  }

  // =========================================
  // REGLAS DE TRANSICIÓN ENTRE SECCIONES
  // =========================================
  function tryOpenRevisionIfPreComplete() {
    if (!allCheckedByBlocks(preBlocks, { cmdbInPre: true })) return false;

    show(donePre);
    if (secPreDetails) secPreDetails.open = false;

    show(secRevWrap);
    if (secRevDetails) secRevDetails.open = true;

    resetBlocks(revBlocks);
    showFirst(revBlocks);

    secRevDetails?.scrollIntoView({ behavior: "smooth", block: "start" });
    return true;
  }

  function refreshPreCompletionGate() {
    if (selectedMode !== "CERTIFICACION" || !q0.checked) return;

    const p1 = pre_aut_coord?.checked;
    const p2 = pre_aut_banco?.checked;
    const p3 = pre_matriz_infra?.checked;

    if (p1 && p2 && p3 && cmdbOk()) {
      tryOpenRevisionIfPreComplete();
    } else {
      hide(donePre);
      hide(secRevWrap);
      hide(secCertWrap);
      hide(secPersWrap);
      hide(doneRev);
      hide(doneCert);
      hide(donePers);

      resetBlocks(revBlocks);
      resetBlocks(certBlocks);
      resetBlocks(persBlocks);

      if (secRevDetails) secRevDetails.open = false;
      if (secCertDetails) secCertDetails.open = false;
      if (secPersDetails) secPersDetails.open = false;
      if (secPreDetails) secPreDetails.open = true;
    }
  }

  // Llamar cuando cambia pre1..pre3 o radio cmdb
  form.addEventListener("change", (e) => {
    const t = e.target;
    if (
      t?.id === "pre_aut_coord" ||
      t?.id === "pre_aut_banco" ||
      t?.id === "pre_matriz_infra" ||
      t?.name === "cmdb_aplica"
    ) {
      refreshPreCompletionGate();
    }
  });

  // Revisión secuencial -> al completar abre Certificación tareas
  wireSequentialList(
    revBlocks,
    () => {
      show(doneRev);
      if (secRevDetails) secRevDetails.open = false;

      show(secCertWrap);
      if (secCertDetails) secCertDetails.open = true;

      resetBlocks(certBlocks);
      showFirst(certBlocks);

      secCertDetails?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    () => {
      hide(doneRev);
      hide(secCertWrap);
      hide(secPersWrap);
      hide(doneCert);
      hide(donePers);

      resetBlocks(certBlocks);
      resetBlocks(persBlocks);

      if (secCertDetails) secCertDetails.open = false;
      if (secPersDetails) secPersDetails.open = false;
      if (secRevDetails) secRevDetails.open = true;
    }
  );

  // Certificación tareas -> al completar abre Personal
  wireSequentialList(
    certBlocks,
    () => {
      show(doneCert);
      if (secCertDetails) secCertDetails.open = false;

      show(secPersWrap);
      if (secPersDetails) secPersDetails.open = true;

      resetBlocks(persBlocks);
      showFirst(persBlocks);

      secPersDetails?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    () => {
      hide(doneCert);
      hide(secPersWrap);
      hide(donePers);

      resetBlocks(persBlocks);

      if (secPersDetails) secPersDetails.open = false;
      if (secCertDetails) secCertDetails.open = true;
    }
  );

  // Personal -> al completar muestra final
  wireSequentialList(
    persBlocks,
    () => show(donePers),
    () => hide(donePers)
  );

  // Implementación -> al completar abre Post
  wireSequentialList(
    implBlocks,
    () => {
      show(doneImpl);
      if (secImplDetails) secImplDetails.open = false;

      show(secPostWrap);
      if (secPostDetails) secPostDetails.open = true;

      resetBlocks(postBlocks);
      showFirst(postBlocks);

      secPostDetails?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    () => {
      hide(doneImpl);
      hide(secPostWrap);
      hide(donePost);

      resetBlocks(postBlocks);

      if (secPostDetails) secPostDetails.open = false;
      if (secImplDetails) secImplDetails.open = true;
    }
  );

  // Post -> al completar muestra final
  wireSequentialList(
    postBlocks,
    () => show(donePost),
    () => hide(donePost)
  );

  // =========================================
  // Reset vuelve al gate
  // =========================================
  btnReset?.addEventListener("click", () => {
    setTimeout(() => resetAllToGate(), 0);
  });

  // =========================================
  // ENVIAR (opcional, si usas flow)
  // =========================================
  async function sendToPowerAutomate(payload) {
    const res = await fetch(FLOW_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status} ${txt}`);
    }
    return await res.text().catch(() => "");
  }

  function buildPayload() {
    return {
      selectedMode: selectedMode || "",
      nombresCompletos: (nombresInput?.value || "").trim(),
      numeroCambio: (numeroCambioInput?.value || "").trim(),
      infoConfirm: !!q0?.checked,

      pre_aut_coord: !!pre_aut_coord?.checked,
      pre_aut_banco: !!pre_aut_banco?.checked,
      pre_matriz_infra: !!pre_matriz_infra?.checked,

      cmdb_aplica: getCmdbValue(), // SI | NA
      cmdb_reason: (cmdbReason?.value || "").trim(),

      // arrays de checks
      rev: revBlocks.map((b) => !!getCheckbox(b)?.checked),
      cert: certBlocks.map((b) => !!getCheckbox(b)?.checked),
      pers: persBlocks.map((b) => !!getCheckbox(b)?.checked),
      impl: implBlocks.map((b) => !!getCheckbox(b)?.checked),
      post: postBlocks.map((b) => !!getCheckbox(b)?.checked),

      formVersion: "TCS-HTML-CLASSES",
      source: window.location.href,
    };
  }

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (btnSubmit?.disabled) {
      alert("Complete el formulario para habilitar ENVIAR.");
      return;
    }

    if (!FLOW_URL || FLOW_URL.startsWith("PEGA_AQUI")) {
      alert("OK: Formulario completo. (Aún no has pegado tu FLOW_URL)");
      return;
    }

    const payload = buildPayload();

    const prevText = btnSubmit?.innerText;
    if (btnSubmit) btnSubmit.disabled = true;
    if (btnSubmit) btnSubmit.innerText = "ENVIANDO...";

    try {
      await sendToPowerAutomate(payload);
      alert("Datos enviados correctamente");
    } catch (err) {
      console.error(err);
      alert("No se pudo guardar. Revisa el Flow y permisos.");
    } finally {
      if (btnSubmit) btnSubmit.innerText = prevText || "ENVIAR";
      refreshSubmitState();
    }
  });

  // =========================================
  // ✅ PDF (SOLO VISTOS, SIN TEXTO "CHECKED")
  // =========================================
  function safeText(v) {
    return (v || "").toString().replace(/\s+/g, " ").trim();
  }

  function getLabelTextFromBlock(block) {
    if (!block) return "";
    const label = block.querySelector("label");
    if (!label) return "";

    const clone = label.cloneNode(true);
    const input = clone.querySelector("input");
    if (input) input.remove();

    return safeText(clone.textContent);
  }

  function isCheckedBlock(block) {
    const cb = block?.querySelector('input[type="checkbox"]');
    return !!cb?.checked;
  }

  // IMPORTANTE: usamos "X" como marcador interno (NO se imprime)
  function rowForBlock(block, forcedChecked = null, forcedText = null) {
    const txt = forcedText ?? getLabelTextFromBlock(block);
    const checked = forcedChecked !== null ? forcedChecked : isCheckedBlock(block);
    const mark = checked ? "X" : "";
    return [txt, mark];
  }

  function hasRows(rows) {
    return Array.isArray(rows) && rows.length > 0;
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

  function buildPdfData() {
    const nombre = safeText(nombresInput?.value);
    const numeroCambio = safeText(numeroCambioInput?.value);

    // INFO GENERAL (confirmación) -> "X" (no "CHECKED")
    const infoGeneral = [[
      "Confirmo que el nombre y número de control de cambio son correctos",
      q0?.checked ? "X" : ""
    ]];

    // PRE REQUISITOS
    const preRows = [];

    // pre1..pre3
    preBlocks.forEach((b) => {
      if (!b) return;
      if (b.id === "pre4") return;
      preRows.push(rowForBlock(b));
    });

    // pre4 CMDB (radio + reason)
    const cmdbVal = getCmdbValue(); // "SI" | "NA" | ""
    const cmdbLabel = "Aplica Matriz de CMDB?";
    if (cmdbVal === "SI") {
      preRows.push([`${cmdbLabel} SI`, "X"]);
    } else if (cmdbVal === "NA") {
      const reason = safeText(cmdbReason?.value);
      preRows.push([`${cmdbLabel} N/A`, reason ? "X" : ""]);
      if (reason) {
        preRows.push([`Motivo N/A: ${reason}`, ""]);
      }
    } else {
      preRows.push([`${cmdbLabel} (No seleccionado)`, ""]);
    }

    const revRows = revBlocks.map((b) => rowForBlock(b)).filter((r) => r[0]);
    const certRows = certBlocks.map((b) => rowForBlock(b)).filter((r) => r[0]);
    const persRows = persBlocks.map((b) => rowForBlock(b)).filter((r) => r[0]);

    const implRows = implBlocks.map((b) => rowForBlock(b)).filter((r) => r[0]);
    const postRows = postBlocks.map((b) => rowForBlock(b)).filter((r) => r[0]);

    return {
      nombre,
      numeroCambio,
      selectedMode,
      infoGeneral,
      preRows,
      revRows,
      certRows,
      persRows,
      implRows,
      postRows
    };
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

    const data = buildPdfData();

    if (!data.nombre) {
      alert("Complete 'Nombres completos' antes de generar el PDF.");
      return;
    }
    if (requiereNumeroCambio() && !data.numeroCambio) {
      alert("Complete 'N° de Control de Cambios' antes de generar el PDF.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "pt", format: "a4" });

    const pageW = doc.internal.pageSize.getWidth();
    const margin = 28;

    // Header
    doc.setFillColor(11, 95, 255);
    doc.rect(margin, 22, pageW - margin * 2, 34, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(255);
    doc.text("CHECKLIST GESTIÓN DE CAMBIOS TCS", pageW / 2, 44, { align: "center" });

    // Datos
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(0);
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
        styles: {
          font: "helvetica",
          fontSize: 9,
          cellPadding: 6,
          valign: "top",
          textColor: 0,
          overflow: "linebreak"
        },
        headStyles: {
          fillColor: [231, 241, 255],
          textColor: 0,
          fontStyle: "bold"
        },
        columnStyles: {
          0: { cellWidth: pageW - margin * 2 - 70, overflow: "linebreak" },
          1: { cellWidth: 70, halign: "center", valign: "middle" }
        },

        // 🔥 CLAVE: ocultar el "X" para que no se imprima texto
        didParseCell: function (d) {
          if (d.section === "body" && d.column.index === 1) {
            if ((d.cell.raw || "").toString() === "X") {
              d.cell.text = [""];
            }
          }
        },

        // dibujar el visto solo si raw === "X"
        didDrawCell: function (d) {
          if (d.section === "body" && d.column.index === 1) {
            const raw = (d.cell.raw || "").toString();
            if (raw === "X") drawCheck(doc, d.cell);
          }
        }
      });

      cursorY = doc.lastAutoTable.finalY + 10;
    }

    drawSection("1. INFORMACIÓN GENERAL", data.infoGeneral);

    if (data.selectedMode === "CERTIFICACION") {
      if (hasRows(data.preRows)) drawSection("2. PRE REQUISITOS GESTIÓN DE CAMBIOS TCS", data.preRows);
      if (hasRows(data.revRows)) drawSection("3. REVISIÓN GENERAL DEL CAMBIO", data.revRows);
      if (hasRows(data.certRows)) drawSection("4. CERTIFICACIÓN DE TAREAS", data.certRows);
      if (hasRows(data.persRows)) drawSection("5. PERSONAL ASIGNADO", data.persRows);
    } else if (data.selectedMode === "IMPLEMENTACION") {
      if (hasRows(data.implRows)) drawSection("2. IMPLEMENTACIÓN", data.implRows);
      if (hasRows(data.postRows)) drawSection("3. POST IMPLEMENTACIÓN", data.postRows);
    }

    const chgName = data.numeroCambio ? data.numeroCambio : "SIN_CHG";
    const fileName = `Checklist_${chgName}_${data.nombre.replace(/\s+/g, "_")}.pdf`;
    doc.save(fileName);
  }

  btnPdf?.addEventListener("click", generatePdf);

  // Estado inicial
  refreshSubmitState();
});