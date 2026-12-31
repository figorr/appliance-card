import "./appliance-card-editor.js";
import {
  BOTON_HIGHLIGHT_MS,
  CARD_TAG,
  CARD_VERSION,
  DURATION_STEP,
  EDITOR_TAG,
  ENERGY_METRICS,
  ERROR_TIMEOUT_MS,
  PENDING_TIMEOUT_MS,
  PRESET_META,
  PRESETS,
  SAVED_NOTE_MS,
  SECTION_KEYS,
  SECTIONS_STORAGE_PREFIX,
  UNAVAILABLE_STATES,
} from "./constants.js";
import { resolveConfig } from "./config.js";
import {
  escapeHtml,
  formatClockFromDate,
  formatCountdown,
  formatDurationLong,
  formatNumber,
  isSameLocalDay,
  toFinite,
} from "./format.js";
import {
  buildViewModel,
  clamp01,
  draftFromRows,
  draftSeconds,
  durationSeconds,
  heroInfo,
  isUnavailable,
  normalizeDraftValue,
  scheduleSegment,
  timerInfo,
} from "./logic.js";
import { CARD_CSS } from "./styles.js";
import { resolveLanguage, t } from "./translations.js";

const esc = escapeHtml;

const GAUGE_SIZE = 172;
const GAUGE_CENTER = GAUGE_SIZE / 2;
const GAUGE_RADIUS = 70;
const GAUGE_CIRCUMFERENCE = 2 * Math.PI * GAUGE_RADIUS;
/** Texto del temporizador cuando no hay ninguna cuenta atrás en marcha. */
const IDLE_TIMER_TEXT = "0h 00m";

const STATUS_META = {
  running: { tone: "green", key: "status_running" },
  scheduled: { tone: "violet", key: "status_scheduled" },
  paused: { tone: "amber", key: "status_paused" },
  off: { tone: "grey", key: "status_off" },
  unavailable: { tone: "red", key: "status_unavailable" },
};

/** Overrides en tiempo de ejecución del estado plegado (null = usar preferencia/configuración). */
function emptySectionState() {
  return Object.fromEntries(SECTION_KEYS.map((key) => [key, null]));
}

function hasEditableParts(row) {
  return ["min", "seg"].some((part) => {
    const info = row[part];
    return Boolean(info && info.available && info.value !== null);
  });
}

