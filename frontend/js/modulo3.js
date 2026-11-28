/**
 * Módulo 3 — Clasificación Económica
 * Administración del catálogo de actividades y giros comerciales.
 */
import { ROLES, api, ApiClientError, canDelete, getRole, showToast } from "./api.js";
import {
  ICONS,
  closeModal,
  debounce,
  escapeHtml,
  fmtNum,
  openModal,
  renderEmpty,
  renderLoading,
  renderPagination,
  showInlineAlert,
} from "./ui.js";

export async function renderModulo3(container) {
  const state = {
    page: 1,
    limit: 25,
    rows: [],
  };

  container.innerHTML = `
    <section class="kpi-grid" aria-label="Resumen de clasificación económica">
      <article class="kpi-card lg-interactive">
        <span class="kpi-label">Giros Económicos Registrados</span>
        <span id="m3-kpi-total" class="kpi-value">—</span>
        <span class="kpi-sub">Actividades comerciales disponibles en el catálogo</span>
      </article>
      <article class="kpi-card lg-interactive">
        <span class="kpi-label">Resultados en Pantalla</span>
        <span id="m3-kpi-page" class="kpi-value">—</span>
        <span class="kpi-sub">Giros mostrados en la página actual</span>
      </article>
    </section>

    <section class="split-grid">
      <!-- Alta de giro económico -->
      <article class="card">
        <div class="card-header">
          <div class="card-title-wrap">
            <h2 class="card-title">Nuevo Giro Económico</h2>
            <p class="card-subtitle">Incorpora una nueva actividad comercial o de servicios al catálogo.</p>
          </div>
        </div>
        <div class="card-body">
          <form id="m3-create-form" class="form-grid-compact" novalidate>
            <div class="field">
              <label for="m3-id">Código de Actividad <span class="req">*</span></label>
              <input id="m3-id" class="input input-mono" type="number" min="1" placeholder="Ej. 72" required />
              <span class="field-hint">Número entero positivo único. El catálogo base comprende del 1 al 71.</span>
            </div>
            <div class="field">
              <label for="m3-desc">Descripción de la Actividad <span class="req">*</span></label>
              <textarea id="m3-desc" class="textarea" rows="3" maxlength="150" placeholder="Ej. Comercio al por mayor de insumos agropecuarios" required></textarea>
              <span class="field-hint">Máximo 150 caracteres. No se permiten nombres duplicados.</span>
            </div>
            <div id="m3-create-alert"></div>
            <div class="form-actions">
              <button type="reset" class="btn btn-secondary btn-sm lg-interactive">Limpiar</button>
              <button id="m3-create-submit" type="submit" class="btn btn-emerald lg-interactive">
                ${ICONS.plus}
                <span>Guardar Actividad</span>
              </button>
            </div>
          </form>
        </div>
      </article>

      <!-- Buscador y tabla -->
      <article class="card">
        <div class="card-header">
          <div class="card-title-wrap">
            <h2 class="card-title">Catálogo de Actividades Económicas</h2>
            <p class="card-subtitle">Consulta giros comerciales, actualiza sus nombres o da de baja los que no estén en uso.</p>
          </div>
        </div>
        <div class="card-body">
          <div class="toolbar">
            <div class="field">
              <label for="m3-q">Buscar por descripción</label>
              <input id="m3-q" class="input" type="search" placeholder="Ej. Abarrotes, farmacéuticos, maquinaria..." />
            </div>
            <div class="field field-sm">
              <label for="m3-limit">Por página</label>
              <select id="m3-limit" class="select">
                <option value="15">15</option>
                <option value="25" selected>25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </div>
            <div class="toolbar-actions">
              <button id="m3-refresh" class="btn btn-secondary btn-sm lg-interactive" type="button">
                ${ICONS.refresh}
                <span>Refrescar</span>
              </button>
            </div>
          </div>
        </div>

        <div id="m3-table" class="table-responsive">${renderLoading()}</div>
        <div id="m3-pag"></div>
      </article>
    </section>
  `;

  const el = {
    kpiTotal: container.querySelector("#m3-kpi-total"),
    kpiPage: container.querySelector("#m3-kpi-page"),
    form: container.querySelector("#m3-create-form"),
    idInput: container.querySelector("#m3-id"),
    descInput: container.querySelector("#m3-desc"),
    createAlert: container.querySelector("#m3-create-alert"),
    createSubmit: container.querySelector("#m3-create-submit"),
    qInput: container.querySelector("#m3-q"),
    limitSelect: container.querySelector("#m3-limit"),
    refreshBtn: container.querySelector("#m3-refresh"),
    table: container.querySelector("#m3-table"),
    pag: container.querySelector("#m3-pag"),
  };

  async function loadActividades(page = 1) {
    state.page = page;
    state.limit = Number(el.limitSelect.value) || 25;
    el.table.innerHTML = renderLoading();

    try {
      const res = await api.get("/api/actividades", {
        q: el.qInput.value,
        page: state.page,
        limit: state.limit,
      });
      state.rows = res.data || [];
      el.kpiTotal.textContent = fmtNum(res.total ?? state.rows.length);
      if (el.kpiPage) el.kpiPage.textContent = fmtNum(state.rows.length);

      if (!state.rows.length && state.page > 1) {
        await loadActividades(state.page - 1);
        return;
      }

      if (!state.rows.length) {
        el.table.innerHTML = renderEmpty("Sin giros económicos encontrados");
        el.pag.innerHTML = "";
        return;
      }

      const permiteBaja = canDelete();
      const roleLabel = ROLES[getRole()]?.label || getRole();

      el.table.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Descripción de la Actividad</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${state.rows
              .map(
                (r) => `
              <tr>
                <td class="cell-mono">${fmtNum(r.id_actividad)}</td>
                <td>${escapeHtml(r.descripcion_actividad)}</td>
                <td class="cell-actions">
                  <button type="button" class="btn btn-secondary btn-xs lg-interactive" data-edit-act="${escapeHtml(r.id_actividad)}" title="Editar actividad económica">
                    ${ICONS.edit}
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline-danger btn-xs lg-interactive"
                    data-del-act="${escapeHtml(r.id_actividad)}"
                    ${permiteBaja ? "" : "disabled"}
                    title="${permiteBaja ? "Eliminar actividad económica" : `Disponible solo para Administrador (perfil actual: ${escapeHtml(roleLabel)})`}"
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

      el.table.querySelectorAll("[data-edit-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.rows.find((row) => String(row.id_actividad) === btn.dataset.editAct);
          if (item) openEditModal(item);
        });
      });

      el.table.querySelectorAll("[data-del-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.rows.find((row) => String(row.id_actividad) === btn.dataset.delAct);
          if (item) openDeleteModal(item);
        });
      });

      renderPagination(
        el.pag,
        { total: res.total, pagina: res.pagina, limite: res.limite, count: state.rows.length },
        (p) => loadActividades(p)
      );
    } catch (err) {
      el.table.innerHTML = renderEmpty("No se pudieron cargar las actividades", err.message);
    }
  }

  function openEditModal(item) {
    const { bodyEl, footerEl } = openModal({
      kicker: "Clasificación Económica · Edición",
      title: `Editar actividad económica #${item.id_actividad}`,
      bodyHtml: `
        <form id="m3-edit-form" class="form-grid-compact" novalidate>
          <div class="field">
            <label for="m3-edit-id">Código de Actividad</label>
            <input id="m3-edit-id" class="input input-mono" type="text" value="${escapeHtml(item.id_actividad)}" disabled />
          </div>
          <div class="field">
            <label for="m3-edit-desc">Descripción <span class="req">*</span></label>
            <textarea id="m3-edit-desc" class="textarea" rows="3" maxlength="150" required>${escapeHtml(item.descripcion_actividad)}</textarea>
          </div>
          <div id="m3-edit-alert"></div>
        </form>
      `,
      footerHtml: `
        <button id="m3-edit-cancel" type="button" class="btn btn-secondary lg-interactive">Cancelar</button>
        <button id="m3-edit-save" type="submit" form="m3-edit-form" class="btn btn-primary lg-interactive">Guardar Cambios</button>
      `,
    });

    const editForm = bodyEl.querySelector("#m3-edit-form");
    const editDesc = bodyEl.querySelector("#m3-edit-desc");
    const editAlert = bodyEl.querySelector("#m3-edit-alert");
    const saveBtn = footerEl.querySelector("#m3-edit-save");
    footerEl.querySelector("#m3-edit-cancel").addEventListener("click", closeModal);

    editDesc.focus();
    editDesc.select();

    editForm.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      saveBtn.disabled = true;
      showInlineAlert(editAlert, { mensaje: "" });
      try {
        await api.put(
          `/api/actividades/${encodeURIComponent(item.id_actividad)}`,
          { descripcion_actividad: editDesc.value },
          { spLabel: "Actualización de actividad económica" }
        );
        closeModal();
        await loadActividades(state.page);
      } catch (err) {
        showInlineAlert(editAlert, {
          tipo: "error",
          titulo: "No se pudo actualizar la actividad",
          mensaje: err instanceof ApiClientError ? err.message : "Revisa la descripción ingresada.",
          focus: true,
        });
        saveBtn.disabled = false;
      }
    });
  }

  function openDeleteModal(item) {
    if (!canDelete()) {
      showToast({
        tipo: "error",
        titulo: "Permiso insuficiente",
        mensaje: "El perfil activo no cuenta con permiso para dar de baja registros. Selecciona el perfil Administrador.",
      });
      return;
    }

    const { bodyEl, footerEl } = openModal({
      kicker: "Clasificación Económica · Baja de registro",
      title: "Confirmar baja de actividad económica",
      bodyHtml: `
        <div class="inline-alert inline-alert-error">
          <div class="inline-alert-body">
            <div class="inline-alert-title">¿Deseas eliminar la actividad económica #${escapeHtml(item.id_actividad)}?</div>
            <div>
              Se eliminará el giro <strong>${escapeHtml(item.descripcion_actividad)}</strong>.
              El sistema verificará que no existan establecimientos asociados antes de completar la operación.
            </div>
          </div>
        </div>
        <div id="m3-del-alert"></div>
      `,
      footerHtml: `
        <button id="m3-del-cancel" type="button" class="btn btn-secondary lg-interactive">Cancelar</button>
        <button id="m3-del-confirm" type="button" class="btn btn-danger lg-interactive">
          ${ICONS.trash}
          <span>Confirmar Eliminación</span>
        </button>
      `,
    });

    const delAlert = bodyEl.querySelector("#m3-del-alert");
    const confirmBtn = footerEl.querySelector("#m3-del-confirm");
    footerEl.querySelector("#m3-del-cancel").addEventListener("click", closeModal);

    confirmBtn.addEventListener("click", async () => {
      confirmBtn.disabled = true;
      showInlineAlert(delAlert, { mensaje: "" });
      try {
        const res = await api.delete(`/api/actividades/${encodeURIComponent(item.id_actividad)}`, {
          spLabel: "Baja de actividad económica",
        });
        closeModal();
        showInlineAlert(el.createAlert, {
          tipo: "ok",
          titulo: "Actividad eliminada",
          mensaje: res.mensaje,
        });
        await loadActividades(state.page);
      } catch (err) {
        showInlineAlert(delAlert, {
          tipo: "error",
          titulo: "No se pudo eliminar la actividad",
          mensaje: err instanceof ApiClientError ? err.message : "No se pudo eliminar la actividad.",
          focus: true,
        });
        confirmBtn.disabled = false;
      }
    });
  }

  el.form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    el.createSubmit.disabled = true;
    showInlineAlert(el.createAlert, { mensaje: "" });

    try {
      const res = await api.post(
        "/api/actividades",
        {
          id_actividad: el.idInput.value,
          descripcion_actividad: el.descInput.value,
        },
        { spLabel: "Registro de actividad económica" }
      );
      showInlineAlert(el.createAlert, {
        tipo: "ok",
        titulo: "Actividad registrada",
        mensaje: res.mensaje,
      });
      el.form.reset();
      await loadActividades(1);
    } catch (err) {
      showInlineAlert(el.createAlert, {
        tipo: "error",
        titulo: "No se pudo registrar la actividad",
        mensaje: err instanceof ApiClientError ? err.message : "Verifica el código y la descripción.",
        focus: true,
      });
    } finally {
      el.createSubmit.disabled = false;
    }
  });

  el.qInput.addEventListener("input", debounce(() => loadActividades(1), 300));
  el.limitSelect.addEventListener("change", () => loadActividades(1));
  el.refreshBtn.addEventListener("click", () => loadActividades(state.page));

  await loadActividades(1);
}
