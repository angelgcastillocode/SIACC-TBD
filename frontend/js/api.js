/**
 * Cliente HTTP centralizado para SIACC.
 * - Gestiona peticiones JSON, encabezados de perfil activo y manejo de errores.
 * - Presenta notificaciones flotantes Liquid Glass con lenguaje claro de negocio.
 */

const TOAST_ICONS = {
  ok: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
  error: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
  info: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`,
};

export class ApiClientError extends Error {
  constructor(mensaje, status = 0, data = null) {
    super(mensaje);
    this.name = "ApiClientError";
    this.status = status;
    this.data = data;
  }
}

// ---------------------------------------------------------------------------
// Perfil activo (enviado en cabecera X-SIACC-Role en cada petición)
// ---------------------------------------------------------------------------
export const ROLE_HEADER = "X-SIACC-Role";
const ROLE_STORAGE_KEY = "siacc.role";
const DEFAULT_ROLE = "admin";

export const ROLES = {
  consulta: {
    label: "Lector / Consulta",
    allowed: ["Consultas"],
    denied: ["Altas", "Ediciones", "Bajas", "Bitácora"],
    summary: "Solo lectura y exploración de catálogos y directorio.",
    tone: "slate",
  },
  operador: {
    label: "Operador / Capturista",
    allowed: ["Consultas", "Altas", "Ediciones"],
    denied: ["Bajas", "Bitácora"],
    summary: "Puede consultar, registrar y editar información (sin bajas ni auditoría).",
    tone: "navy",
  },
  admin: {
    label: "Administrador",
    allowed: ["Consultas", "Altas", "Ediciones", "Bajas", "Bitácora"],
    denied: [],
    summary: "Acceso completo: consultas, registros, ediciones, bajas y bitácora.",
    tone: "ok",
  },
};

export function getRole() {
  let stored = null;
  try {
    stored = window.localStorage.getItem(ROLE_STORAGE_KEY);
  } catch {
    // almacenamiento no disponible
  }
  return ROLES[stored] ? stored : DEFAULT_ROLE;
}

export function setRole(role) {
  if (!ROLES[role]) return;
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // ignorar
  }
}

export function hasPermission(perm, role = getRole()) {
  return Boolean(ROLES[role]?.allowed?.includes(perm));
}

export function canDelete(role = getRole()) {
  return hasPermission("Bajas", role);
}

export function canEdit(role = getRole()) {
  return hasPermission("Ediciones", role) || hasPermission("Alta / edición", role);
}

/**
 * Convierte cualquier traza técnica del servidor en un mensaje natural de negocio.
 */
export function humanizeServerMessage(raw, status = 0) {
  const text = String(raw || "").trim();
  if (!text) {
    return status === 403
      ? "Tu perfil actual no cuenta con permisos para realizar esta acción."
      : "No fue posible completar la solicitud.";
  }

  if (
    status === 403 ||
    /command denied|privilegios de mysql|acceso denegado/i.test(text)
  ) {
    const roleLabel = ROLES[getRole()]?.label || "actual";
    return `El perfil «${roleLabel}» no tiene permisos para ejecutar esta acción.`;
  }

  if (/^error sql|violaci[oó]n de integridad|error de base de datos/i.test(text)) {
    return "No se pudo completar la operación debido a una restricción de datos relacionados.";
  }

  return text
    .replace(/\bsp_[a-z0-9_]+\b/gi, "la operación")
    .replace(/\bALTA_VIALIDAD\b/g, "el registro de vialidad")
    .replace(/\bALTA_ASENTAMIENTO\b/g, "el registro de asentamiento")
    .replace(/\bid_tipo_vialidad\b/g, "ID de vialidad")
    .replace(/\btipo_de_vialidad\b/g, "el catálogo de vialidades")
    .replace(/\bdescripcion_vialidad\b/g, "descripción de vialidad")
    .replace(/\bid_asentamiento\b/g, "ID de asentamiento")
    .replace(/\bnombre_asentamiento\b/g, "nombre del asentamiento")
    .replace(/\bClave_Entidad\b/g, "clave de entidad")
    .replace(/\bid_actividad\b/g, "código de actividad")
    .replace(/\bid_establecimiento\b/g, "ID de establecimiento")
    .replace(/\bid_direccion\b/g, "ID de dirección")
    .replace(/\bid_detalle\b/g, "ID de vialidad");
}

export function showToast({ tipo = "info", titulo = "SIACC", mensaje = "", duracion = 4800 }) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast lg-toast lg-floating lg-refract toast-${tipo}`;
  toast.setAttribute("role", tipo === "error" ? "alert" : "status");

  const iconHtml = TOAST_ICONS[tipo] || TOAST_ICONS.info;

  const body = document.createElement("div");
  body.className = "toast-body";

  const titleEl = document.createElement("div");
  titleEl.className = "toast-title";
  titleEl.textContent = titulo;

  const msgEl = document.createElement("div");
  msgEl.className = "toast-message";
  msgEl.textContent = mensaje;

  body.append(titleEl, msgEl);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "btn-icon btn-xs";
  closeBtn.setAttribute("aria-label", "Cerrar notificación");
  closeBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

  const removeToast = () => {
    if (toast.parentNode) toast.remove();
  };
  closeBtn.addEventListener("click", removeToast);

  toast.insertAdjacentHTML("beforeend", iconHtml);
  toast.append(body, closeBtn);
  container.appendChild(toast);

  while (container.children.length > 4) {
    container.firstElementChild.remove();
  }

  if (duracion > 0) {
    window.setTimeout(removeToast, duracion);
  }
}