function cssEscape(value) {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }
  return String(value).replace(/["\\]/g, "\\$&");
}

class ApplianceCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._renderedSignature = null;

    this._pending = {};
    this._busy = null;
    this._error = null;
    this._errorTimer = null;
    this._savedNote = false;
    this._savedTimer = null;
    this._botonFlash = false;
    this._botonTimer = null;
    this._ticker = null;

    // Collapsible sections: runtime overrides + remembered per-user state
    this._configured = false;
    this._sectionOpen = emptySectionState();
    this._sectionPrefs = null;
    this._prefsKey = null;
    this._prefsLoaded = false;
    this._prefsLoading = false;
    this._prefsToken = 0;
    this._prefsCleared = {};
    this._onLocationChanged = () => this._handleLocationChange();

    // Duration editor overlay state
    this._editing = false;
    this._saving = false;
    this._editError = null;
    this._editRows = null;
    this._draft = {};

    this.shadowRoot.addEventListener("click", (e) => this._handleClick(e));
    this.shadowRoot.addEventListener("input", (e) => this._handleInput(e));
    this.shadowRoot.addEventListener("change", (e) => this._handleChange(e));
    this.shadowRoot.addEventListener("keydown", (e) => this._handleKeydown(e));
  }

  /* ---------------------------------------------------------------------- */
  /* Lifecycle                                                              */
  /* ---------------------------------------------------------------------- */

  connectedCallback() {
    if (!this._ticker) {
      this._ticker = setInterval(() => this._tick(), 1000);
    }
    window.addEventListener("location-changed", this._onLocationChanged);
    // Si la tarjeta se reutiliza en otra vista, su clave recordada cambia.
    if (this._hass && this._prefsKey !== this._storageKey()) {
      this._sectionOpen = emptySectionState();
      this._initSectionPrefs();
      this._renderedSignature = null;
    }
    this._renderIfChanged();
  }

  disconnectedCallback() {
    window.removeEventListener("location-changed", this._onLocationChanged);
    if (this._ticker) {
      clearInterval(this._ticker);
      this._ticker = null;
    }
    if (this._errorTimer) {
      clearTimeout(this._errorTimer);
      this._errorTimer = null;
    }
    if (this._savedTimer) {
      clearTimeout(this._savedTimer);
      this._savedTimer = null;
    }
    if (this._botonTimer) {
      clearTimeout(this._botonTimer);
      this._botonTimer = null;
    }
    this._clearAllPending();
    this._error = null;
    this._savedNote = false;
    this._botonFlash = false;
    this._busy = null;
    this._editing = false;
    this._saving = false;
    this._editError = null;
    this._editRows = null;
    this._draft = {};
  }

  static async getConfigElement() {
    await customElements.whenDefined(EDITOR_TAG);
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig() {
    return { preset: "lavadora" };
  }

  setConfig(config) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("Invalid configuration");
    }
    if (
      config.preset !== undefined &&
      config.preset !== null &&
      !PRESETS.includes(String(config.preset).trim().toLowerCase())
    ) {
      throw new Error(
        `Invalid preset "${config.preset}". Use one of: ${PRESETS.join(", ")}.`
      );
    }
    if (
      config.entities !== undefined &&
      config.entities !== null &&
      (typeof config.entities !== "object" || Array.isArray(config.entities))
    ) {
      throw new Error("'entities' must be an object mapping roles to entity IDs.");
    }

    const previous = this._config || {};
    const next = JSON.parse(JSON.stringify(config));
    const cleared = [];
    if (this._configured) {
      for (const key of SECTION_KEYS) {
        const flag = `${key}_collapsed`;
        if ((previous[flag] === true) !== (next[flag] === true)) cleared.push(key);
      }
    }
    this._config = next;
    this._configured = true;
    this._renderedSignature = null;
    this._editing = false;
    this._saving = false;
    this._editError = null;
    this._editRows = null;
    this._draft = {};
    this._sectionOpen = emptySectionState();
    this._initSectionPrefs(cleared);
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._reconcilePending();
    this._ensureSectionPrefs();
    // While the duration editor is open the card keeps its DOM untouched so
    // typing / focus is never lost; closing the overlay renders fresh data.
    if (this._editing) return;
    this._renderIfChanged();
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    const resolved = resolveConfig(this._config);
    const e = resolved.entities;
    let size = 6;
    const add = (key, visible) => {
      if (visible) size += this._isSectionOpen(key) ? 2 : 1;
    };
    add("programs", resolved.show_programs);
    add("controls", resolved.show_controls && Boolean(e.power || e.boton));
    add(
      "schedule",
      resolved.show_schedule &&
        Boolean(e.auto_hoy || e.auto_manana || e.auto_horas || e.hora)
    );
    add(
      "energy",
      resolved.show_energy &&
        Boolean(e.potencia || e.consumo_hoy || e.consumo_mes || e.ciclos_mes)
    );
    return size;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  /* ---------------------------------------------------------------------- */
  /* Helpers                                                                */
  /* ---------------------------------------------------------------------- */

  _resolved() {
    return resolveConfig(this._config);
  }

  _lang(resolved) {
    return resolveLanguage(this._hass, (resolved || this._resolved()).language);
  }

  _state(entityId) {
    return entityId ? this._hass?.states?.[entityId] || null : null;
  }

  _moreInfoAttrs(entityId) {
    if (!this._state(entityId)) return " disabled";
    return ` data-action="more-info" data-entity="${esc(entityId)}"`;
  }

  _openMoreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId },
        bubbles: true,
        composed: true,
      })
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Collapsible sections + remembered state                                */
  /* ---------------------------------------------------------------------- */

  /**
   * ¿Está desplegada una sección? Prioridad: override en tiempo de ejecución
   * (último clic) → preferencia recordada del usuario → `<sección>_collapsed`
   * de la configuración → desplegada.
   */
  _isSectionOpen(key) {
    const override = this._sectionOpen[key];
    if (override !== null && override !== undefined) return override;
    const stored = this._sectionPrefs?.[key];
    if (typeof stored === "boolean") return stored;
    return this._config[`${key}_collapsed`] !== true;
  }

  /** Ruta de la vista actual (dashboard/vista), sin barras finales. */
  _viewKey() {
    try {
      const path = window.location?.pathname || "";
      return path.replace(/\/+$/, "") || "/";
    } catch {
      return "";
    }
  }

  /**
   * Clave de datos de usuario / localStorage. Si no se indica `storage_key`,
   * cada tarjeta usa una clave propia derivada de su preset, su entidad
   * principal y la ruta de la vista actual: así la misma tarjeta en dos vistas
   * distintas recuerda estados independientes. Un `storage_key` explícito
   * comparte estado entre las tarjetas que usen la misma clave.
   */
  _storageKey() {
    const raw =
      typeof this._config.storage_key === "string"
        ? this._config.storage_key.trim()
        : "";
    if (raw) return `${SECTIONS_STORAGE_PREFIX}:${raw}`;
    const resolved = this._resolved();
    const anchor =
      resolved.entities.power ||
      resolved.entities.programa ||
      resolved.entities.timer ||
      resolved.title ||
      "default";
    const view = this._viewKey();
    return `${SECTIONS_STORAGE_PREFIX}:${resolved.preset}:${anchor}${view ? `:${view}` : ""}`;
  }

  /** Al cambiar de vista (navegación SPA) recalcula la clave si es necesario. */
  _handleLocationChange() {
    if (!this._hass) return;
    if (this._prefsKey === this._storageKey()) return;
    this._sectionOpen = emptySectionState();
    this._initSectionPrefs();
    this._renderedSignature = null;
    this._renderIfChanged();
  }

  /** Deja solo secciones conocidas con valores booleanos; desenvuelve `{ value }`. */
  _normalizeSectionPrefs(raw) {
    let source = raw;
    if (
      source &&
      typeof source === "object" &&
      !Array.isArray(source) &&
      "value" in source
    ) {
      source = source.value;
    }
    if (!source || typeof source !== "object" || Array.isArray(source)) {
      return null;
    }
    const out = {};
    let count = 0;
    for (const key of SECTION_KEYS) {
      if (typeof source[key] === "boolean") {
        out[key] = source[key];
        count += 1;
      }
    }
    return count ? out : null;
  }

  _readLocalPrefs(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? this._normalizeSectionPrefs(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  _writeLocalPrefs(key, prefs) {
    try {
      if (prefs) window.localStorage.setItem(key, JSON.stringify(prefs));
      else window.localStorage.removeItem(key);
    } catch {
      /* almacenamiento no disponible (modo privado, webviews, ...) */
    }
  }

  /** Guarda en local al instante y replica en el perfil de Home Assistant del usuario. */
  _pushUserData(key, prefs) {
    this._writeLocalPrefs(key, prefs);
    const hass = this._hass;
    if (!hass || typeof hass.callWS !== "function") return;
    Promise.resolve()
      .then(() =>
        hass.callWS({ type: "frontend/set_user_data", key, value: prefs })
      )
      .catch((err) => {
        console.warn("Appliance Card: could not save section state", err);
      });
  }

  /**
   * Sincroniza la clave recordada con la configuración actual. Si cambia
   * `<sección>_collapsed`, se descarta solo la preferencia recordada de esa
   * sección para que el nuevo valor por defecto se aplique de inmediato.
   */
  _initSectionPrefs(cleared = []) {
    const key = this._storageKey();
    if (this._prefsKey !== key) {
      this._prefsKey = key;
      this._prefsLoaded = false;
      this._prefsLoading = false;
      this._prefsToken += 1;
      this._prefsCleared = {};
      this._sectionPrefs = this._readLocalPrefs(key);
    }
    let changed = false;
    for (const section of cleared) {
      this._prefsCleared[section] = true;
      if (this._sectionPrefs && section in this._sectionPrefs) {
        delete this._sectionPrefs[section];
        changed = true;
      }
    }
    if (changed) {
      if (!Object.keys(this._sectionPrefs).length) this._sectionPrefs = null;
      this._pushUserData(key, this._sectionPrefs);
    }
  }

  /**
   * Carga el estado recordado una vez por clave: primero la caché local
   * (ya aplicada en setConfig) y después el perfil de Home Assistant
   * (`frontend/get_user_data`), para que siga al usuario entre dispositivos.
   */
  _ensureSectionPrefs() {
    const hass = this._hass;
    if (!hass) return;
    const key = this._storageKey();
    if (this._prefsKey !== key) this._initSectionPrefs();
    if (this._prefsLoaded || this._prefsLoading) return;
    if (typeof hass.callWS !== "function") {
      this._prefsLoaded = true;
      return;
    }
    this._prefsLoading = true;
    const token = ++this._prefsToken;
    Promise.resolve()
      .then(() => hass.callWS({ type: "frontend/get_user_data", key }))
      .then((response) => {
        if (this._prefsKey !== key || this._prefsToken !== token) return;
        this._prefsLoading = false;
        this._prefsLoaded = true;
        const serverPrefs = this._normalizeSectionPrefs(response);
        if (serverPrefs) {
          const rawJson = JSON.stringify(serverPrefs);
          for (const section of Object.keys(this._prefsCleared)) {
            delete serverPrefs[section];
          }
          const normalized = Object.keys(serverPrefs).length
            ? serverPrefs
            : null;
          if (JSON.stringify(normalized) !== JSON.stringify(this._sectionPrefs)) {
            this._sectionPrefs = normalized;
            this._writeLocalPrefs(key, normalized);
          }
          // Si la configuración descartó alguna sección, mantenemos el perfil al día.
          if (normalized === null || JSON.stringify(normalized) !== rawJson) {
            this._pushUserData(key, normalized);
          }
        } else if (this._sectionPrefs) {
          // Primer uso en este perfil: sembramos el perfil con la caché local.
          this._pushUserData(key, this._sectionPrefs);
        }
        this._renderIfChanged();
      })
      .catch((err) => {
        if (this._prefsKey !== key || this._prefsToken !== token) return;
        this._prefsLoading = false;
        this._prefsLoaded = true;
        console.warn("Appliance Card: could not load section state", err);
        this._renderIfChanged();
      });
  }

  /** Mapa efectivo desplegada/plegada de todas las secciones, listo para persistir. */
  _effectiveSectionPrefs() {
    const out = {};
    for (const key of SECTION_KEYS) out[key] = this._isSectionOpen(key);
    return out;
  }

  _toggleSection(key) {
    if (!SECTION_KEYS.includes(key)) return;
    if (this._prefsKey !== this._storageKey()) this._initSectionPrefs();
    this._sectionOpen[key] = !this._isSectionOpen(key);
    const prefs = this._effectiveSectionPrefs();
    this._sectionPrefs = prefs;
    // Un clic explícito gana frente a una lectura del perfil aún en curso.
    this._prefsToken += 1;
    this._prefsLoading = false;
    this._prefsLoaded = true;
    this._pushUserData(this._prefsKey || this._storageKey(), prefs);
    this._render();
    const btn = this.shadowRoot.querySelector(
      `.section-btn[data-section="${cssEscape(key)}"]`
    );
    if (btn) btn.focus({ preventScroll: true });
  }

  /** Píldora informativa que se muestra en la cabecera de una sección plegada. */
  _countChip(tone, icon, text) {
    return `<span class="count-chip ${tone}"><ha-icon icon="${esc(icon)}"></ha-icon><span class="count-chip-text">${esc(text)}</span></span>`;
  }

  /**
   * Cabecera plegable: título a la izquierda; a la derecha, en este orden, la
   * píldora de resumen (solo plegada), acciones extra (p. ej. Editar) y el
   * botón chevron, con el mismo diseño que Ecowater Card / Air Purifier Card.
   * Toda la fila es pulsable (data-action en el contenedor); el botón interno
   * aporta foco por teclado y aria-expanded.
   */
  _sectionHeadHTML(key, title, lang, { summary = "", extra = "" } = {}) {
    const open = this._isSectionOpen(key);
    const label = t(lang, open ? "section_hide" : "section_show", {
      name: title,
    });
    return `<div class="section-head" data-action="toggle-section" data-section="${esc(key)}">
      <span class="section-title">${esc(title)}</span>
      <span class="section-actions">
        ${summary}
        ${extra}
        <button type="button" class="section-btn" data-section="${esc(key)}" aria-expanded="${open}" title="${esc(label)}" aria-label="${esc(label)}"><ha-icon icon="${open ? "mdi:chevron-up" : "mdi:chevron-down"}"></ha-icon></button>
      </span>
    </div>`;
  }

  _programsSummaryChip(view) {
    if (!view.program) return "";
    const dur =
      view.currentDuration !== null
        ? ` · ${formatDurationLong(view.currentDuration)}`
        : "";
    return this._countChip(
      "tone-accent",
      "mdi:tune-variant",
      `${view.program}${dur}`
    );
  }

  _controlsSummaryChip(view, resolved, lang) {
    const e = resolved.entities;
    if (e.power) {
      const pending = this._pending.power;
      if (pending) {
        return this._countChip(
          "tone-amber",
          "mdi:power-plug",
          t(lang, pending.value ? "plug_turning_on" : "plug_turning_off")
        );
      }
      if (!view.power.available) {
        return view.power.unavailable
          ? this._countChip("tone-red", "mdi:power-plug", t(lang, "state_unavailable"))
          : this._countChip("tone-grey", "mdi:power-plug", t(lang, "plug_off"));
      }
      if (!view.power.on) {
        return this._countChip("tone-grey", "mdi:power-plug", t(lang, "plug_off"));
      }
      let text = t(lang, "plug_on");
      if (e.potencia) {
        const pSt = this._state(e.potencia);
        if (pSt && !isUnavailable(pSt)) {
          const watts = toFinite(pSt.state);
          if (watts !== null) {
            const unit = pSt.attributes?.unit_of_measurement || "W";
            text += ` · ${formatNumber(watts, lang)} ${unit}`;
          }
        }
      }
      return this._countChip("tone-green", "mdi:power-plug", text);
    }
    if (e.boton) {
      const st = this._state(e.boton);
      const available = Boolean(st) && !isUnavailable(st);
      if (this._botonFlash) {
        return this._countChip(
          "tone-accent",
          "mdi:gesture-tap-button",
          t(lang, "boton_pressing")
        );
      }
      if (!available) {
        return this._countChip(
          "tone-red",
          "mdi:gesture-tap-button",
          t(lang, "state_unavailable")
        );
      }
      return this._countChip(
        "tone-accent",
        "mdi:gesture-tap-button",
        t(lang, "boton")
      );
    }
    return "";
  }

  _scheduleSummaryChip(view, lang) {
    const tFn = (key, vars) => t(lang, key, vars);
    const now = Date.now();
    const text = view.activeSchedules
      .map((item) => scheduleSegment(item, view, now, tFn))
      .filter(Boolean)
      .join(" · ");
    if (!text) {
      return this._countChip(
        "tone-grey",
        "mdi:calendar-clock",
        t(lang, "schedule_none")
      );
    }
    return this._countChip("tone-violet", "mdi:calendar-clock", text);
  }

  _energySummaryChip(resolved, lang) {
    const e = resolved.entities;
    // Prioriza el consumo de hoy (dato más representativo) frente a la potencia.
    const order = ["consumo_hoy", "consumo_mes", "potencia", "ciclos_mes"];
    for (const key of order) {
      const def = ENERGY_METRICS.find((item) => item.key === key);
      const entity = def ? e[def.key] : "";
      if (!entity) continue;
      const st = this._state(entity);
      if (!st || UNAVAILABLE_STATES.has(st.state)) continue;
      const num = toFinite(st.state);
      if (num === null) continue;
      const digits =
        def.digits === "auto" ? {} : { digits: def.digits, minDigits: def.digits };
      const formatted = formatNumber(num, lang, digits);
      const unit = st.attributes?.unit_of_measurement ?? def.fallbackUnit ?? "";
      return this._countChip(
        "tone-cyan",
        "mdi:flash",
        `${t(lang, def.labelKey)} · ${formatted}${unit ? ` ${unit}` : ""}`
      );
    }
    return this._countChip("tone-grey", "mdi:flash", "—");
  }

  /* ---------------------------------------------------------------------- */
  /* Optimistic pending values, errors and flash states                     */
  /* ---------------------------------------------------------------------- */

  _reconcilePending() {
    for (const key of Object.keys(this._pending)) {
      const pending = this._pending[key];
      const st = this._state(pending.entityId);
      if (!st) continue;
      let matches;
      if (typeof pending.value === "boolean") {
        matches = (st.state === "on") === pending.value;
      } else if (typeof pending.value === "number") {
        const current = toFinite(st.state);
        matches = current !== null && Math.abs(current - pending.value) < 1e-6;
      } else {
        matches = st.state === pending.value;
      }
      if (matches) {
        clearTimeout(pending.timer);
        delete this._pending[key];
      }
    }
  }

  _setPending(key, entityId, value) {
    if (this._pending[key]) clearTimeout(this._pending[key].timer);
    const timer = setTimeout(() => {
      if (!this._pending[key]) return;
      delete this._pending[key];
      this._renderIfChanged();
    }, PENDING_TIMEOUT_MS);
    this._pending[key] = { entityId, value, timer };
  }

  _clearPending(key) {
    if (!this._pending[key]) return;
    clearTimeout(this._pending[key].timer);
    delete this._pending[key];
  }

  _clearAllPending() {
    for (const key of Object.keys(this._pending)) {
      clearTimeout(this._pending[key].timer);
      delete this._pending[key];
    }
  }

  _showError(err) {
    this._error = err?.message || String(err || "Error");
    if (this._errorTimer) clearTimeout(this._errorTimer);
    this._errorTimer = setTimeout(() => {
      this._errorTimer = null;
      this._error = null;
      this._renderIfChanged();
    }, ERROR_TIMEOUT_MS);
  }

  _clearError() {
    if (this._errorTimer) {
      clearTimeout(this._errorTimer);
      this._errorTimer = null;
    }
    this._error = null;
  }

  async _run(key, fn) {
    this._busy = key;
    this._clearError();
    this._renderIfChanged();
    try {
      await fn();
    } catch (err) {
      console.error("Appliance Card: action failed", key, err);
      this._clearPending(key);
      this._showError(err);
    } finally {
      this._busy = null;
      this._renderIfChanged();
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Signature & render scheduling                                          */
  /* ---------------------------------------------------------------------- */

  _entitySignature(ids) {
    const out = [];
    for (const key of Object.keys(ids)) {
      const id = ids[key];
      if (!id) {
        out.push([key, 0]);
        continue;
      }
      const st = this._state(id);
      if (!st) {
        out.push([key, null]);
        continue;
      }
      const a = st.attributes || {};
      out.push([
        key,
        st.state,
        a.min,
        a.max,
        a.step,
        a.options,
        a.unit_of_measurement,
        a.duration,
        a.remaining,
        a.finishes_at,
      ]);
    }
    return out;
  }

  _signature() {
    const hass = this._hass;
    if (!hass) return "";
    const resolved = this._resolved();
    const pending = Object.keys(this._pending)
      .sort()
      .map((key) => [key, this._pending[key].value]);
    return JSON.stringify([
      hass.language,
      hass.locale?.language,
      this._config,
      this._busy,
      this._error,
      this._savedNote,
      this._botonFlash,
      this._editing,
      this._saving,
      this._editError,
      this._draft,
      this._sectionOpen,
      this._sectionPrefs,
      this._prefsKey,
      this._prefsLoaded,
      pending,
      this._entitySignature(resolved.entities),
    ]);
  }

  _renderIfChanged() {
    if (!this._hass || this._editing) return;
    if (this._signature() !== this._renderedSignature) this._render();
  }

  _pendingDurationStates(states) {
    let out = states;
    for (const [key, pending] of Object.entries(this._pending)) {
      if (!key.startsWith("duracion:") || typeof pending.value !== "number") continue;
      const st = states[pending.entityId];
      if (!st) continue;
      const current = toFinite(st.state);
      if (current !== null && Math.abs(current - pending.value) < 1e-6) continue;
      if (out === states) out = { ...states };
      out[pending.entityId] = { ...st, state: String(pending.value) };
    }
    return out;
  }

  _render() {
    const hass = this._hass;
    this._renderedSignature = hass ? this._signature() : null;
    const body = hass ? this._cardHTML() : "";
    this.shadowRoot.innerHTML = `<style>${CARD_CSS}</style>${body}`;
    this._ensureSectionPrefs();
  }

  /* ---------------------------------------------------------------------- */
  /* Countdown ticker (updates DOM directly, no re-render)                  */
  /* ---------------------------------------------------------------------- */

  _tick() {
    if (!this._hass || this._editing) return;
    const arc = this.shadowRoot.querySelector("[data-tick-arc]");
    const valueEl = this.shadowRoot.querySelector("[data-tick-value]");
    if (!arc || !valueEl) return;
    const resolved = this._resolved();
    const st = this._state(resolved.entities.timer);
    const info = timerInfo(st, Date.now());
    if (!info.active || info.remaining === null) return;
    const text = formatCountdown(info.remaining);
    if (valueEl.textContent !== text) valueEl.textContent = text;
    valueEl.className = `gauge-value${
      text.length >= 6 ? ` len-${Math.min(text.length, 8)}` : ""
    }`;
    arc.style.strokeDashoffset = String(
      GAUGE_CIRCUMFERENCE * (1 - clamp01(info.progress))
    );
  }

  /* ---------------------------------------------------------------------- */
  /* HTML builders                                                          */
  /* ---------------------------------------------------------------------- */

  _statusMeta(view, lang) {
    const meta = STATUS_META[view.status] || STATUS_META.off;
    return { tone: meta.tone, label: t(lang, meta.key) };
  }

  _notesHTML(lang, view) {
    let html = "";
    if (this._error) {
      html += `<div class="note error" role="alert">
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        <span class="note-text">${esc(t(lang, "action_error"))}</span>
        <button type="button" class="icon-btn" data-action="dismiss-error" title="${esc(t(lang, "edit_close"))}" aria-label="${esc(t(lang, "edit_close"))}"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>`;
    }
    if (this._savedNote) {
      html += `<div class="note ok" role="status">
        <ha-icon icon="mdi:check-circle-outline"></ha-icon>
        <span class="note-text">${esc(t(lang, "durations_saved"))}</span>
      </div>`;
    }
    if (view.configured && view.status === "unavailable") {
      html += `<div class="note warn" role="status">
        <ha-icon icon="mdi:alert-outline"></ha-icon>
        <span class="note-text">${esc(t(lang, "unavailable_note"))}</span>
      </div>`;
    }
    return html;
  }

  _heroHTML(view, lang, now) {
    const hero = heroInfo(view, now);
    const tFn = (key, vars) => t(lang, key, vars);
    const cls = ["gauge-wrap", hero.tone];
    let value = "--";
    let label = t(lang, "hero_waiting");
    let subIcon = "mdi:power-standby";
    let subText = t(lang, "hero_waiting");
    let arcProgress = null;
    let counting = false;

    const segments = () =>
      view.activeSchedules
        .map((item) => scheduleSegment(item, view, now, tFn))
        .filter(Boolean)
        .join(" · ");

    if (hero.kind === "unavailable") {
      label = t(lang, "status_unavailable");
      subIcon = "mdi:alert-circle-outline";
      subText = t(lang, "hero_unavailable");
    } else if (hero.kind === "countdown") {
      value = formatCountdown(hero.seconds);
      label = hero.paused ? t(lang, "hero_paused") : t(lang, "hero_remaining");
      arcProgress = clamp01(hero.progress);
      counting = !hero.paused;
      if (hero.paused) {
        subIcon = "mdi:pause-circle-outline";
        subText = t(lang, "hero_paused_sub");
      } else {
        subIcon = "mdi:timer-outline";
        if (hero.finishAt) {
          const time = formatClockFromDate(hero.finishAt, lang);
          subText = isSameLocalDay(hero.finishAt, new Date(now))
            ? t(lang, "hero_finish_at", { time })
            : t(lang, "hero_finish_tomorrow", { time });
        } else {
          subText = t(lang, "hero_running_untimed");
        }
      }
    } else if (hero.kind === "scheduled-time") {
      value = hero.time;
      label = hero.dayOffset === 1 ? t(lang, "tomorrow") : t(lang, "today");
      subIcon = "mdi:calendar-check-outline";
      subText = segments() || t(lang, "hero_programmed");
    } else if (hero.kind === "scheduled-day") {
      value = t(lang, hero.dayKey);
      label = t(lang, "hero_best_hour");
      subIcon = "mdi:calendar-check-outline";
      subText = segments() || t(lang, "hero_programmed");
    } else if (hero.kind === "zero") {
      value = IDLE_TIMER_TEXT;
      label = t(lang, "hero_remaining");
      if (view.status === "running") {
        subIcon = "mdi:timer-outline";
        subText = t(lang, "hero_running_untimed");
      } else {
        subIcon = "mdi:power-standby";
        subText = t(lang, "hero_waiting");
      }
    }

    const lenClass =
      value.length >= 6 ? ` len-${Math.min(value.length, 8)}` : "";
    const hasArc = arcProgress !== null;
    const offset = hasArc
      ? GAUGE_CIRCUMFERENCE * (1 - arcProgress)
      : GAUGE_CIRCUMFERENCE;

    // El gauge es solo informativo: no abre ninguna entidad.
    return `<section class="hero">
      <div class="${cls.join(" ")}">
        <svg class="gauge" viewBox="0 0 ${GAUGE_SIZE} ${GAUGE_SIZE}" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="acGauge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" class="ga"></stop>
              <stop offset="1" class="gb"></stop>
            </linearGradient>
          </defs>
          <circle class="gauge-track" cx="${GAUGE_CENTER}" cy="${GAUGE_CENTER}" r="${GAUGE_RADIUS}"></circle>
          ${
            hasArc
              ? `<circle class="gauge-arc" cx="${GAUGE_CENTER}" cy="${GAUGE_CENTER}" r="${GAUGE_RADIUS}" data-tick-arc style="stroke-dasharray:${GAUGE_CIRCUMFERENCE.toFixed(2)};stroke-dashoffset:${offset.toFixed(2)}"></circle>`
              : ""
          }
        </svg>
        <span class="gauge-center">
          <span class="gauge-value${lenClass}"${counting ? " data-tick-value" : ""}>${esc(value)}</span>
          <span class="gauge-label">${esc(label)}</span>
        </span>
      </div>
      <div class="hero-sub">
        <ha-icon icon="${subIcon}"></ha-icon>
        <span>${esc(subText)}</span>
      </div>
    </section>`;
  }

  _programsHTML(view, resolved, lang, editing) {
    const rows = view.rows || [];
    const editableRows = rows.filter(hasEditableParts);
    const choices = view.programChoices || [];
    if (!resolved.show_programs) return "";
    if (!choices.length && !rows.length) return "";

    const open = this._isSectionOpen("programs");
    const title = t(lang, "section_program");
    const canEdit =
      open && resolved.show_durations && editableRows.length > 0 && !editing;
    const tFn = (key) => t(lang, key);

    const editPill = canEdit
      ? `<button type="button" class="edit-pill" data-action="open-edit" title="${esc(tFn("edit_durations_title"))}" aria-label="${esc(tFn("edit_durations_title"))}"><ha-icon icon="mdi:pencil-outline"></ha-icon><span>${esc(tFn("edit"))}</span></button>`
      : "";
    const summary = open ? "" : this._programsSummaryChip(view);
    const head = this._sectionHeadHTML("programs", title, lang, {
      summary,
      extra: editPill,
    });
    if (!open) {
      return `<section class="section section-programs collapsed">${head}</section>`;
    }

    let segmentsHtml = "";
    if (choices.length) {
      const pending = this._pending.programa;
      const activeValue = pending ? pending.value : view.program;
      const busy = Boolean(pending);
      const disabled = !view.programAvailable || editing;
      segmentsHtml = `<div class="segmented">${choices
        .map((choice) => {
          const row = rows.find((item) => item.slug === choice.slug) || null;
          const seconds = row ? durationSeconds(row) : null;
          const dur = seconds !== null ? formatDurationLong(seconds) : "—";
          const active = activeValue === choice.value;
          return `<button type="button" class="seg${active ? " active" : ""}${busy && active ? " busy" : ""}" data-action="select-program" data-option="${esc(choice.value)}" aria-pressed="${active}"${disabled ? " disabled" : ""}>
            <span class="seg-name">${esc(choice.value)}</span>
            <span class="seg-dur">${esc(dur)}</span>
          </button>`;
        })
        .join("")}</div>`;
    }

    return `<section class="section section-programs">
      ${head}
      ${segmentsHtml}
    </section>`;
  }

  _controlsHTML(view, resolved, lang, editing) {
    if (!resolved.show_controls) return "";
    const e = resolved.entities;
    const powerEntity = e.power || "";
    const botonEntity = e.boton || "";
    if (!powerEntity && !botonEntity) return "";

    const open = this._isSectionOpen("controls");
    const summary = open ? "" : this._controlsSummaryChip(view, resolved, lang);
    const head = this._sectionHeadHTML(
      "controls",
      t(lang, "section_controls"),
      lang,
      { summary }
    );
    if (!open) {
      return `<section class="section section-controls collapsed">${head}</section>`;
    }

    let powerHtml = "";
    if (powerEntity) {
      const pending = this._pending.power;
      const busy = Boolean(pending);
      const on = pending ? Boolean(pending.value) : view.power.on;
      const disabled = !view.power.available || editing;
      let valueText;
      if (pending) {
        valueText = t(lang, pending.value ? "plug_turning_on" : "plug_turning_off");
      } else if (!view.power.available) {
        valueText = view.power.unavailable
          ? t(lang, "state_unavailable")
          : t(lang, "plug_off");
      } else {
        valueText = on ? t(lang, "plug_on") : t(lang, "plug_off");
      }

      let watts = null;
      let wattsUnit = "W";
      if (e.potencia) {
        const pSt = this._state(e.potencia);
        if (pSt && !isUnavailable(pSt)) {
          watts = toFinite(pSt.state);
          wattsUnit = pSt.attributes?.unit_of_measurement || "W";
        }
      }
      const fullValue =
        on && !pending && watts !== null
          ? `${formatNumber(watts, lang)} ${wattsUnit}`
          : valueText;

      powerHtml = `<button type="button" class="control power entity-link${on ? " on" : ""}${busy ? " busy" : ""}" data-action="toggle-power" aria-pressed="${on}" title="${esc(fullValue)}"${disabled ? " disabled" : ""}>
        <span class="control-icon"><ha-icon icon="${on ? "mdi:power-plug" : "mdi:power-plug-off-outline"}"></ha-icon></span>
        <span class="control-text">
          <span class="control-label">${esc(t(lang, "plug"))}</span>
          <span class="control-value">${esc(fullValue)}</span>
        </span>
        <span class="mini-switch${on ? " on" : ""}" aria-hidden="true"><span class="mini-knob"></span></span>
      </button>`;
    }

    let botonHtml = "";
    if (botonEntity) {
      const st = this._state(botonEntity);
      const available = Boolean(st) && !isUnavailable(st);
      const pressing = Boolean(this._botonFlash);
      const valueText = pressing
        ? t(lang, "boton_pressing")
        : available
          ? t(lang, "boton_press")
          : t(lang, "state_unavailable");
      botonHtml = `<button type="button" class="control boton entity-link${pressing ? " pressing" : ""}" data-action="press-boton" title="${esc(valueText)}" aria-pressed="${pressing}"${!available || editing ? " disabled" : ""}>
        <span class="control-icon"><ha-icon icon="mdi:gesture-tap-button"></ha-icon></span>
        <span class="control-text">
          <span class="control-label">${esc(t(lang, "boton"))}</span>
          <span class="control-value">${esc(valueText)}</span>
        </span>
      </button>`;
    }

    if (!powerHtml && !botonHtml) return "";
    // Sección propia: el enchufe y el botón son controles manuales, no parte del programa.
    // Ambos ocupan siempre el ancho completo y se apilan en vertical.
    return `<section class="section section-controls">
      ${head}
      <div class="controls">${powerHtml}${botonHtml}</div>
    </section>`;
  }

  _scheduleHTML(view, resolved, lang, editing) {
    if (!resolved.show_schedule) return "";
    const e = resolved.entities;
    const modes = view.schedule.filter((item) => Boolean(item.entity));
    const hasHora = Boolean(e.hora);
    if (!modes.length && !hasHora) return "";

    const open = this._isSectionOpen("schedule");
    const summary = open ? "" : this._scheduleSummaryChip(view, lang);
    const head = this._sectionHeadHTML(
      "schedule",
      t(lang, "section_schedule"),
      lang,
      { summary }
    );
    if (!open) {
      return `<section class="section section-schedule collapsed">${head}</section>`;
    }

    const tile = (item) => {
      const pending = this._pending[item.key];
      const busy = Boolean(pending);
      const on = pending ? Boolean(pending.value) : item.on;
      const disabled = !item.available || editing;
      const desc =
        item.key === "auto_horas"
          ? view.hora.time || t(lang, "fixed_time")
          : t(lang, "best_hour");
      return `<button type="button" class="sched entity-link${on ? " on" : ""}${busy ? " busy" : ""}" data-action="toggle-schedule" data-key="${esc(item.key)}" aria-pressed="${on}"${disabled ? " disabled" : ""}>
        <span class="sched-top">
          <span class="sched-icon"><ha-icon icon="${esc(item.icon)}"></ha-icon></span>
          <span class="mini-switch${on ? " on" : ""}" aria-hidden="true"><span class="mini-knob"></span></span>
        </span>
        <span class="sched-name">${esc(t(lang, item.labelKey))}</span>
        <span class="sched-desc">${esc(desc)}</span>
      </button>`;
    };

    const block = (kind, icon, titleKey, tiles) => {
      if (!tiles.length) return "";
      return `<div class="sched-block ${kind}">
        <div class="sched-head">
          <ha-icon icon="${icon}"></ha-icon>
          <span>${esc(t(lang, titleKey))}</span>
        </div>
        <div class="schedule" style="--cols:${tiles.length}">${tiles.join("")}</div>
      </div>`;
    };

    // Bloque 1: mejores horas (Hoy / Mañana), orientado al ahorro.
    const bestTiles = modes
      .filter((item) => item.key !== "auto_horas")
      .map(tile);

    // Bloque 2: programación horaria (Horas + Hora ON).
    const timeTiles = modes
      .filter((item) => item.key === "auto_horas")
      .map(tile);
    if (hasHora) {
      const available = view.hora.available && !editing;
      timeTiles.push(`<button type="button" class="sched time-tile${available ? " entity-link" : ""}" data-action="more-info" data-entity="${esc(e.hora)}" title="${esc(t(lang, "time_edit_title"))}"${available ? "" : " disabled"}>
        <span class="sched-top">
          <span class="sched-icon"><ha-icon icon="mdi:clock-outline"></ha-icon></span>
          <span class="sched-time">${esc(view.hora.time || "--:--")}</span>
          <ha-icon class="tile-chevron" icon="mdi:chevron-right"></ha-icon>
        </span>
        <span class="sched-name">${esc(t(lang, "time_on"))}</span>
        <span class="sched-desc">${esc(t(lang, "time_on_hint"))}</span>
      </button>`);
    }

    const bestBlock = block("best", "mdi:cash-multiple", "schedule_best", bestTiles);
    const timeBlock = block("time", "mdi:calendar-clock", "schedule_time", timeTiles);

    return `<section class="section section-schedule">
      ${head}
      ${bestBlock}${timeBlock}
    </section>`;
  }

  _energyHTML(resolved, lang) {
    if (!resolved.show_energy) return "";
    const e = resolved.entities;
    const metrics = ENERGY_METRICS.filter((def) => Boolean(e[def.key]));
    if (!metrics.length) return "";

    const open = this._isSectionOpen("energy");
    const summary = open ? "" : this._energySummaryChip(resolved, lang);
    const head = this._sectionHeadHTML(
      "energy",
      t(lang, "section_energy"),
      lang,
      { summary }
    );
    if (!open) {
      return `<section class="section section-energy collapsed">${head}</section>`;
    }

    const tiles = metrics
      .map((def) => {
        const entity = e[def.key];
        const st = this._state(entity);
        const available = Boolean(st) && !UNAVAILABLE_STATES.has(st.state);
        const num = available ? toFinite(st.state) : null;
        let valueHtml = "--";
        let na = true;
        if (num !== null) {
          const digits =
            def.digits === "auto"
              ? {}
              : { digits: def.digits, minDigits: def.digits };
          const formatted = formatNumber(num, lang, digits);
          const unit = st.attributes?.unit_of_measurement ?? def.fallbackUnit ?? "";
          valueHtml = `${esc(formatted)}${unit ? `<span class="unit">${esc(unit)}</span>` : ""}`;
          na = false;
        }
        const disabled = !st;
        return `<button type="button" class="metric${st ? " entity-link" : ""}" data-action="more-info" data-entity="${esc(entity)}" title="${esc(t(lang, "open_history"))}"${disabled ? " disabled" : ""}>
          <span class="metric-top"><ha-icon icon="${esc(def.icon)}"></ha-icon><span>${esc(t(lang, def.labelKey))}</span></span>
          <span class="metric-value${na ? " na" : ""}">${valueHtml}</span>
        </button>`;
      })
      .join("");

    return `<section class="section section-energy">
      ${head}
      <div class="metrics">${tiles}</div>
    </section>`;
  }

  _cardHTML() {
    const hass = this._hass;
    const resolved = this._resolved();
    const lang = this._lang(resolved);
    const meta = PRESET_META[resolved.preset] || PRESET_META.custom;
    const editing = Boolean(this._editing);
    const states = this._pendingDurationStates(hass.states || {});
    const now = Date.now();
    const view = buildViewModel(resolved, states, now);
    const icon = resolved.icon || meta.icon;
    const title = resolved.title || t(lang, meta.titleKey);
    const status = this._statusMeta(view, lang);
    const tFn = (key, vars) => t(lang, key, vars);

    let subtitle = "";
    if (view.program) {
      subtitle =
        view.currentDuration !== null
          ? `${view.program} · ${formatDurationLong(view.currentDuration)}`
          : view.program;
    } else if (view.activeSchedules.length) {
      subtitle = view.activeSchedules
        .map((item) => scheduleSegment(item, view, now, tFn))
        .filter(Boolean)
        .join(" · ");
    }
    if (!subtitle) subtitle = t(lang, "hero_waiting");

    const header = `<header class="head">
      <div class="brand">
        <div class="logo${view.status === "running" ? " live" : ""}"><ha-icon icon="${esc(icon)}"></ha-icon></div>
        <div class="titles">
          <div class="title">${esc(title)}</div>
          <div class="subtitle">${esc(subtitle)}</div>
        </div>
      </div>
      <span class="status ${status.tone}"><span class="status-dot"></span>${esc(status.label)}</span>
    </header>`;

    const notes = this._notesHTML(lang, view);

    let body = "";
    if (!view.configured) {
      body = `<div class="empty">
        <div class="logo"><ha-icon icon="${esc(icon)}"></ha-icon></div>
        <div class="empty-text">${esc(t(lang, "empty_text"))}</div>
      </div>`;
    } else {
      body = [
        this._heroHTML(view, lang, now),
        this._programsHTML(view, resolved, lang, editing),
        this._controlsHTML(view, resolved, lang, editing),
        this._scheduleHTML(view, resolved, lang, editing),
        this._energyHTML(resolved, lang),
      ].join("");
    }

    const overlay =
      editing && view.configured ? this._editOverlayHTML(lang) : "";

    const tone = resolved.color || meta.tone;
    return `<div class="card ${tone}${editing ? " editing" : ""}">${header}${notes}${body}${overlay}</div>`;
  }

  /* ---------------------------------------------------------------------- */
  /* Duration editor overlay                                                */
  /* ---------------------------------------------------------------------- */

  _editOverlayHTML(lang) {
    const rows = (this._editRows || []).filter(hasEditableParts);
    if (!rows.length) return "";
    const saving = Boolean(this._saving);
    const rowsHtml = rows.map((row) => this._editRowHTML(row, lang)).join("");
    const errorHtml = this._editError
      ? `<div class="edit-error" role="alert"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><span>${esc(this._editError)}</span></div>`
      : "";

    return `<div class="edit-layer">
      <div class="edit-backdrop" data-action="close-edit"></div>
      <div class="edit-dialog" role="dialog" aria-modal="true" aria-labelledby="ac-edit-title" tabindex="-1">
        <div class="edit-head">
          <div class="edit-title-wrap">
            <span class="edit-title-icon"><ha-icon icon="mdi:timer-edit-outline"></ha-icon></span>
            <div>
              <div class="edit-title" id="ac-edit-title">${esc(t(lang, "edit_durations_title"))}</div>
              <div class="edit-hint">${esc(t(lang, "edit_durations_hint"))}</div>
            </div>
          </div>
          <button type="button" class="icon-btn" data-action="close-edit" title="${esc(t(lang, "edit_close"))}" aria-label="${esc(t(lang, "edit_close"))}"${saving ? " disabled" : ""}><ha-icon icon="mdi:close"></ha-icon></button>
        </div>
        <div class="edit-rows">${rowsHtml}</div>
        ${errorHtml}
        <div class="edit-actions">
          <button type="button" class="btn ghost" data-action="close-edit"${saving ? " disabled" : ""}>${esc(t(lang, "edit_cancel"))}</button>
          <button type="button" class="btn primary${saving ? " spin" : ""}" data-action="save-edit"${saving ? " disabled" : ""}>
            <ha-icon icon="${saving ? "mdi:loading" : "mdi:check"}"></ha-icon>
            <span>${esc(t(lang, saving ? "edit_saving" : "edit_save"))}</span>
          </button>
        </div>
      </div>
    </div>`;
  }

  _editRowHTML(row, lang) {
    const draft = this._draft;
    const saving = Boolean(this._saving);
    const parts = ["min", "seg"]
      .map((part) => {
        const info = row[part];
        if (!info || !info.available || info.value === null) return "";
        const key = `${row.slug}_${part}`;
        const raw = draft[key] ?? String(info.value);
        const current = normalizeDraftValue(raw, info.min, info.max, info.value);
        const unit = t(lang, part === "min" ? "edit_min" : "edit_seg");
        const label = `${row.label} ${unit}`;
        return `<div class="stepper">
          <button type="button" class="step-btn" data-action="step" data-slug="${esc(row.slug)}" data-part="${part}" data-delta="-1" aria-label="${esc(`${t(lang, "decrease")} ${label}`)}"${saving || current <= info.min ? " disabled" : ""}><ha-icon icon="mdi:minus"></ha-icon></button>
          <input class="step-input" type="number" inputmode="numeric" min="${info.min}" max="${info.max}" step="${info.step}" value="${esc(raw)}" data-draft-key="${esc(key)}" aria-label="${esc(label)}"${saving ? " disabled" : ""} />
          <button type="button" class="step-btn" data-action="step" data-slug="${esc(row.slug)}" data-part="${part}" data-delta="1" aria-label="${esc(`${t(lang, "increase")} ${label}`)}"${saving || current >= info.max ? " disabled" : ""}><ha-icon icon="mdi:plus"></ha-icon></button>
          <span class="part-unit" aria-hidden="true">${esc(unit)}</span>
        </div>`;
      })
      .join("");

    return `<div class="edit-row" data-slug="${esc(row.slug)}">
      <div class="edit-row-head">
        <span class="edit-row-name">${esc(row.label)}</span>
        <span class="edit-row-total" data-total-for="${esc(row.slug)}">${esc(formatDurationLong(draftSeconds(row, draft)))}</span>
      </div>
      <div class="edit-parts">${parts}</div>
    </div>`;
  }

  _refreshDraftRow(slug) {
    const row = (this._editRows || []).find((item) => item.slug === slug);
    if (!row) return;
    const root = this.shadowRoot;
    for (const part of ["min", "seg"]) {
      const info = row[part];
      if (!info || !info.available || info.value === null) continue;
      const key = `${slug}_${part}`;
      const input = root.querySelector(
        `input[data-draft-key="${cssEscape(key)}"]`
      );
      if (!input) continue;
      const value = normalizeDraftValue(
        this._draft[key],
        info.min,
        info.max,
        info.value
      );
      const stepper = input.closest(".stepper");
      if (!stepper) continue;
      const minus = stepper.querySelector('[data-delta="-1"]');
      const plus = stepper.querySelector('[data-delta="1"]');
      if (minus) minus.disabled = this._saving || value <= info.min;
      if (plus) plus.disabled = this._saving || value >= info.max;
    }
    const total = root.querySelector(
      `[data-total-for="${cssEscape(slug)}"]`
    );
    if (total) total.textContent = formatDurationLong(draftSeconds(row, this._draft));
  }

  _openEdit() {
    if (this._editing || !this._hass) return;
    const resolved = this._resolved();
    const states = this._pendingDurationStates(this._hass.states || {});
    const view = buildViewModel(resolved, states, Date.now());
    const rows = (view.rows || []).filter(hasEditableParts);
    if (!rows.length) return;
    this._editRows = rows;
    this._draft = draftFromRows(rows);
    this._editing = true;
    this._saving = false;
    this._editError = null;
    this._render();
    this.shadowRoot
      .querySelector(".edit-dialog")
      ?.focus({ preventScroll: true });
  }

  _closeEdit(force = false) {
    if (!this._editing) return;
    if (this._saving && !force) return;
    this._editing = false;
    this._saving = false;
    this._editError = null;
    this._editRows = null;
    this._draft = {};
    this._render();
  }

  _stepDraft(slug, part, delta) {
    if (!this._editing || this._saving) return;
    if (!slug || (part !== "min" && part !== "seg") || !Number.isFinite(delta)) {
      return;
    }
    const row = (this._editRows || []).find((item) => item.slug === slug);
    if (!row) return;
    const info = row[part];
    if (!info || !info.available || info.value === null) return;
    const key = `${slug}_${part}`;
    const current = normalizeDraftValue(
      this._draft[key],
      info.min,
      info.max,
      info.value
    );
    const stepSize = part === "min" ? DURATION_STEP.min : DURATION_STEP.seg;
    let next = Math.min(info.max, Math.max(info.min, current + delta * stepSize));
    if (info.step > 1) {
      next = Math.round(next / info.step) * info.step;
      next = Math.min(info.max, Math.max(info.min, next));
    }
    this._draft = { ...this._draft, [key]: String(next) };
    const input = this.shadowRoot.querySelector(
      `input[data-draft-key="${cssEscape(key)}"]`
    );
    if (input) input.value = String(next);
    this._refreshDraftRow(slug);
  }

  _commitDraftInput(input) {
    const key = input?.dataset?.draftKey;
    if (!key || !this._editing) return;
    const rowEl = input.closest(".edit-row");
    const slug = rowEl?.dataset?.slug;
    const row = (this._editRows || []).find((item) => item.slug === slug);
    if (!row) return;
    const part = key.slice(`${slug}_`.length);
    const info = row[part];
    if (!info) return;
    const value = normalizeDraftValue(
      input.value,
      info.min,
      info.max,
      info.value ?? 0
    );
    this._draft = { ...this._draft, [key]: String(value) };
    input.value = String(value);
    this._refreshDraftRow(slug);
  }

  async _saveEdit() {
    if (!this._editing || this._saving) return;
    const resolved = this._resolved();
    const lang = this._lang(resolved);
    const changes = [];
    for (const row of this._editRows || []) {
      for (const part of ["min", "seg"]) {
        const info = row[part];
        if (!info || !info.available || info.value === null) continue;
        const key = `${row.slug}_${part}`;
        const value = normalizeDraftValue(
          this._draft[key],
          info.min,
          info.max,
          info.value
        );
        if (value !== info.value) changes.push({ entity: info.entity, value });
      }
    }
    if (!changes.length) {
      this._closeEdit();
      return;
    }

    this._saving = true;
    this._editError = null;
    const dialog = this.shadowRoot.querySelector(".edit-dialog");
    if (dialog) {
      dialog.querySelectorAll("input, button").forEach((el) => {
        el.disabled = true;
      });
      const saveBtn = dialog.querySelector('[data-action="save-edit"]');
      if (saveBtn) {
        saveBtn.classList.add("spin");
        saveBtn.innerHTML = `<ha-icon icon="mdi:loading"></ha-icon><span>${esc(t(lang, "edit_saving"))}</span>`;
      }
    }

    try {
      await Promise.all(
        changes.map((change) =>
          this._hass.callService("input_number", "set_value", {
            entity_id: change.entity,
            value: change.value,
          })
        )
      );
      for (const change of changes) {
        this._setPending(`duracion:${change.entity}`, change.entity, change.value);
      }
      this._saving = false;
      this._editing = false;
      this._editRows = null;
      this._draft = {};
      this._editError = null;
      this._savedNote = true;
      if (this._savedTimer) clearTimeout(this._savedTimer);
      this._savedTimer = setTimeout(() => {
        this._savedTimer = null;
        this._savedNote = false;
        this._renderIfChanged();
      }, SAVED_NOTE_MS);
      this._render();
      this.shadowRoot
        .querySelector(".edit-pill")
        ?.focus({ preventScroll: true });
    } catch (err) {
      console.error("Appliance Card: saving durations failed", err);
      this._saving = false;
      this._editError = t(lang, "action_error");
      this._render();
      this.shadowRoot
        .querySelector(".edit-dialog")
        ?.focus({ preventScroll: true });
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Event handlers                                                         */
  /* ---------------------------------------------------------------------- */

  _handleClick(e) {
    const target =
      e.target instanceof Element ? e.target.closest("[data-action]") : null;
    if (!target || target.disabled) return;
    switch (target.dataset.action) {
      case "more-info":
        this._openMoreInfo(target.dataset.entity);
        break;
      case "dismiss-error":
        this._clearError();
        this._renderIfChanged();
        break;
      case "toggle-power":
        this._togglePower();
        break;
      case "press-boton":
        this._pressBoton();
        break;
      case "toggle-schedule":
        this._toggleSchedule(target.dataset.key);
        break;
      case "select-program":
        this._selectProgram(target.dataset.option);
        break;
      case "toggle-section":
        this._toggleSection(target.dataset.section);
        break;
      case "open-edit":
        this._openEdit();
        break;
      case "close-edit":
        this._closeEdit();
        break;
      case "save-edit":
        this._saveEdit();
        break;
      case "step":
        this._stepDraft(
          target.dataset.slug,
          target.dataset.part,
          Number(target.dataset.delta)
        );
        break;
      default:
        break;
    }
  }

  _handleInput(e) {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || !input.dataset.draftKey) return;
    if (!this._editing || this._saving) return;
    const key = input.dataset.draftKey;
    this._draft = { ...this._draft, [key]: input.value };
    const slug = input.closest(".edit-row")?.dataset?.slug;
    if (slug) this._refreshDraftRow(slug);
  }

  _handleChange(e) {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || !input.dataset.draftKey) return;
    if (!this._editing || this._saving) return;
    this._commitDraftInput(input);
  }

  _handleKeydown(e) {
    if (!this._editing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this._closeEdit();
      return;
    }
    if (
      e.key === "Enter" &&
      e.target instanceof HTMLInputElement &&
      e.target.dataset.draftKey
    ) {
      e.preventDefault();
      this._commitDraftInput(e.target);
      if (!this._saving) this._saveEdit();
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Actions                                                                */
  /* ---------------------------------------------------------------------- */

  _selectProgram(option) {
    if (this._editing || option === undefined) return;
    const id = this._resolved().entities.programa;
    if (!id) return;
    const st = this._state(id);
    if (isUnavailable(st) || this._busy === "programa") return;
    const current = this._pending.programa
      ? this._pending.programa.value
      : st.state;
    if (String(current) === String(option)) return;
    this._setPending("programa", id, option);
    this._run("programa", () =>
      this._hass.callService("input_select", "select_option", {
        entity_id: id,
        option,
      })
    );
  }

  _togglePower() {
    if (this._editing) return;
    const id = this._resolved().entities.power;
    if (!id) return;
    const st = this._state(id);
    if (isUnavailable(st) || this._busy === "power") return;
    const pending = this._pending.power;
    const current =
      pending && typeof pending.value === "boolean"
        ? pending.value
        : st.state === "on";
    const next = !current;
    this._setPending("power", id, next);
    this._run("power", () =>
      this._hass.callService("switch", next ? "turn_on" : "turn_off", {
        entity_id: id,
      })
    );
  }

  _pressBoton() {
    if (this._editing || this._botonFlash) return;
    const id = this._resolved().entities.boton;
    if (!id) return;
    const st = this._state(id);
    if (isUnavailable(st)) return;

    this._botonFlash = true;
    if (this._botonTimer) clearTimeout(this._botonTimer);
    this._botonTimer = setTimeout(() => {
      this._botonTimer = null;
      this._botonFlash = false;
      this._renderIfChanged();
    }, BOTON_HIGHLIGHT_MS);

    // The Node-RED flow turns the SwitchBot switch off ~2 s after the press,
    // and the template switch state is unreliable, so the highlight is local.
    this._run("boton", () =>
      this._hass.callService("switch", "turn_on", { entity_id: id })
    );
  }

  _toggleSchedule(key) {
    if (this._editing || !key) return;
    const id = this._resolved().entities[key];
    if (!id) return;
    const st = this._state(id);
    if (isUnavailable(st) || this._busy === key) return;
    const pending = this._pending[key];
    const current =
      pending && typeof pending.value === "boolean"
        ? pending.value
        : st.state === "on";
    const next = !current;
    this._setPending(key, id, next);
    this._run(key, () =>
      this._hass.callService("input_boolean", next ? "turn_on" : "turn_off", {
        entity_id: id,
      })
    );
  }
}

if (!customElements.get(CARD_TAG)) {
  customElements.define(CARD_TAG, ApplianceCard);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: CARD_TAG,
  name: "Appliance Card",
  description:
    "Control and monitor your washing machine or dishwasher: timers, programs, durations, scheduling and energy usage.",
  preview: true,
  documentationURL: "https://github.com/figorr/appliance-card",
});

console.info(
  `%c APPLIANCE-CARD %c v${CARD_VERSION} `,
  "color: white; background: #0ea5e9; font-weight: 700;",
  "color: #0ea5e9; background: white; font-weight: 700;"
);
