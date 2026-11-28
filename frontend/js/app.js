/**
 * Orquestador SPA principal de SIACC.
 * - Navega entre los 4 módulos operativos y la Bitácora de Auditoría.
 * - Controla el único botón toggle del sidebar (>= 1024px escritorio / < 1024px drawer móvil).
 * - Administra el perfil activo, el estado del servicio y el modo visual Liquid Glass (Light / Dark).
 */
import { ROLES, api, getRole, setRole } from "./api.js";
import { renderBitacora } from "./bitacora.js";
import { renderModulo1 } from "./modulo1.js";
import { renderModulo2 } from "./modulo2.js";
import { renderModulo3 } from "./modulo3.js";
import { renderModulo4 } from "./modulo4.js";
import { escapeHtml, renderLoading } from "./ui.js";

const ROUTES = {
  modulo1: {
    kicker: "Módulo 1 · Territorio",
    title: "Geografía y Territorio",
    render: renderModulo1,
  },
  modulo2: {
    kicker: "Módulo 2 · Infraestructura",
    title: "Infraestructura Urbana",
    render: renderModulo2,
  },
  modulo3: {
    kicker: "Módulo 3 · Clasificación",
    title: "Clasificación Económica",
    render: renderModulo3,
  },
  modulo4: {
    kicker: "Módulo 4 · Directorio",
    title: "Establecimientos Comerciales",
    render: renderModulo4,
  },
  bitacora: {
    kicker: "Control y Supervisión",
    title: "Bitácora de Auditoría",
    render: renderBitacora,
  },
};

const MOBILE_MEDIA = window.matchMedia("(max-width: 1023px)");

let activeRoute = null;
let currentCleanup = null;

function isMobileViewport() {
  return MOBILE_MEDIA.matches;
}

function initTheme() {
  document.documentElement.setAttribute("data-lg-theme", "dark");
}

function syncSidebarAria() {
  const appShell = document.querySelector(".app-shell");
  const sidebar = document.getElementById("sidebar");
  const toggleBtn = document.getElementById("sidebar-open-btn");
  if (!sidebar || !toggleBtn) return;

  const expanded = isMobileViewport()
    ? sidebar.classList.contains("is-open")
    : !appShell?.classList.contains("sidebar-collapsed");
  toggleBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
  toggleBtn.setAttribute(
    "aria-label",
    expanded ? "Ocultar menú de navegación" : "Mostrar menú de navegación"
  );
}

function setSidebarState(open) {
  const appShell = document.querySelector(".app-shell");
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  if (!sidebar || !overlay) return;

  if (isMobileViewport()) {
    sidebar.classList.toggle("is-open", open);
    overlay.hidden = !open;
  } else {
    appShell?.classList.toggle("sidebar-collapsed", !open);
    sidebar.classList.remove("is-open");
    overlay.hidden = true;
  }
  syncSidebarAria();
}

function toggleSidebar() {
  const appShell = document.querySelector(".app-shell");
  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;

  if (isMobileViewport()) {
    setSidebarState(!sidebar.classList.contains("is-open"));
  } else {
    const isCollapsed = Boolean(appShell?.classList.contains("sidebar-collapsed"));
    setSidebarState(isCollapsed);
  }
}

function closeSidebar({ onlyMobile = false } = {}) {
  if (onlyMobile && !isMobileViewport()) return;
  setSidebarState(false);
}

/** Actualiza el selector compacto de perfil y su tooltip discreto de permisos. */
function renderRoleIndicator() {
  const role = getRole();
  const meta = ROLES[role];
  const select = document.getElementById("role-select");
  const roleSwitch = document.getElementById("role-switch");
  const tooltip = document.getElementById("role-tooltip");

  if (select && select.value !== role) {
    select.value = role;
  }

  const allowedText = meta.allowed.join(", ");
  if (roleSwitch) {
    roleSwitch.title = `${meta.label} — Permisos: ${allowedText}`;
  }

  if (tooltip) {
    tooltip.innerHTML = `
      <strong style="display:block; margin-bottom:2px;">${escapeHtml(meta.label)}</strong>
      <div style="color: var(--lg-text-muted);">${escapeHtml(meta.summary)}</div>
      <div style="margin-top:6px; font-size:0.74rem;">
        <strong>Habilitado:</strong> ${escapeHtml(allowedText)}
      </div>
    `;
  }
}

