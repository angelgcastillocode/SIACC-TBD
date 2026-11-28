/**
 * Módulo 2 — Infraestructura Urbana
 * Gestión de tipos de vialidad y asentamientos con códigos postales.
 */
import { ROLES, api, ApiClientError, canDelete, getRole, showToast } from "./api.js";
import {
  ICONS,
  closeModal,
  debounce,
  escapeHtml,
  fmtDateTime,
  fmtNum,
  fmtText,
  openModal,
  renderEmpty,
  renderLoading,
  renderPagination,
  showInlineAlert,
} from "./ui.js";

export async function renderModulo2(container) {
  const state = {
    asentPage: 1,
    asentLimit: 25,
    entidades: [],
    vialidadesRows: [],
    asentamientosRows: [],
  };

  container.innerHTML = `
    <section class="kpi-grid" aria-label="Resumen de infraestructura urbana">
      <article class="kpi-card lg-interactive">
        <span class="kpi-label">Tipos de Vialidad</span>
        <span id="m2-kpi-via" class="kpi-value">—</span>
        <span class="kpi-sub">Clasificaciones viales registradas</span>
      </article>
      <article class="kpi-card lg-interactive">
        <span class="kpi-label">Asentamientos</span>
        <span id="m2-kpi-asent" class="kpi-value">—</span>
        <span class="kpi-sub">Colonias, fraccionamientos y zonas postales</span>
      </article>
    </section>

    <div>
      <div class="tabs-bar" role="tablist" aria-label="Catálogos de infraestructura urbana">
        <button class="tab-btn active" type="button" role="tab" aria-selected="true" data-m2-tab="vialidades">
          1. Tipos de Vialidad
        </button>
        <button class="tab-btn" type="button" role="tab" aria-selected="false" data-m2-tab="asentamientos">
          2. Asentamientos y Códigos Postales
        </button>
      </div>
    </div>

    <!-- PANEL 1: VIALIDADES -->
    <section id="m2-panel-vialidades" class="m2-tab-panel split-grid">
      <article class="card">
        <div class="card-header">
          <div class="card-title-wrap">
            <h2 class="card-title">Nuevo Tipo de Vialidad</h2>
            <p class="card-subtitle">Registra una nueva clasificación vial para usarla en domicilios comerciales.</p>
          </div>
        </div>
        <div class="card-body">
          <form id="m2-via-form" class="form-grid-compact" novalidate>
            <div class="field">
              <label for="m2-via-id">ID de Vialidad <span class="req">*</span></label>
              <input id="m2-via-id" class="input input-mono" type="number" min="1" placeholder="Ej. 25" required />
              <span class="field-hint">Clave numérica única dentro del catálogo de vialidades.</span>
            </div>
            <div class="field">
              <label for="m2-via-desc">Descripción de Vialidad <span class="req">*</span></label>
              <input id="m2-via-desc" class="input" type="text" maxlength="100" placeholder="Ej. Bulevar, Parque Industrial..." required />
            </div>
            <div id="m2-via-alert"></div>
            <div class="form-actions">
              <button type="reset" class="btn btn-secondary btn-sm lg-interactive">Limpiar</button>
              <button id="m2-via-submit" type="submit" class="btn btn-emerald lg-interactive">
                ${ICONS.plus}
                <span>Registrar Vialidad</span>
              </button>
            </div>
          </form>
        </div>
      </article>

      <article class="card">
        <div class="card-header">
          <div class="card-title-wrap">
            <h2 class="card-title">Catálogo de Tipos de Vialidad</h2>
            <p class="card-subtitle">Consulta, edita o da de baja clasificaciones viales.</p>
          </div>
          <div class="toolbar-actions">
            <input id="m2-via-q" class="input" type="search" style="width: 230px;" placeholder="Filtrar vialidades..." aria-label="Filtrar tipos de vialidad" />
          </div>
        </div>
        <div id="m2-via-table" class="table-responsive">${renderLoading()}</div>
      </article>
    </section>

    <!-- PANEL 2: ASENTAMIENTOS -->
    <section id="m2-panel-asentamientos" class="m2-tab-panel split-grid" hidden>
      <article class="card">
        <div class="card-header">
          <div class="card-title-wrap">
            <h2 class="card-title">Nuevo Asentamiento</h2>
            <p class="card-subtitle">Registra colonias, fraccionamientos o parques industriales por entidad.</p>
          </div>
        </div>
        <div class="card-body">
          <form id="m2-asent-form" class="form-grid-compact" novalidate>
            <div class="field">
              <label for="m2-asent-id">ID de Asentamiento <span class="req">*</span></label>
              <input id="m2-asent-id" class="input input-mono" type="number" min="1" placeholder="Ej. 900001" required />
            </div>
            <div class="field">
              <label for="m2-asent-nombre">Nombre del Asentamiento <span class="req">*</span></label>
              <input id="m2-asent-nombre" class="input" type="text" maxlength="150" placeholder="Ej. Residencial Las Ánimas" required />
            </div>
            <div class="field">
              <label for="m2-asent-cp">Código Postal</label>
              <input id="m2-asent-cp" class="input input-mono" type="text" maxlength="10" placeholder="Ej. 91190" />
            </div>
            <div class="field">
              <label for="m2-asent-ent">Entidad Federativa <span class="req">*</span></label>
              <select id="m2-asent-ent" class="select" required>
                <option value="">Cargando entidades...</option>
              </select>
            </div>
            <div id="m2-asent-alert"></div>
            <div class="form-actions">
              <button type="reset" class="btn btn-secondary btn-sm lg-interactive">Limpiar</button>
              <button id="m2-asent-submit" type="submit" class="btn btn-emerald lg-interactive">
                ${ICONS.plus}
                <span>Registrar Asentamiento</span>
              </button>
            </div>
          </form>
        </div>
      </article>

      <article class="card">
        <div class="card-header">
          <div class="card-title-wrap">
            <h2 class="card-title">Directorio de Asentamientos</h2>
            <p class="card-subtitle">Explora asentamientos por entidad federativa, nombre o código postal.</p>
          </div>
        </div>
        <div class="card-body">
          <div class="toolbar">
            <div class="field">
              <label for="m2-asent-filter-ent">Filtrar por Entidad</label>
              <select id="m2-asent-filter-ent" class="select">
                <option value="">Todas las entidades</option>
              </select>
            </div>
            <div class="field">
              <label for="m2-asent-q">Buscar asentamiento</label>
              <input id="m2-asent-q" class="input" type="search" placeholder="Ej. Centro, Ánimas, Reforma..." />
            </div>
            <div class="field field-sm">
              <label for="m2-asent-limit">Por página</label>
              <select id="m2-asent-limit" class="select">
                <option value="15">15</option>
                <option value="25" selected>25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </div>
          </div>
        </div>
        <div id="m2-asent-table" class="table-responsive">${renderLoading()}</div>
        <div id="m2-asent-pag"></div>
      </article>
    </section>
  `;

  const el = {
    kpiVia: container.querySelector("#m2-kpi-via"),
    kpiAsent: container.querySelector("#m2-kpi-asent"),
    viaForm: container.querySelector("#m2-via-form"),
    viaId: container.querySelector("#m2-via-id"),
    viaDesc: container.querySelector("#m2-via-desc"),
    viaAlert: container.querySelector("#m2-via-alert"),
    viaSubmit: container.querySelector("#m2-via-submit"),
    viaQ: container.querySelector("#m2-via-q"),
    viaTable: container.querySelector("#m2-via-table"),

    asentForm: container.querySelector("#m2-asent-form"),
    asentId: container.querySelector("#m2-asent-id"),
    asentNombre: container.querySelector("#m2-asent-nombre"),
    asentCp: container.querySelector("#m2-asent-cp"),
    asentEnt: container.querySelector("#m2-asent-ent"),
    asentAlert: container.querySelector("#m2-asent-alert"),
    asentSubmit: container.querySelector("#m2-asent-submit"),
    asentFilterEnt: container.querySelector("#m2-asent-filter-ent"),
    asentQ: container.querySelector("#m2-asent-q"),
    asentLimit: container.querySelector("#m2-asent-limit"),
    asentTable: container.querySelector("#m2-asent-table"),
    asentPag: container.querySelector("#m2-asent-pag"),
  };

  let asentamientosLoaded = false;

  function switchTab(tabName) {
    container.querySelectorAll("[data-m2-tab]").forEach((btn) => {
      const active = btn.dataset.m2Tab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    container.querySelectorAll(".m2-tab-panel").forEach((panel) => {
      panel.hidden = panel.id !== `m2-panel-${tabName}`;
    });
    if (tabName === "asentamientos" && !asentamientosLoaded) {
      asentamientosLoaded = true;
      loadAsentamientos(1);
    }
  }

  container.querySelectorAll("[data-m2-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.m2Tab));
  });

  async function loadEntidades() {
    const res = await api.get("/api/geografia/entidades");
    state.entidades = res.data || [];
    const options = state.entidades
      .map((e) => `<option value="${escapeHtml(e.Clave_Entidad)}">${escapeHtml(e.Clave_Entidad)} · ${escapeHtml(e.Nombre_Entidad)}</option>`)
      .join("");
    el.asentEnt.innerHTML = `<option value="">Selecciona una entidad...</option>${options}`;
    el.asentFilterEnt.innerHTML = `<option value="">Todas las entidades</option>${options}`;
    if (state.entidades.some((e) => Number(e.Clave_Entidad) === 30)) {
      el.asentFilterEnt.value = "30";
      el.asentEnt.value = "30";
    }
  }

  async function loadVialidades() {
    el.viaTable.innerHTML = renderLoading();
    try {
      const res = await api.get("/api/infraestructura/vialidades", { q: el.viaQ.value });
      const rows = res.data || [];
      state.vialidadesRows = rows;
      el.kpiVia.textContent = fmtNum(res.total ?? rows.length);
      if (!rows.length) {
        el.viaTable.innerHTML = renderEmpty("Sin tipos de vialidad coincidentes");
        return;
      }

      const permiteBaja = canDelete();
      const roleLabel = ROLES[getRole()]?.label || getRole();

      el.viaTable.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>ID Vialidad</th>
              <th>Descripción</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `
              <tr>
                <td class="cell-mono">${fmtNum(r.id_tipo_vialidad)}</td>
                <td><strong>${escapeHtml(r.descripcion_vialidad)}</strong></td>
                <td class="cell-actions">
                  <button type="button" class="btn btn-secondary btn-xs lg-interactive" data-edit-via="${escapeHtml(r.id_tipo_vialidad)}" title="Editar tipo de vialidad">
                    ${ICONS.edit}
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline-danger btn-xs lg-interactive"
                    data-del-via="${escapeHtml(r.id_tipo_vialidad)}"
                    ${permiteBaja ? "" : "disabled"}
                    title="${permiteBaja ? "Eliminar tipo de vialidad" : `Disponible solo para Administrador (perfil actual: ${escapeHtml(roleLabel)})`}"
                  >
                    ${ICONS.trash}
                    <span>Eliminar</span>
                  </button>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      `;

      el.viaTable.querySelectorAll("[data-edit-via]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.vialidadesRows.find((r) => String(r.id_tipo_vialidad) === btn.dataset.editVia);
          if (item) openEditVialidadModal(item);
        });
      });

      el.viaTable.querySelectorAll("[data-del-via]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.vialidadesRows.find((r) => String(r.id_tipo_vialidad) === btn.dataset.delVia);
          if (item) openDeleteVialidadModal(item);
        });
      });
    } catch (err) {
      el.viaTable.innerHTML = renderEmpty("No se pudieron consultar las vialidades", err.message);
    }
  }

  async function loadAsentamientos(page = 1) {
    state.asentPage = page;
    state.asentLimit = Number(el.asentLimit.value) || 25;
    el.asentTable.innerHTML = renderLoading("Cargando asentamientos...");
    try {
      const res = await api.get("/api/infraestructura/asentamientos", {
        entidad: el.asentFilterEnt.value,
        q: el.asentQ.value,
        page: state.asentPage,
        limit: state.asentLimit,
      });
      const rows = res.data || [];
      state.asentamientosRows = rows;
      el.kpiAsent.textContent = fmtNum(res.total ?? rows.length);

      if (!rows.length && state.asentPage > 1) {
        await loadAsentamientos(state.asentPage - 1);
        return;
      }

      if (!rows.length) {
        el.asentTable.innerHTML = renderEmpty("Sin asentamientos encontrados");
        el.asentPag.innerHTML = "";
        return;
      }

      const permiteBaja = canDelete();
      const roleLabel = ROLES[getRole()]?.label || getRole();

      el.asentTable.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre del Asentamiento</th>
              <th>Código Postal</th>
              <th>Entidad</th>
              <th>Fecha Registro</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `
              <tr>
                <td class="cell-mono">${fmtNum(r.id_asentamiento)}</td>
                <td><strong>${escapeHtml(r.nombre_asentamiento)}</strong></td>
                <td class="cell-mono">${fmtText(r.codigo_postal)}</td>
                <td><span class="badge badge-slate">${fmtNum(r.Clave_Entidad)}</span> ${escapeHtml(r.Nombre_Entidad)}</td>
                <td class="cell-mono">${fmtDateTime(r.fecha_registro)}</td>
                <td class="cell-actions">
                  <button type="button" class="btn btn-secondary btn-xs lg-interactive" data-edit-asent="${escapeHtml(r.id_asentamiento)}" title="Editar asentamiento">
                    ${ICONS.edit}
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline-danger btn-xs lg-interactive"
                    data-del-asent="${escapeHtml(r.id_asentamiento)}"
                    ${permiteBaja ? "" : "disabled"}
                    title="${permiteBaja ? "Eliminar asentamiento" : `Disponible solo para Administrador (perfil actual: ${escapeHtml(roleLabel)})`}"
                  >
                    ${ICONS.trash}
                    <span>Eliminar</span>
                  </button>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      `;

      el.asentTable.querySelectorAll("[data-edit-asent]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.asentamientosRows.find((r) => String(r.id_asentamiento) === btn.dataset.editAsent);
          if (item) openEditAsentamientoModal(item);
        });
      });

      el.asentTable.querySelectorAll("[data-del-asent]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.asentamientosRows.find((r) => String(r.id_asentamiento) === btn.dataset.delAsent);
          if (item) openDeleteAsentamientoModal(item);
        });
      });

      renderPagination(
        el.asentPag,
        { total: res.total, pagina: res.pagina, limite: res.limite, count: rows.length },
        (p) => loadAsentamientos(p)
      );
    } catch (err) {
      el.asentTable.innerHTML = renderEmpty("No se pudieron consultar los asentamientos", err.message);
    }
  }

  function openEditVialidadModal(item) {
    const { bodyEl, footerEl } = openModal({
      kicker: "Infraestructura Urbana · Edición",
      title: `Editar tipo de vialidad #${item.id_tipo_vialidad}`,
      bodyHtml: `
        <form id="m2-edit-via-form" class="form-grid-compact" novalidate>
          <div class="field">
            <label for="m2-ev-id">ID de Vialidad</label>
            <input id="m2-ev-id" class="input input-mono" type="text" value="${escapeHtml(item.id_tipo_vialidad)}" disabled />
          </div>
          <div class="field">
            <label for="m2-ev-desc">Descripción de Vialidad <span class="req">*</span></label>
            <input id="m2-ev-desc" class="input" type="text" maxlength="100" value="${escapeHtml(item.descripcion_vialidad)}" required />
          </div>
          <div id="m2-ev-alert"></div>
        </form>
      `,
      footerHtml: `
        <button id="m2-ev-cancel" type="button" class="btn btn-secondary lg-interactive">Cancelar</button>
        <button id="m2-ev-save" type="submit" form="m2-edit-via-form" class="btn btn-primary lg-interactive">Guardar Cambios</button>
      `,
    });

    const form = bodyEl.querySelector("#m2-edit-via-form");
    const descInput = bodyEl.querySelector("#m2-ev-desc");
    const alertBox = bodyEl.querySelector("#m2-ev-alert");
    const saveBtn = footerEl.querySelector("#m2-ev-save");
    footerEl.querySelector("#m2-ev-cancel").addEventListener("click", closeModal);

    descInput.focus();
    descInput.select();

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      saveBtn.disabled = true;
      showInlineAlert(alertBox, { mensaje: "" });
      try {
        await api.put(
          `/api/infraestructura/vialidades/${encodeURIComponent(item.id_tipo_vialidad)}`,
          { descripcion_vialidad: descInput.value },
          { spLabel: "Actualización de vialidad" }
        );
        closeModal();
        await loadVialidades();
      } catch (err) {
        showInlineAlert(alertBox, {
          tipo: "error",
          titulo: "No se pudo actualizar la vialidad",
          mensaje: err instanceof ApiClientError ? err.message : "Verifica los datos e intenta nuevamente.",
          focus: true,
        });
        saveBtn.disabled = false;
      }
    });
  }

  function openDeleteVialidadModal(item) {
    if (!canDelete()) {
      showToast({
        tipo: "error",
        titulo: "Permiso insuficiente",
        mensaje: "El perfil activo no cuenta con permiso para dar de baja registros. Selecciona el perfil Administrador.",
      });
      return;
    }

    const { bodyEl, footerEl } = openModal({
      kicker: "Infraestructura Urbana · Baja de registro",
      title: "Confirmar baja de tipo de vialidad",
      bodyHtml: `
        <div class="inline-alert inline-alert-error">
          <div class="inline-alert-body">
            <div class="inline-alert-title">¿Deseas eliminar este tipo de vialidad?</div>
            <div>
              Se dará de baja el tipo de vialidad <strong>#${escapeHtml(item.id_tipo_vialidad)} — ${escapeHtml(item.descripcion_vialidad)}</strong>.
              El sistema verificará que no esté en uso por establecimientos o direcciones antes de completar la operación.
            </div>
          </div>
        </div>
        <div id="m2-del-via-alert"></div>
      `,
      footerHtml: `
        <button id="m2-dv-cancel" type="button" class="btn btn-secondary lg-interactive">Cancelar</button>
        <button id="m2-dv-confirm" type="button" class="btn btn-danger lg-interactive">
          ${ICONS.trash}
          <span>Confirmar Eliminación</span>
        </button>
      `,
    });

    const delAlert = bodyEl.querySelector("#m2-del-via-alert");
    const confirmBtn = footerEl.querySelector("#m2-dv-confirm");
    footerEl.querySelector("#m2-dv-cancel").addEventListener("click", closeModal);

    confirmBtn.addEventListener("click", async () => {
      confirmBtn.disabled = true;
      showInlineAlert(delAlert, { mensaje: "" });
      try {
        const res = await api.delete(`/api/infraestructura/vialidades/${encodeURIComponent(item.id_tipo_vialidad)}`, {
          spLabel: "Baja de tipo de vialidad",
        });
        closeModal();
        showInlineAlert(el.viaAlert, {
          tipo: "ok",
          titulo: "Tipo de vialidad eliminado",
          mensaje: res.mensaje,
        });
        await loadVialidades();
      } catch (err) {
        showInlineAlert(delAlert, {
          tipo: "error",
          titulo: "No se pudo eliminar el tipo de vialidad",
          mensaje: err instanceof ApiClientError ? err.message : "No se pudo eliminar el tipo de vialidad.",
          focus: true,
        });
        confirmBtn.disabled = false;
      }
    });
  }

  function openEditAsentamientoModal(item) {
    const entOpts = state.entidades
      .map(
        (e) =>
          `<option value="${escapeHtml(e.Clave_Entidad)}" ${String(e.Clave_Entidad) === String(item.Clave_Entidad) ? "selected" : ""}>${escapeHtml(e.Clave_Entidad)} · ${escapeHtml(e.Nombre_Entidad)}</option>`
      )
      .join("");

    const { bodyEl, footerEl } = openModal({
      kicker: "Infraestructura Urbana · Edición",
      title: `Editar asentamiento #${item.id_asentamiento}`,
      bodyHtml: `
        <form id="m2-edit-asent-form" class="form-grid-compact" novalidate>
          <div class="field">
            <label for="m2-ea-id">ID de Asentamiento</label>
            <input id="m2-ea-id" class="input input-mono" type="text" value="${escapeHtml(item.id_asentamiento)}" disabled />
          </div>
          <div class="field">
            <label for="m2-ea-nombre">Nombre del Asentamiento <span class="req">*</span></label>
            <input id="m2-ea-nombre" class="input" type="text" maxlength="150" value="${escapeHtml(item.nombre_asentamiento)}" required />
          </div>
          <div class="field">
            <label for="m2-ea-cp">Código Postal</label>
            <input id="m2-ea-cp" class="input input-mono" type="text" maxlength="10" value="${escapeHtml(item.codigo_postal || "")}" />
          </div>
          <div class="field">
            <label for="m2-ea-ent">Entidad Federativa <span class="req">*</span></label>
            <select id="m2-ea-ent" class="select" required>${entOpts}</select>
          </div>
          <div id="m2-ea-alert"></div>
        </form>
      `,
      footerHtml: `
        <button id="m2-ea-cancel" type="button" class="btn btn-secondary lg-interactive">Cancelar</button>
        <button id="m2-ea-save" type="submit" form="m2-edit-asent-form" class="btn btn-primary lg-interactive">Guardar Cambios</button>
      `,
    });

    const form = bodyEl.querySelector("#m2-edit-asent-form");
    const nombreInput = bodyEl.querySelector("#m2-ea-nombre");
    const cpInput = bodyEl.querySelector("#m2-ea-cp");
    const entSel = bodyEl.querySelector("#m2-ea-ent");
    const alertBox = bodyEl.querySelector("#m2-ea-alert");
    const saveBtn = footerEl.querySelector("#m2-ea-save");
    footerEl.querySelector("#m2-ea-cancel").addEventListener("click", closeModal);

    nombreInput.focus();
    nombreInput.select();

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      saveBtn.disabled = true;
      showInlineAlert(alertBox, { mensaje: "" });
      try {
        await api.put(
          `/api/infraestructura/asentamientos/${encodeURIComponent(item.id_asentamiento)}`,
          {
            nombre_asentamiento: nombreInput.value,
            codigo_postal: cpInput.value || null,
            clave_entidad: entSel.value,
          },
          { spLabel: "Actualización de asentamiento" }
        );
        closeModal();
        await loadAsentamientos(state.asentPage);
      } catch (err) {
        showInlineAlert(alertBox, {
          tipo: "error",
          titulo: "No se pudo actualizar el asentamiento",
          mensaje: err instanceof ApiClientError ? err.message : "Verifica los datos ingresados.",
          focus: true,
        });
        saveBtn.disabled = false;
      }
    });
  }

  function openDeleteAsentamientoModal(item) {
    if (!canDelete()) {
      showToast({
        tipo: "error",
        titulo: "Permiso insuficiente",
        mensaje: "El perfil activo no cuenta con permiso para dar de baja registros. Selecciona el perfil Administrador.",
      });
      return;
    }

    const { bodyEl, footerEl } = openModal({
      kicker: "Infraestructura Urbana · Baja de registro",
      title: "Confirmar baja de asentamiento",
      bodyHtml: `
        <div class="inline-alert inline-alert-error">
          <div class="inline-alert-body">
            <div class="inline-alert-title">¿Deseas eliminar este asentamiento?</div>
            <div>
              Se dará de baja el asentamiento <strong>#${escapeHtml(item.id_asentamiento)} — ${escapeHtml(item.nombre_asentamiento)}</strong>
              (${escapeHtml(item.Nombre_Entidad || `Entidad ${item.Clave_Entidad}`)}${item.codigo_postal ? `, CP ${escapeHtml(item.codigo_postal)}` : ""}).
              El sistema verificará que no esté en uso por direcciones o establecimientos antes de completar la operación.
            </div>
          </div>
        </div>
        <div id="m2-del-asent-alert"></div>
      `,
      footerHtml: `
        <button id="m2-da-cancel" type="button" class="btn btn-secondary lg-interactive">Cancelar</button>
        <button id="m2-da-confirm" type="button" class="btn btn-danger lg-interactive">
          ${ICONS.trash}
          <span>Confirmar Eliminación</span>
        </button>
      `,
    });

    const delAlert = bodyEl.querySelector("#m2-del-asent-alert");
    const confirmBtn = footerEl.querySelector("#m2-da-confirm");
    footerEl.querySelector("#m2-da-cancel").addEventListener("click", closeModal);

    confirmBtn.addEventListener("click", async () => {
      confirmBtn.disabled = true;
      showInlineAlert(delAlert, { mensaje: "" });
      try {
        const res = await api.delete(`/api/infraestructura/asentamientos/${encodeURIComponent(item.id_asentamiento)}`, {
          spLabel: "Baja de asentamiento",
        });
        closeModal();
        showInlineAlert(el.asentAlert, {
          tipo: "ok",
          titulo: "Asentamiento eliminado",
          mensaje: res.mensaje,
        });
        await loadAsentamientos(state.asentPage);
      } catch (err) {
        showInlineAlert(delAlert, {
          tipo: "error",
          titulo: "No se pudo eliminar el asentamiento",
          mensaje: err instanceof ApiClientError ? err.message : "No se pudo eliminar el asentamiento.",
          focus: true,
        });
        confirmBtn.disabled = false;
      }
    });
  }

  el.viaForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    el.viaSubmit.disabled = true;
    showInlineAlert(el.viaAlert, { mensaje: "" });

    try {
      const res = await api.post(
        "/api/infraestructura/vialidades",
        {
          id_tipo_vialidad: el.viaId.value,
          descripcion_vialidad: el.viaDesc.value,
        },
        { spLabel: "Registro de tipo de vialidad" }
      );
      showInlineAlert(el.viaAlert, {
        tipo: "ok",
        titulo: "Vialidad registrada",
        mensaje: res.mensaje,
      });
      el.viaForm.reset();
      await loadVialidades();
    } catch (err) {
      showInlineAlert(el.viaAlert, {
        tipo: "error",
        titulo: "No se pudo registrar la vialidad",
        mensaje: err instanceof ApiClientError ? err.message : "Revisa los campos obligatorios.",
        focus: true,
      });
    } finally {
      el.viaSubmit.disabled = false;
    }
  });

  el.asentForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    el.asentSubmit.disabled = true;
    showInlineAlert(el.asentAlert, { mensaje: "" });

    try {
      const res = await api.post(
        "/api/infraestructura/asentamientos",
        {
          id_asentamiento: el.asentId.value,
          nombre_asentamiento: el.asentNombre.value,
          codigo_postal: el.asentCp.value || null,
          clave_entidad: el.asentEnt.value,
        },
        { spLabel: "Registro de asentamiento" }
      );
      showInlineAlert(el.asentAlert, {
        tipo: "ok",
        titulo: "Asentamiento registrado",
        mensaje: res.mensaje,
      });
      const entSelected = el.asentEnt.value;
      el.asentForm.reset();
      el.asentEnt.value = entSelected;
      if (entSelected) el.asentFilterEnt.value = entSelected;
      await loadAsentamientos(1);
    } catch (err) {
      showInlineAlert(el.asentAlert, {
        tipo: "error",
        titulo: "No se pudo registrar el asentamiento",
        mensaje: err instanceof ApiClientError ? err.message : "Revisa los campos obligatorios.",
        focus: true,
      });
    } finally {
      el.asentSubmit.disabled = false;
    }
  });

  el.viaQ.addEventListener("input", debounce(() => loadVialidades(), 280));
  el.asentFilterEnt.addEventListener("change", () => loadAsentamientos(1));
  el.asentLimit.addEventListener("change", () => loadAsentamientos(1));
  el.asentQ.addEventListener("input", debounce(() => loadAsentamientos(1), 320));

  await Promise.allSettled([loadEntidades(), loadVialidades()]);
  api.get("/api/infraestructura/asentamientos", { entidad: el.asentFilterEnt.value, page: 1, limit: 1 })
    .then((r) => { el.kpiAsent.textContent = fmtNum(r.total); })
    .catch(() => {});
}
