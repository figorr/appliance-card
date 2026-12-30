import {
  ACCENT_COLORS,
  DEFAULT_PRESET,
  EDITOR_TAG,
  ENTITY_DOMAINS,
  ENTITY_GROUPS,
  ENTITY_KEYS,
  LANGUAGES,
  OPTIONAL_ENTITY_KEYS,
  PRESET_META,
  PRESETS,
} from "./constants.js";
import {
  entitiesFromPrefix,
  normalizeEntityPrefix,
  presetDefaults,
  resolveConfig,
} from "./config.js";
import { escapeHtml, humanizeSlug, slugifyProgram } from "./format.js";
import { EDITOR_CSS } from "./styles.js";
import { resolveLanguage, t } from "./translations.js";

const DURATION_KEY_RE = /^duracion_([a-z0-9_]+)_(min|seg)$/;
const LANGUAGE_NAMES = { es: "Español", en: "English", ca: "Català" };
const TOGGLE_DEFS = [
  ["show_programs", "editor_show_programs"],
  ["show_durations", "editor_show_durations"],
  ["show_controls", "editor_show_controls"],
  ["show_schedule", "editor_show_schedule"],
  ["show_energy", "editor_show_energy"],
];
const COLLAPSE_DEFS = [
  ["programs_collapsed", "editor_show_programs"],
  ["controls_collapsed", "editor_show_controls"],
  ["schedule_collapsed", "editor_show_schedule"],
  ["energy_collapsed", "editor_show_energy"],
];

function stateLabel(lang, state) {
  const key = `state_${String(state ?? "").toLowerCase()}`;
  const label = t(lang, key);
  return label === key ? String(state ?? "") : label;
}

/** Prefijo de entidades del electrodoméstico (switch.<prefijo> o input_select.<prefijo>_programa). */
function entityPrefix(entities) {
  const power = String(entities?.power || "");
  const powerMatch = /^switch\.(.+)$/.exec(power);
  if (powerMatch) return powerMatch[1];
  const programa = String(entities?.programa || "");
  const programMatch = /^input_select\.(.+)_programa$/.exec(programa);
  return programMatch ? programMatch[1] : "";
}

class ApplianceCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = {};
    this._built = false;
    this._builtLang = null;
    this._builtDynamicSig = "";
    this._datalistsReady = false;
    this._dlPrefix = `ac-dl-${Math.random().toString(36).slice(2, 8)}`;
    this._datalists = {};
    this._statusRaf = null;
    this._prefixDraft = "";
    this._prefixNote = null;
    this._programDraft = "";
    this._programNote = null;

    this.shadowRoot.addEventListener("input", (ev) => this._handleInput(ev));
    this.shadowRoot.addEventListener("change", (ev) => this._handleChange(ev));
    this.shadowRoot.addEventListener("click", (ev) => this._handleClick(ev));
    this.shadowRoot.addEventListener("keydown", (ev) => {
      const target = ev.target;
      if (ev.key !== "Enter" || !(target instanceof HTMLInputElement)) return;
      if ("prefixInput" in target.dataset) {
        ev.preventDefault();
        this._applyPrefix();
      } else if ("programInput" in target.dataset) {
        ev.preventDefault();
        this._addProgram();
      }
    });
    this.shadowRoot.addEventListener("focusin", (ev) => {
      const target = ev.target;
      if (target instanceof HTMLElement && target.dataset?.entityKey) {
        this._refreshDatalists();
      }
    });
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._built) return;
    if (!this._datalistsReady) {
      this._datalistsReady = true;
      this._refreshDatalists();
    }
    if (this._statusRaf) return;
    this._statusRaf = requestAnimationFrame(() => {
      this._statusRaf = null;
      this._refreshStatuses();
    });
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    if (!this._built) return;
    this._refreshDatalists();
    this._refreshStatuses();
  }

  disconnectedCallback() {
    if (this._statusRaf) {
      cancelAnimationFrame(this._statusRaf);
      this._statusRaf = null;
    }
  }

  setConfig(config) {
    this._config =
      config && typeof config === "object" && !Array.isArray(config)
        ? JSON.parse(JSON.stringify(config))
        : {};
    if (!this._built) this._build();
    this._sync();
  }

  /* ------------------------------ Helpers -------------------------------- */

  _lang() {
    return resolveLanguage(this._hass, resolveConfig(this._config).language);
  }

  _dynamicKeys(resolved) {
    return Object.keys(resolved.entities || {})
      .filter((key) => DURATION_KEY_RE.test(key) && !ENTITY_KEYS.includes(key))
      .sort();
  }

  /* ------------------------------ Building ------------------------------- */

  _build() {
    const lang = this._lang();
    const L = (key, vars) => t(lang, key, vars);
    const resolved = resolveConfig(this._config);
    const meta = PRESET_META[resolved.preset] || PRESET_META.custom;
    const defaults = presetDefaults(resolved.preset);
    const dynamicKeys = this._dynamicKeys(resolved);

    const presetOptions = PRESETS.map((preset) => {
      const label =
        preset === "custom"
          ? L("preset_custom_option")
          : L(PRESET_META[preset].titleKey);
      return `<option value="${preset}">${escapeHtml(label)}</option>`;
    }).join("");

    const languageOptions = LANGUAGES.map((code) => {
      const label = code === "auto" ? L("editor_language_auto") : LANGUAGE_NAMES[code] || code;
      return `<option value="${code}">${escapeHtml(label)}</option>`;
    }).join("");

    const presetSection = `
      <section>
        <h3 class="section-title">${escapeHtml(L("editor_preset"))}</h3>
        <div class="section-desc">${escapeHtml(L("editor_preset_helper"))}</div>
        <label class="field">
          <span class="field-label">${escapeHtml(L("editor_preset"))}</span>
          <select class="text-input" data-prop="preset">${presetOptions}</select>
        </label>
      </section>`;

    const swatches = ACCENT_COLORS.map((color) => {
      const name = L(`color_${color.id}`);
      return `<button type="button" class="swatch" data-color="${color.id}" role="radio" aria-checked="false" title="${escapeHtml(name)}" aria-label="${escapeHtml(name)}" style="--sw-accent:${color.accent};--sw-grad:linear-gradient(135deg, ${color.stops[0]}, ${color.stops[1]} 52%, ${color.stops[2]})"><ha-icon icon="mdi:check"></ha-icon></button>`;
    }).join("");

    const colorField = `
        <div class="field">
          <span class="field-label">${escapeHtml(L("editor_color"))}</span>
          <div class="color-swatches" role="radiogroup" aria-label="${escapeHtml(L("editor_color"))}">${swatches}</div>
          <span class="field-help">${escapeHtml(L("editor_color_helper"))}</span>
        </div>`;

    const appearance = `
      <section>
        <h3 class="section-title">${escapeHtml(L("editor_appearance"))}</h3>
        <label class="field">
          <span class="field-label">${escapeHtml(L("editor_title"))}</span>
          <input class="text-input" type="text" data-prop="title" placeholder="${escapeHtml(L(meta.titleKey))}" autocomplete="off" />
          <span class="field-help">${escapeHtml(L("editor_title_helper"))}</span>
        </label>
        <label class="field">
          <span class="field-label">${escapeHtml(L("editor_icon"))}</span>
          <input class="text-input" type="text" data-prop="icon" placeholder="${escapeHtml(meta.icon)}" autocomplete="off" spellcheck="false" />
          <span class="field-help">${escapeHtml(L("editor_icon_helper"))}</span>
        </label>${colorField}
        <label class="field">
          <span class="field-label">${escapeHtml(L("editor_language"))}</span>
          <select class="text-input" data-prop="language">${languageOptions}</select>
        </label>
        <label class="field">
          <span class="field-label">${escapeHtml(L("editor_storage_key"))}</span>
          <input class="text-input" type="text" data-prop="storage_key" placeholder="${escapeHtml(L("editor_storage_key_placeholder"))}" autocomplete="off" spellcheck="false" />
          <span class="field-help">${escapeHtml(L("editor_storage_key_helper"))}</span>
        </label>
      </section>`;

    const toggles = TOGGLE_DEFS.map(
      ([prop, key]) => `
        <label class="mode-row">
          <span class="mode-text"><span class="mode-name">${escapeHtml(L(key))}</span></span>
          <input type="checkbox" data-toggle="${prop}" />
          <span class="switch" aria-hidden="true"></span>
        </label>`
    ).join("");
    const collapseToggles = COLLAPSE_DEFS.map(
      ([prop, key]) => `
        <label class="mode-row">
          <span class="mode-text"><span class="mode-name">${escapeHtml(L(key))}</span></span>
          <input type="checkbox" data-collapse="${prop}" />
          <span class="switch" aria-hidden="true"></span>
        </label>`
    ).join("");

    const sectionsSection = `
      <section>
        <h3 class="section-title">${escapeHtml(L("editor_sections"))}</h3>
        <div class="section-desc">${escapeHtml(L("editor_sections_desc"))}</div>
        <div class="checks">${toggles}</div>
        <h4 class="sub-title">${escapeHtml(L("editor_collapsed_title"))}</h4>
        <div class="section-desc">${escapeHtml(L("editor_collapsed_desc"))}</div>
        <div class="checks">${collapseToggles}</div>
      </section>`;

    const extraFields = dynamicKeys
      .map((key) => this._renderField(key, lang, defaults, true))
      .join("");
    const showExtra =
      resolved.preset !== "custom" ||
      Boolean(resolved.entities.programa) ||
      dynamicKeys.length > 0;
    const addProgram = `
      <div class="add-program">
        <div class="field-help">${escapeHtml(L("editor_add_program_helper"))}</div>
        <div class="prefix-row">
          <input class="text-input" type="text" data-program-input placeholder="${escapeHtml(L("editor_add_program_placeholder"))}" autocomplete="off" value="${escapeHtml(this._programDraft)}" />
          <button type="button" class="prefix-button" data-action="add-program">${escapeHtml(L("editor_add_program_button"))}</button>
        </div>
        <div class="prefix-note" data-program-note hidden></div>
      </div>`;
    const extraGroup = `
      <details class="group" data-group="extra"${showExtra ? " open" : " hidden"}>
        <summary class="group-summary">
          <span class="group-title">
            <span class="group-icon"><ha-icon icon="mdi:timer-cog-outline"></ha-icon></span>
            ${escapeHtml(L("editor_group_extra"))}
          </span>
          <span class="group-tail"><span class="chevron"><ha-icon icon="mdi:chevron-right"></ha-icon></span></span>
        </summary>
        <div class="group-content">${extraFields}${addProgram}</div>
      </details>`;

    const groupsHtml = ENTITY_GROUPS.map((group) => {
      const fields = group.keys
        .map((key) => this._renderField(key, lang, defaults, false))
        .join("");
      const block = `
        <details class="group" data-group="${group.id}"${group.id === "main" ? " open" : ""}>
          <summary class="group-summary">
            <span class="group-title">
              <span class="group-icon"><ha-icon icon="${group.icon}"></ha-icon></span>
              ${escapeHtml(L(group.titleKey))}
            </span>
            <span class="group-tail"><span class="chevron"><ha-icon icon="mdi:chevron-right"></ha-icon></span></span>
          </summary>
          <div class="group-content">${fields}</div>
        </details>`;
      return group.id === "program" ? `${block}${extraGroup}` : block;
    }).join("");

    const prefixBox = `
      <div class="prefix-box" data-prefix-box hidden>
        <div class="prefix-title">
          <ha-icon icon="mdi:auto-fix"></ha-icon>
          <span>${escapeHtml(L("editor_prefix_title"))}</span>
        </div>
        <div class="field-help">${escapeHtml(L("editor_prefix_helper"))}</div>
        <div class="prefix-row">
          <input class="text-input" type="text" data-prefix-input placeholder="${escapeHtml(L("editor_prefix_placeholder"))}" autocomplete="off" spellcheck="false" value="${escapeHtml(this._prefixDraft)}" />
          <button type="button" class="prefix-button" data-action="apply-prefix">${escapeHtml(L("editor_prefix_button"))}</button>
        </div>
        <div class="prefix-note" data-prefix-note hidden></div>
      </div>`;

    const entitiesSection = `
      <section>
        <h3 class="section-title">${escapeHtml(L("editor_entities"))}</h3>
        <div class="section-desc">${escapeHtml(L("editor_entities_desc"))}</div>
        <div class="groups">${prefixBox}${groupsHtml}</div>
      </section>`;

    const footer = `
      <div class="editor-footer">
        <button type="button" class="reset-button" data-action="reset-entities">${escapeHtml(L("editor_reset"))}</button>
      </div>`;

    const domains = [...new Set([...Object.values(ENTITY_DOMAINS), "input_number"])].sort();
    const datalists = domains
      .map((domain) => `<datalist id="${this._dlPrefix}-${domain}" data-domain="${domain}"></datalist>`)
      .join("");

    this.shadowRoot.innerHTML = `
      <style>${EDITOR_CSS}</style>
      <div class="editor">${presetSection}${appearance}${sectionsSection}${entitiesSection}${footer}</div>
      ${datalists}`;

    this._datalists = {};
    this.shadowRoot.querySelectorAll("datalist[data-domain]").forEach((dl) => {
      this._datalists[dl.dataset.domain] = dl;
    });
    this._built = true;
    this._builtLang = lang;
    this._builtDynamicSig = dynamicKeys.join(",");
    if (this._hass) this._refreshDatalists();
  }

  _renderField(key, lang, defaults, dynamic) {
    const L = (k, vars) => t(lang, k, vars);
    const domain = dynamic ? "input_number" : ENTITY_DOMAINS[key];
    const optional = OPTIONAL_ENTITY_KEYS.has(key) || dynamic;
    const defaultValue = defaults[key] ?? "";
    const placeholder = optional
      ? L("editor_optional_placeholder")
      : defaultValue || `${domain}.`;

    let label;
    if (dynamic) {
      const match = /^duracion_(.+)_(min|seg)$/.exec(key);
      const slug = match ? match[1] : key;
      const part = match ? match[2] : "min";
      label = L(`field_duration_${part}`, { program: humanizeSlug(slug) });
    } else {
      label = L(`field_${key}`);
    }

    const help =
      key === "boton"
        ? `<span class="field-help">${escapeHtml(L("editor_help_boton"))}</span>`
        : "";

    return `
      <label class="field">
        <span class="field-label">${escapeHtml(label)}</span>
        <input class="text-input" type="text" data-entity-key="${escapeHtml(key)}" list="${this._dlPrefix}-${domain}" placeholder="${escapeHtml(placeholder)}" autocomplete="off" spellcheck="false" />
        ${help}
        <span class="field-meta">
          <span class="field-status" data-status-for="${escapeHtml(key)}"></span>
          <span class="field-default" data-default-for="${escapeHtml(key)}" hidden></span>
        </span>
      </label>`;
  }

  /* ----------------------------- Synchronise ----------------------------- */

  _sync() {
    if (!this._built) return;
    const resolved = resolveConfig(this._config);
    const lang = resolveLanguage(this._hass, resolved.language);
    const dynamicKeys = this._dynamicKeys(resolved);
    const dynSig = dynamicKeys.join(",");

    if (lang !== this._builtLang || dynSig !== this._builtDynamicSig) {
      this._build();
    }

    const root = this.shadowRoot;
    const current = resolveConfig(this._config);
    const curLang = resolveLanguage(this._hass, current.language);
    const currentDynamic = this._dynamicKeys(current);
    const meta = PRESET_META[current.preset] || PRESET_META.custom;
    const defaults = presetDefaults(current.preset);
    const L = (key, vars) => t(curLang, key, vars);
    const active = root.activeElement;

    root.querySelectorAll("[data-prop]").forEach((el) => {
      const prop = el.dataset.prop;
      if (prop === "preset") {
        el.value = current.preset;
      } else if (prop === "language") {
        el.value = current.language;
      } else if (prop === "title") {
        if (el !== active) el.value = current.title;
        el.placeholder = L(meta.titleKey);
      } else if (prop === "icon") {
        if (el !== active) el.value = current.icon;
        el.placeholder = meta.icon;
      } else if (prop === "storage_key") {
        if (el !== active) el.value = current.storage_key || "";
      }
    });

    const activeTone = current.color || meta.tone;
    root.querySelectorAll("[data-color]").forEach((el) => {
      const selected = el.dataset.color === activeTone;
      el.classList.toggle("active", selected);
      el.setAttribute("aria-checked", selected ? "true" : "false");
    });

    root.querySelectorAll("input[data-toggle]").forEach((el) => {
      el.checked = current[el.dataset.toggle] !== false;
    });

    const rawCfg =
      this._config && typeof this._config === "object" ? this._config : {};
    root.querySelectorAll("input[data-collapse]").forEach((el) => {
      el.checked = rawCfg[el.dataset.collapse] === true;
    });

    root.querySelectorAll("input[data-entity-key]").forEach((el) => {
      const key = el.dataset.entityKey;
      const dynamic = !ENTITY_KEYS.includes(key);
      const domain = dynamic ? "input_number" : ENTITY_DOMAINS[key];
      const defaultValue = defaults[key] ?? "";
      const optional = OPTIONAL_ENTITY_KEYS.has(key) || dynamic;
      el.placeholder = optional
        ? L("editor_optional_placeholder")
        : defaultValue || `${domain}.`;
      if (el !== active) {
        el.value = current.entities[key] ?? "";
      }
    });

    const extraGroup = root.querySelector('[data-group="extra"]');
    if (extraGroup) {
      extraGroup.hidden =
        current.preset === "custom" &&
        !current.entities.programa &&
        currentDynamic.length === 0;
    }
    const programInput = root.querySelector("[data-program-input]");
    if (programInput && programInput !== active) {
      programInput.value = this._programDraft || "";
    }
    const programNote = root.querySelector("[data-program-note]");
    if (programNote) {
      const note = this._programNote;
      programNote.hidden = !note;
      programNote.textContent = note ? note.text : "";
      programNote.className = `prefix-note${note && note.warn ? " warn" : ""}`;
    }

    const prefixBox = root.querySelector("[data-prefix-box]");
    if (prefixBox) prefixBox.hidden = current.preset !== "custom";
    const prefixInput = root.querySelector("[data-prefix-input]");
    if (prefixInput && prefixInput !== active) {
      prefixInput.value = this._prefixDraft || "";
    }
    const prefixNote = root.querySelector("[data-prefix-note]");
    if (prefixNote) {
      const note = this._prefixNote;
      prefixNote.hidden = !note;
      prefixNote.textContent = note ? note.text : "";
      prefixNote.className = `prefix-note${note && note.warn ? " warn" : ""}`;
    }

    this._refreshStatuses();
  }

  _refreshStatuses() {
    if (!this._built) return;
    const root = this.shadowRoot;
    const hass = this._hass;
    const resolved = resolveConfig(this._config);
    const lang = resolveLanguage(hass, resolved.language);
    const defaults = presetDefaults(resolved.preset);
    const L = (key, vars) => t(lang, key, vars);

    root.querySelectorAll("input[data-entity-key]").forEach((input) => {
      const key = input.dataset.entityKey;
      const dynamic = !ENTITY_KEYS.includes(key);
      const optional = OPTIONAL_ENTITY_KEYS.has(key) || dynamic;
      const entity = input.value.trim();
      const defaultValue = defaults[key] ?? "";
      const status = root.querySelector(`[data-status-for="${key}"]`);
      const defaultEl = root.querySelector(`[data-default-for="${key}"]`);

      let text = "";
      let cls = "field-status";
      if (!entity) {
        if (optional) {
          text = L("editor_status_disabled");
          cls += " muted";
        } else {
          text = L("editor_status_unconfigured");
          cls += " warn";
        }
      } else if (!hass) {
        text = L("editor_status_waiting");
      } else {
        const st = hass.states?.[entity];
        if (st) {
          const friendly = st.attributes?.friendly_name
            ? ` · ${st.attributes.friendly_name}`
            : "";
          text = `${L("editor_status_current", {
            state: stateLabel(lang, st.state),
          })}${friendly}`;
        } else {
          text = L("editor_status_missing");
          cls += " error";
        }
      }

      if (status) {
        status.textContent = text;
        status.className = cls;
      }
      if (defaultEl) {
        const showDefault = Boolean(defaultValue) && entity !== defaultValue;
        defaultEl.hidden = !showDefault;
        defaultEl.textContent = showDefault
          ? L("editor_status_default", { entity: defaultValue })
          : "";
      }
    });
  }

  _refreshDatalists() {
    const hass = this._hass;
    if (!hass || !this._built) return;
    for (const [domain, datalist] of Object.entries(this._datalists)) {
      const prefix = `${domain}.`;
      const items = Object.values(hass.states || {})
        .filter((st) => st.entity_id && st.entity_id.startsWith(prefix))
        .sort((a, b) => a.entity_id.localeCompare(b.entity_id));
      datalist.innerHTML = items
        .map((st) => {
          const friendly = st.attributes?.friendly_name || "";
          return `<option value="${escapeHtml(st.entity_id)}">${escapeHtml(friendly)}</option>`;
        })
        .join("");
    }
  }

  /* ------------------------------- Events -------------------------------- */

  _updateConfig(mutator) {
    const next = JSON.parse(JSON.stringify(this._config || {}));
    mutator(next);
    this._config = next;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: next },
        bubbles: true,
        composed: true,
      })
    );
  }

  _handleInput(ev) {
    const target = ev.target;
    if (!(target instanceof HTMLInputElement)) return;
    if ("programInput" in target.dataset) {
      this._programDraft = target.value;
      this._programNote = null;
      const note = this.shadowRoot.querySelector("[data-program-note]");
      if (note) note.hidden = true;
    } else if ("prefixInput" in target.dataset) {
      this._prefixDraft = target.value;
      this._prefixNote = null;
      const note = this.shadowRoot.querySelector("[data-prefix-note]");
      if (note) note.hidden = true;
    } else if (target.dataset.prop) {
      this._setTopLevel(target.dataset.prop, target.value);
    } else if (target.dataset.entityKey) {
      this._setEntity(target.dataset.entityKey, target.value);
      this._refreshStatuses();
    }
  }

  _handleChange(ev) {
    const target = ev.target;
    if (target instanceof HTMLSelectElement && target.dataset.prop) {
      const prop = target.dataset.prop;
      if (prop === "preset") {
        this._setPreset(target.value);
        this._sync();
      } else if (prop === "language") {
        this._setTopLevel("language", target.value);
        this._sync();
      }
      return;
    }
    if (!(target instanceof HTMLInputElement)) return;
    if (target.dataset.collapse) {
      const prop = target.dataset.collapse;
      const checked = target.checked;
      this._updateConfig((cfg) => {
        if (checked) cfg[prop] = true;
        else delete cfg[prop];
      });
      this._sync();
      return;
    }
    if (target.dataset.toggle) {
      const prop = target.dataset.toggle;
      const checked = target.checked;
      this._updateConfig((cfg) => {
        if (checked) delete cfg[prop];
        else cfg[prop] = false;
      });
      this._sync();
      return;
    }
    if (target.dataset.entityKey) {
      this._setEntity(target.dataset.entityKey, target.value);
      this._refreshStatuses();
    }
  }

  _handleClick(ev) {
    const el =
      ev.target instanceof Element
        ? ev.target.closest("[data-action], [data-color]")
        : null;
    if (!el) return;
    if (el.dataset.color) {
      this._setTopLevel("color", el.dataset.color);
      this._sync();
    } else if (el.dataset.action === "reset-entities") {
      this._prefixNote = null;
      this._programNote = null;
      this._updateConfig((cfg) => {
        delete cfg.entities;
      });
      this._sync();
    } else if (el.dataset.action === "apply-prefix") {
      this._applyPrefix();
    } else if (el.dataset.action === "add-program") {
      this._addProgram();
    }
  }

  /** Añade un programa extra con sus dos entidades de duración (min/seg). */
  _addProgram() {
    const root = this.shadowRoot;
    const input = root.querySelector("[data-program-input]");
    const lang = this._lang();
    const rawName = String(input ? input.value : this._programDraft || "").trim();

    if (!rawName) {
      this._programDraft = input ? input.value : "";
      this._programNote = { text: t(lang, "editor_add_program_empty"), warn: true };
      this._sync();
      this.shadowRoot.querySelector("[data-program-input]")?.focus();
      return;
    }

    const slug = slugifyProgram(rawName);
    const resolved = resolveConfig(this._config);
    const minKey = `duracion_${slug}_min`;
    const segKey = `duracion_${slug}_seg`;
    if (resolved.entities[minKey] || resolved.entities[segKey]) {
      this._programDraft = rawName;
      this._programNote = {
        text: t(lang, "editor_add_program_exists", { name: rawName }),
        warn: true,
      };
      this._sync();
      return;
    }

    const prefix = entityPrefix(resolved.entities);
    const minEntity = prefix ? `input_number.${prefix}_${slug}_duracion_min` : "";
    const segEntity = prefix ? `input_number.${prefix}_${slug}_duracion_seg` : "";
    this._programDraft = "";
    this._programNote = {
      text: t(lang, "editor_add_program_added", { name: rawName }),
      warn: false,
    };
    this._updateConfig((cfg) => {
      const entities =
        cfg.entities && typeof cfg.entities === "object" && !Array.isArray(cfg.entities)
          ? { ...cfg.entities }
          : {};
      entities[minKey] = minEntity;
      entities[segKey] = segEntity;
      cfg.entities = entities;
    });
    this._sync();
  }

  /** Rellena las entidades estándar a partir de un prefijo (modo Personalizado). */
  _applyPrefix() {
    const root = this.shadowRoot;
    const input = root.querySelector("[data-prefix-input]");
    const lang = this._lang();
    const prefix = normalizeEntityPrefix(input ? input.value : this._prefixDraft);
    const generated = entitiesFromPrefix(prefix);
    if (!generated) {
      this._prefixDraft = input ? input.value : "";
      this._prefixNote = { text: t(lang, "editor_prefix_empty"), warn: true };
      this._sync();
      const nextInput = this.shadowRoot.querySelector("[data-prefix-input]");
      if (nextInput) nextInput.focus();
      return;
    }

    this._prefixDraft = prefix;
    if (input) input.value = prefix;
    this._programNote = null;
    this._prefixNote = {
      text: t(lang, "editor_prefix_applied", { prefix }),
      warn: false,
    };
    const current = resolveConfig(this._config);
    const boton = current.entities.boton || "";
    this._updateConfig((cfg) => {
      const entities = {};
      if (boton) entities.boton = boton;
      cfg.preset = "custom";
      cfg.entities = { ...entities, ...generated };
      if (!cfg.title) cfg.title = prefix.charAt(0).toUpperCase() + prefix.slice(1);
    });
    this._sync();
  }

  _setPreset(next) {
    const current = resolveConfig(this._config);
    if (next === current.preset) return;
    this._programNote = null;
    this._programDraft = "";
    if (next === "custom") {
      const preserved = {};
      for (const [key, value] of Object.entries(current.entities)) {
        if (value) preserved[key] = value;
      }
      this._updateConfig((cfg) => {
        cfg.preset = "custom";
        if (Object.keys(preserved).length) cfg.entities = preserved;
        else delete cfg.entities;
      });
      return;
    }
    this._updateConfig((cfg) => {
      delete cfg.entities;
      delete cfg.color;
      if (next === DEFAULT_PRESET) delete cfg.preset;
      else cfg.preset = next;
    });
  }

  _setTopLevel(prop, rawValue) {
    const value = String(rawValue ?? "").trim();
    const resolved = resolveConfig(this._config);
    const meta = PRESET_META[resolved.preset] || PRESET_META.custom;
    this._updateConfig((cfg) => {
      if (prop === "title") {
        if (!value) delete cfg.title;
        else cfg.title = value;
      } else if (prop === "icon") {
        if (!value || value === meta.icon) delete cfg.icon;
        else cfg.icon = value;
      } else if (prop === "color") {
        if (!value || value === meta.tone) delete cfg.color;
        else cfg.color = value;
      } else if (prop === "language") {
        if (!value || value === "auto") delete cfg.language;
        else cfg.language = value;
      } else if (prop === "storage_key") {
        if (!value) delete cfg.storage_key;
        else cfg.storage_key = value;
      }
    });
  }

  _setEntity(key, rawValue) {
    const value = String(rawValue ?? "").trim();
    const resolved = resolveConfig(this._config);
    const defaults = presetDefaults(resolved.preset);
    const defaultValue = defaults[key] ?? "";
    const dynamic = !ENTITY_KEYS.includes(key);
    this._updateConfig((cfg) => {
      const entities =
        cfg.entities && typeof cfg.entities === "object" && !Array.isArray(cfg.entities)
          ? { ...cfg.entities }
          : {};
      if (dynamic) {
        if (value) entities[key] = value;
        else delete entities[key];
      } else if (value === defaultValue) {
        delete entities[key];
      } else {
        entities[key] = value;
      }
      if (Object.keys(entities).length) cfg.entities = entities;
      else delete cfg.entities;
    });
  }
}

if (!customElements.get(EDITOR_TAG)) {
  customElements.define(EDITOR_TAG, ApplianceCardEditor);
}

export { ApplianceCardEditor };