async function onRoleChange(role) {
  setRole(role);
  renderRoleIndicator();
  checkHealth();
  navigate(activeRoute || "modulo1", { updateHash: false });
}

async function checkHealth() {
  const pill = document.getElementById("health-pill");
  const text = document.getElementById("health-text");
  if (!pill || !text) return;

  pill.className = "health-pill lg-pill health-checking";
  text.textContent = "Verificando...";

  try {
    const res = await api.get("/api/health", null, { silentError: true });
    if (res.ok && res.data?.db) {
      pill.className = "health-pill lg-pill health-ok";
      text.textContent = "Sistema en línea";
    } else {
      pill.className = "health-pill lg-pill health-error";
      text.textContent = "Servicio intermitente";
    }
  } catch {
    pill.className = "health-pill lg-pill health-error";
    text.textContent = "Sin conexión";
  }
}

async function navigate(routeName, { updateHash = true } = {}) {
  const key = ROUTES[routeName] ? routeName : "modulo1";
  const route = ROUTES[key];
  activeRoute = key;

  if (updateHash && window.location.hash !== `#${key}`) {
    window.history.replaceState(null, "", `#${key}`);
  }

  document.querySelectorAll(".nav-item[data-route]").forEach((btn) => {
    const isCurrent = btn.dataset.route === key;
    btn.classList.toggle("active", isCurrent);
    if (isCurrent) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });

  document.getElementById("view-kicker").textContent = route.kicker;
  document.getElementById("view-title").textContent = route.title;
  closeSidebar({ onlyMobile: true });

  if (typeof currentCleanup === "function") {
    try {
      currentCleanup();
    } catch {
      // ignorar
    }
    currentCleanup = null;
  }

  const main = document.getElementById("main-content");
  main.innerHTML = renderLoading(`Cargando ${route.title}...`);

  try {
    const cleanup = await route.render(main, {
      onNavigate: (target) => navigate(target),
    });
    if (typeof cleanup === "function") {
      currentCleanup = cleanup;
    }
  } catch (err) {
    main.innerHTML = `
      <div class="inline-alert inline-alert-error" role="alert">
        <div class="inline-alert-body">
          <div class="inline-alert-title">No se pudo mostrar la sección</div>
          <div>${escapeHtml(err?.message || "Ocurrió un inconveniente al cargar la vista.")}</div>
        </div>
      </div>
    `;
  }
}

function init() {
  initTheme();

  document.querySelectorAll(".nav-item[data-route]").forEach((btn) => {
    btn.addEventListener("click", () => navigate(btn.dataset.route));
  });

  document.getElementById("quick-bitacora-btn")?.addEventListener("click", () => navigate("bitacora"));

  // Único control toggle del sidebar (escritorio >= 1024px y móvil < 1024px)
  document.getElementById("sidebar-open-btn")?.addEventListener("click", () => toggleSidebar());
  document.getElementById("sidebar-overlay")?.addEventListener("click", () => closeSidebar({ onlyMobile: true }));
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && isMobileViewport()) {
      closeSidebar({ onlyMobile: true });
    }
  });
  MOBILE_MEDIA.addEventListener?.("change", () => {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    if (!isMobileViewport() && sidebar && overlay) {
      sidebar.classList.remove("is-open");
      overlay.hidden = true;
    }
    syncSidebarAria();
  });
  syncSidebarAria();

  document.getElementById("role-select")?.addEventListener("change", (ev) => onRoleChange(ev.target.value));
  renderRoleIndicator();

  document.getElementById("health-refresh-btn")?.addEventListener("click", checkHealth);
  checkHealth();
  window.setInterval(checkHealth, 30000);

  window.addEventListener("hashchange", () => {
    const next = window.location.hash.replace(/^#/, "");
    if (ROUTES[next] && next !== activeRoute) {
      navigate(next, { updateHash: false });
    }
  });

  const initialRoute = window.location.hash.replace(/^#/, "");
  navigate(ROUTES[initialRoute] ? initialRoute : "modulo1", { updateHash: true });
}

document.addEventListener("DOMContentLoaded", init);
