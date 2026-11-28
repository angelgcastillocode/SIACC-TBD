/**
 * Bitácora de Auditoría — Historial de movimientos y trazabilidad de cambios.
 */
import { api } from "./api.js";
import {
  ICONS,
  closeModal,
  debounce,
  escapeHtml,
  fmtDateTime,
  fmtNum,
  openModal,
  renderEmpty,
  renderLoading,
  renderPagination,
} from "./ui.js";

const MODULO_LABELS = {
  establecimiento: "Establecimientos",
  actividad: "Actividades económicas",
  asentamiento: "Asentamientos",
  tipo_de_vialidad: "Tipos de vialidad",
};

const ACCION_LABELS = {
  INSERT: "Alta",
  UPDATE: "Edición",
  DELETE: "Baja",
};

function stringifyVal(val) {
  if (val === null || val === undefined) return "—";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

function formatModulo(tabla) {
  return MODULO_LABELS[tabla] || tabla || "—";
}

function formatActor(usuario) {
  if (!usuario) return "—";
  const base = String(usuario).split("@")[0];
  const map = {
    siacc_admin: "Administrador (siacc_admin)",
    siacc_capturista: "Operador (siacc_capturista)",
    siacc_lector: "Consulta (siacc_lector)",
    root: "Sistema (root)",
  };
  return map[base] || base;
}

function summarizeDiff(row) {
  const oldObj = row.datos_anteriores && typeof row.datos_anteriores === "object" ? row.datos_anteriores : null;
  const newObj = row.datos_nuevos && typeof row.datos_nuevos === "object" ? row.datos_nuevos : null;

  if (row.accion === "INSERT" && newObj) {
    return `Registro creado: <strong>${escapeHtml(
      newObj.nom_estab || newObj.descripcion_actividad || newObj.nombre_asentamiento || newObj.descripcion_vialidad || `#${row.id_registro}`
    )}</strong>`;
  }
  if (row.accion === "DELETE" && oldObj) {
    return `Registro eliminado: <strong>${escapeHtml(
      oldObj.nom_estab || oldObj.descripcion_actividad || oldObj.nombre_asentamiento || oldObj.descripcion_vialidad || `#${row.id_registro}`
    )}</strong>`;
  }
  if (row.accion === "UPDATE" && oldObj && newObj) {
    const keys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)]));
    const changed = keys.filter((k) => stringifyVal(oldObj[k]) !== stringifyVal(newObj[k]));
    if (!changed.length) return "Actualización sin cambios visibles";
    return (
      changed
        .slice(0, 3)
        .map(
          (k) =>
            `<code class="mono">${escapeHtml(k)}</code>: <span class="text-muted">${escapeHtml(stringifyVal(oldObj[k]))}</span> &rarr; <strong>${escapeHtml(stringifyVal(newObj[k]))}</strong>`
        )
        .join(" · ") + (changed.length > 3 ? ` (+${changed.length - 3} más)` : "")
    );
  }
  return "—";
}

function badgeClassForAccion(accion) {
  if (accion === "INSERT") return "badge-insert";
  if (accion === "UPDATE") return "badge-update";
  if (accion === "DELETE") return "badge-delete";
  return "badge-slate";
}

export async function renderBitacora(container) {
  const state = {
    page: 1,
    limit: 25,
    rows: [],
    timerId: null,
  };

  container.innerHTML = `
    <section class="kpi-grid" aria-label="Resumen de auditoría">
      <article class="kpi-card lg-interactive">
        <span class="kpi-label">Total de Movimientos</span>
        <span id="bit-kpi-total" class="kpi-value">—</span>
        <span class="kpi-sub">Eventos registrados con los filtros actuales</span>
      </article>
      <article class="kpi-card lg-interactive">
        <span class="kpi-label">Altas (página)</span>
        <span id="bit-kpi-ins" class="kpi-value" style="color: var(--emerald-700);">—</span>
        <span class="kpi-sub">Nuevos registros incorporados</span>
      </article>
      <article class="kpi-card lg-interactive">
        <span class="kpi-label">Ediciones (página)</span>
        <span id="bit-kpi-upd" class="kpi-value" style="color: var(--amber-700);">—</span>
        <span class="kpi-sub">Actualizaciones de información</span>
      </article>
      <article class="kpi-card lg-interactive">
        <span class="kpi-label">Bajas (página)</span>
        <span id="bit-kpi-del" class="kpi-value" style="color: var(--red-700);">—</span>
        <span class="kpi-sub">Eliminaciones autorizadas</span>
      </article>
    </section>

    <section class="card">
      <div class="card-header">
        <div class="card-title-wrap">
          <h2 class="card-title">
            Historial de Movimientos y Trazabilidad
            <span class="badge badge-ok">En vivo</span>
          </h2>
          <p class="card-subtitle">
            Consulta quién realizó cada alta, modificación o baja y revisa el detalle anterior y posterior de cada registro.
          </p>
        </div>
        <div class="toolbar-actions">
          <label class="switch-inline" for="bit-autorefresh">
            <input id="bit-autorefresh" type="checkbox" />
            <span>Auto-actualizar (5s)</span>
          </label>
          <button id="bit-refresh" class="btn btn-primary btn-sm lg-interactive" type="button">
            ${ICONS.refresh}
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      <div class="card-body">
        <form id="bit-filter-form" class="toolbar" novalidate>
          <div class="field field-sm">
            <label for="bit-tabla">Catálogo / Módulo</label>
            <select id="bit-tabla" class="select">
              <option value="">Todos</option>
              <option value="establecimiento">Establecimientos</option>
              <option value="actividad">Actividades económicas</option>
              <option value="asentamiento">Asentamientos</option>
              <option value="tipo_de_vialidad">Tipos de vialidad</option>
            </select>
          </div>
          <div class="field field-sm">
            <label for="bit-accion">Tipo de movimiento</label>
            <select id="bit-accion" class="select">
              <option value="">Todos</option>
              <option value="INSERT">Alta</option>
              <option value="UPDATE">Edición</option>
              <option value="DELETE">Baja</option>
            </select>
          </div>
          <div class="field field-sm">
            <label for="bit-idreg">ID Registro</label>
            <input id="bit-idreg" class="input input-mono" type="text" placeholder="Ej. 9900001" />
          </div>
          <div class="field field-sm">
            <label for="bit-desde">Desde</label>
            <input id="bit-desde" class="input" type="date" />
          </div>
          <div class="field field-sm">
            <label for="bit-hasta">Hasta</label>
            <input id="bit-hasta" class="input" type="date" />
          </div>
          <div class="field field-sm">
            <label for="bit-limit">Por página</label>
            <select id="bit-limit" class="select">
              <option value="15">15</option>
              <option value="25" selected>25</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
          </div>
          <div class="toolbar-actions">
            <button id="bit-clear" class="btn btn-secondary btn-sm lg-interactive" type="button">Limpiar</button>
          </div>
        </form>
      </div>

      <div id="bit-table" class="table-responsive">${renderLoading()}</div>
      <div id="bit-pag"></div>
    </section>
  `;

  const el = {
    kpiTotal: container.querySelector("#bit-kpi-total"),
    kpiIns: container.querySelector("#bit-kpi-ins"),
    kpiUpd: container.querySelector("#bit-kpi-upd"),
    kpiDel: container.querySelector("#bit-kpi-del"),
    autoRefresh: container.querySelector("#bit-autorefresh"),
    refreshBtn: container.querySelector("#bit-refresh"),
    tabla: container.querySelector("#bit-tabla"),
    accion: container.querySelector("#bit-accion"),
    idreg: container.querySelector("#bit-idreg"),
    desde: container.querySelector("#bit-desde"),
    hasta: container.querySelector("#bit-hasta"),
    limit: container.querySelector("#bit-limit"),
    clear: container.querySelector("#bit-clear"),
    table: container.querySelector("#bit-table"),
    pag: container.querySelector("#bit-pag"),
  };

  async function loadBitacora(page = 1, { quiet = false } = {}) {
    state.page = page;
    state.limit = Number(el.limit.value) || 25;
    if (!quiet) el.table.innerHTML = renderLoading("Consultando historial de movimientos...");

    try {
      const res = await api.get("/api/bitacora", {
        tabla: el.tabla.value,
        accion: el.accion.value,
        id_registro: el.idreg.value,
        desde: el.desde.value,
        hasta: el.hasta.value,
        page: state.page,
        limit: state.limit,
      });
      state.rows = res.data || [];

      el.kpiTotal.textContent = fmtNum(res.total);
      el.kpiIns.textContent = fmtNum(state.rows.filter((r) => r.accion === "INSERT").length);
      el.kpiUpd.textContent = fmtNum(state.rows.filter((r) => r.accion === "UPDATE").length);
      el.kpiDel.textContent = fmtNum(state.rows.filter((r) => r.accion === "DELETE").length);

      if (!state.rows.length) {
        el.table.innerHTML = renderEmpty(
          "Sin movimientos registrados",
          "No se encontraron eventos con los criterios seleccionados."
        );
        el.pag.innerHTML = "";
        return;
      }

      el.table.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>Folio</th>
              <th>Movimiento</th>
              <th>Módulo</th>
              <th>ID Registro</th>
              <th>Resumen del Cambio</th>
              <th>Perfil / Usuario</th>
              <th>Fecha y Hora</th>
              <th class="text-right">Detalle</th>
            </tr>
          </thead>
          <tbody>
            ${state.rows
              .map(
                (r) => `
              <tr>
                <td class="cell-mono"><strong>#${fmtNum(r.id_bitacora)}</strong></td>
                <td><span class="badge ${badgeClassForAccion(r.accion)}">${escapeHtml(ACCION_LABELS[r.accion] || r.accion)}</span></td>
                <td>${escapeHtml(formatModulo(r.tabla_afectada))}</td>
                <td class="cell-mono"><strong>#${escapeHtml(r.id_registro)}</strong></td>
                <td>${summarizeDiff(r)}</td>
                <td>${escapeHtml(formatActor(r.usuario_bd))}</td>
                <td class="cell-mono">${fmtDateTime(r.fecha_hora)}</td>
                <td class="cell-actions">
                  <button type="button" class="btn btn-secondary btn-xs lg-interactive" data-diff="${escapeHtml(r.id_bitacora)}">
                    ${ICONS.eye}
                    <span>Ver detalle</span>
                  </button>
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      `;

      el.table.querySelectorAll("[data-diff]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.rows.find((row) => String(row.id_bitacora) === btn.dataset.diff);
          if (item) openDiffModal(item);
        });
      });

      renderPagination(
        el.pag,
        { total: res.total, pagina: res.pagina, limite: res.limite, count: state.rows.length },
        (p) => loadBitacora(p)
      );
    } catch (err) {
      el.table.innerHTML = renderEmpty("Acceso restringido o sin datos", err.message);
    }
  }

  function openDiffModal(row) {
    const oldObj = row.datos_anteriores && typeof row.datos_anteriores === "object" ? row.datos_anteriores : {};
    const newObj = row.datos_nuevos && typeof row.datos_nuevos === "object" ? row.datos_nuevos : {};
    const allKeys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)]));

    const rowsHtml = allKeys
      .map((key) => {
        const hasOld = Object.prototype.hasOwnProperty.call(oldObj, key);
        const hasNew = Object.prototype.hasOwnProperty.call(newObj, key);
        const oldVal = hasOld ? stringifyVal(oldObj[key]) : "—";
        const newVal = hasNew ? stringifyVal(newObj[key]) : "—";

        let rowClass = "";
        let estadoBadge = `<span class="badge badge-slate">Sin cambio</span>`;

        if (row.accion === "INSERT") {
          rowClass = "diff-added";
          estadoBadge = `<span class="badge badge-insert">Nuevo</span>`;
        } else if (row.accion === "DELETE") {
          rowClass = "diff-removed";
          estadoBadge = `<span class="badge badge-delete">Eliminado</span>`;
        } else if (oldVal !== newVal) {
          rowClass = "diff-changed";
          estadoBadge = `<span class="badge badge-update">Modificado</span>`;
        }

        return `
          <tr class="${rowClass}">
            <td class="cell-mono"><strong>${escapeHtml(key)}</strong></td>
            <td class="cell-mono">${escapeHtml(oldVal)}</td>
            <td class="cell-mono">${escapeHtml(newVal)}</td>
            <td>${estadoBadge}</td>
          </tr>
        `;
      })
      .join("");

    const { footerEl } = openModal({
      kicker: `Bitácora de Auditoría · Folio #${row.id_bitacora}`,
      title: `${ACCION_LABELS[row.accion] || row.accion} en ${formatModulo(row.tabla_afectada)} (ID #${row.id_registro})`,
      size: "xl",
      bodyHtml: `
        <div class="detail-kv-grid">
          <div class="detail-kv-item"><span class="detail-kv-label">Movimiento</span><span class="detail-kv-val"><span class="badge ${badgeClassForAccion(row.accion)}">${escapeHtml(ACCION_LABELS[row.accion] || row.accion)}</span></span></div>
          <div class="detail-kv-item"><span class="detail-kv-label">Módulo</span><span class="detail-kv-val">${escapeHtml(formatModulo(row.tabla_afectada))}</span></div>
          <div class="detail-kv-item"><span class="detail-kv-label">ID Registro</span><span class="detail-kv-val mono">#${escapeHtml(row.id_registro)}</span></div>
          <div class="detail-kv-item"><span class="detail-kv-label">Ejecutado por</span><span class="detail-kv-val">${escapeHtml(formatActor(row.usuario_bd))}</span></div>
          <div class="detail-kv-item"><span class="detail-kv-label">Fecha y Hora</span><span class="detail-kv-val mono">${fmtDateTime(row.fecha_hora)}</span></div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Comparativo de Campos</h3>
          </div>
          <div class="table-responsive">
            <table class="data-table diff-table">
              <thead>
                <tr>
                  <th>Campo</th>
                  <th>Valor Anterior</th>
                  <th>Valor Nuevo</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `,
      footerHtml: `<button id="diff-close" type="button" class="btn btn-secondary lg-interactive">Cerrar</button>`,
    });

    footerEl.querySelector("#diff-close").addEventListener("click", closeModal);
  }

  [el.tabla, el.accion, el.desde, el.hasta, el.limit].forEach((ctrl) =>
    ctrl.addEventListener("change", () => loadBitacora(1))
  );
  el.idreg.addEventListener("input", debounce(() => loadBitacora(1), 300));
  el.refreshBtn.addEventListener("click", () => loadBitacora(state.page));

  el.clear.addEventListener("click", () => {
    el.tabla.value = "";
    el.accion.value = "";
    el.idreg.value = "";
    el.desde.value = "";
    el.hasta.value = "";
    loadBitacora(1);
  });

  el.autoRefresh.addEventListener("change", () => {
    if (state.timerId) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
    if (el.autoRefresh.checked) {
      state.timerId = window.setInterval(() => loadBitacora(state.page, { quiet: true }), 5000);
    }
  });

  await loadBitacora(1);

  return () => {
    if (state.timerId) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
  };
}