export function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val === undefined || val === null) continue;
    const str = String(val).trim();
    if (str === "") continue;
    sp.set(key, str);
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Ejecuta una petición contra la API (`/api/...`).
 */
export async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    params = null,
    body = undefined,
    notifyOnSuccess,
    silentError = false,
    spLabel = "",
  } = options;

  const upperMethod = method.toUpperCase();
  const isMutation = upperMethod !== "GET" && upperMethod !== "HEAD";
  const shouldNotifySuccess = notifyOnSuccess ?? isMutation;
  const url = `${path}${params ? buildQuery(params) : ""}`;

  const fetchOpts = {
    method: upperMethod,
    headers: { Accept: "application/json", [ROLE_HEADER]: getRole() },
  };
  if (body !== undefined) {
    fetchOpts.headers["Content-Type"] = "application/json";
    fetchOpts.body = JSON.stringify(body);
  }

  let response;
  let payload = null;

  try {
    response = await fetch(url, fetchOpts);
  } catch {
    const msg = "No se pudo conectar con el servidor. Verifica que el servicio esté activo.";
    if (!silentError) {
      showToast({ tipo: "error", titulo: "Sin conexión", mensaje: msg, duracion: 6500 });
    }
    throw new ApiClientError(msg, 0, null);
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!payload || typeof payload !== "object") {
    const fallback = "El servidor devolvió una respuesta inesperada. Intenta nuevamente.";
    if (!silentError) {
      showToast({ tipo: "error", titulo: "Respuesta no válida", mensaje: fallback });
    }
    throw new ApiClientError(fallback, response.status, null);
  }

  if (!response.ok || payload.ok === false) {
    const cleanErr = humanizeServerMessage(payload.mensaje, response.status);
    if (!silentError) {
      const denied = response.status === 403;
      showToast({
        tipo: "error",
        titulo: denied ? "Permiso insuficiente" : spLabel || "Operación no completada",
        mensaje: cleanErr,
        duracion: 6800,
      });
    }
    throw new ApiClientError(cleanErr, response.status, payload.data ?? null);
  }

  const cleanOk = humanizeServerMessage(payload.mensaje || "Cambios aplicados correctamente.", response.status);
  payload.mensaje = cleanOk;

  if (shouldNotifySuccess) {
    showToast({
      tipo: "ok",
      titulo: spLabel || "Operación exitosa",
      mensaje: cleanOk,
    });
  }

  return payload;
}

export const api = {
  get: (path, params, opts = {}) => apiRequest(path, { ...opts, method: "GET", params }),
  post: (path, body, opts = {}) => apiRequest(path, { ...opts, method: "POST", body }),
  put: (path, body, opts = {}) => apiRequest(path, { ...opts, method: "PUT", body }),
  delete: (path, opts = {}) => apiRequest(path, { ...opts, method: "DELETE" }),
};
