/* Dev preview harness: mocks the pieces of Home Assistant that the card uses. */

const params = new URLSearchParams(location.search);
const scenario = params.get("scenario") || "running";
const theme = params.get("theme") || "light";
const lang = params.get("lang") || "es";
const view = params.get("view") || "card";
const preset = params.get("preset") || "lavadora";
document.body.className = `theme-${theme}`;

if (params.get("w")) {
  document.documentElement.style.setProperty("--preview-width", `${params.get("w")}px`);
}

// --- ha-icon stub (MDI SVG paths from dev/icons.json) ----------------------

const MDI = await (await fetch("./icons.json")).json();

class MockHaIcon extends HTMLElement {
  static get observedAttributes() {
    return ["icon"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this._render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this._render();
  }

  _render() {
    const icon = this.getAttribute("icon") || "";
    const name = icon.startsWith("mdi:") ? icon.slice(4) : icon;
    const path = MDI[name];
    const style = `<style>:host{display:inline-flex;flex:none;align-items:center;justify-content:center;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)}svg{display:block;width:100%;height:100%;fill:currentColor}</style>`;
    this.shadowRoot.innerHTML = path
      ? `${style}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"></path></svg>`
      : style;
  }
}
customElements.define("ha-icon", MockHaIcon);

// --- Mock Home Assistant data ----------------------------------------------

const prefix = ["lavavajillas", "secadora"].includes(preset) ? preset : "lavadora";
const plural = { lavadora: "lavadoras", lavavajillas: "lavavajillas", secadora: "secadoras" }[prefix];
const capitalized = prefix.charAt(0).toUpperCase() + prefix.slice(1);

const IDS = {
  power: `switch.${prefix}`,
  boton: `switch.boton_${prefix}`,
  timer: `timer.${prefix}_tiempo`,
  programa: `input_select.${prefix}_programa`,
  auto_hoy: `input_boolean.${prefix}_auto_hoy`,
  auto_manana: `input_boolean.${prefix}_auto_manana`,
  auto_horas: `input_boolean.${prefix}_horas`,
  hora: `input_datetime.${prefix}_horas`,
  potencia: `sensor.${prefix}_power`,
  consumo_hoy: `sensor.${prefix}_consumo_diario`,
  consumo_mes: `sensor.${prefix}_consumo_mensual`,
  ciclos_mes: `counter.numero_${plural}_mes`,
  d_normal_min: `input_number.${prefix}_normal_duracion_min`,
  d_normal_seg: `input_number.${prefix}_normal_duracion_seg`,
  d_express_min: `input_number.${prefix}_express_duracion_min`,
  d_express_seg: `input_number.${prefix}_express_duracion_seg`,
};

function presetEntities() {
  return {
    power: IDS.power,
    boton: preset === "lavadora" ? IDS.boton : "",
    timer: IDS.timer,
    programa: IDS.programa,
    auto_hoy: IDS.auto_hoy,
    auto_manana: IDS.auto_manana,
    auto_horas: IDS.auto_horas,
    hora: IDS.hora,
    potencia: IDS.potencia,
    consumo_hoy: IDS.consumo_hoy,
    consumo_mes: IDS.consumo_mes,
    ciclos_mes: IDS.ciclos_mes,
    duracion_normal_min: IDS.d_normal_min,
    duracion_normal_seg: IDS.d_normal_seg,
    duracion_express_min: IDS.d_express_min,
    duracion_express_seg: IDS.d_express_seg,
  };
}

const FRIENDLY = {
  power: capitalized,
  boton: `Botón ${prefix}`,
  timer: `Tiempo ${prefix}`,
  programa: `Programa ${prefix}`,
  auto_hoy: "Auto hoy",
  auto_manana: "Auto mañana",
  auto_horas: "Horas",
  hora: `Hora ON ${prefix}`,
  potencia: `Potencia ${prefix}`,
  consumo_hoy: "Consumo diario",
  consumo_mes: "Consumo mensual",
  ciclos_mes: `${capitalized} mes`,
  d_normal_min: "Normal duración min",
  d_normal_seg: "Normal duración seg",
  d_express_min: "Express duración min",
  d_express_seg: "Express duración seg",
};

const UNITS = { potencia: "W", consumo_hoy: "kWh", consumo_mes: "kWh" };

const NUMBER_ATTRS = {
  d_normal_min: { min: 0, max: 120, step: 1 },
  d_normal_seg: { min: 0, max: 59, step: 1 },
  d_express_min: { min: 0, max: 120, step: 1 },
  d_express_seg: { min: 0, max: 59, step: 1 },
};

function baseValues() {
  return {
    power: "off",
    boton: "off",
    timer: "idle",
    programa: "Normal",
    auto_hoy: "off",
    auto_manana: "off",
    auto_horas: "off",
    hora: "03:00:00",
    potencia: "0",
    consumo_hoy: "1.25",
    consumo_mes: "25.40",
    ciclos_mes: "12",
    d_normal_min: "90",
    d_normal_seg: "0",
    d_express_min: "30",
    d_express_seg: "0",
  };
}

let timerAttrs = { duration: "1:30:00" };
let failCalls = scenario === "error" || params.get("fail") === "1";

function scenarioValues(name) {
  if (name === "empty") return {};
  const values = baseValues();
  switch (name) {
    case "running":
    case "error":
      Object.assign(values, {
        power: "on",
        timer: "active",
        potencia: "1846.2",
        consumo_hoy: "1.40",
        ciclos_mes: "13",
      });
      timerAttrs = {
        duration: "1:30:00",
        finishes_at: new Date(Date.now() + (52 * 60 + 34) * 1000 + 500).toISOString(),
      };
      break;
    case "paused":
      Object.assign(values, { timer: "paused", programa: "Normal" });
      timerAttrs = { duration: "1:30:00", remaining: "0:42:15" };
      break;
    case "scheduled_hoy":
      Object.assign(values, { auto_hoy: "on", programa: "Normal" });
      break;
    case "scheduled_manana":
      Object.assign(values, { auto_manana: "on", programa: "Normal" });
      break;
    case "scheduled_horas":
      Object.assign(values, { auto_horas: "on", programa: "Express", hora: "03:00:00" });
      break;
    case "scheduled_horas_late":
      Object.assign(values, { auto_horas: "on", programa: "Normal", hora: "03:00:00" });
      break;
    case "unavailable":
      Object.assign(values, {
        power: "unavailable",
        potencia: "unavailable",
        timer: "idle",
      });
      break;
    case "off":
    default:
      break;
  }
  return values;
}

const values = scenarioValues(scenario);
let states = buildStates(values);

function buildStates(vals) {
  const out = {};
  for (const [key, state] of Object.entries(vals)) {
    const entityId = IDS[key];
    if (!entityId) continue;
    const attributes = { friendly_name: FRIENDLY[key] };
    if (UNITS[key]) attributes.unit_of_measurement = UNITS[key];
    if (NUMBER_ATTRS[key]) Object.assign(attributes, NUMBER_ATTRS[key]);
    if (key === "programa") attributes.options = ["Normal", "Express"];
    if (key === "timer") Object.assign(attributes, timerAttrs);
    out[entityId] = {
      entity_id: entityId,
      state,
      attributes,
      last_changed: new Date().toISOString(),
      last_updated: new Date().toISOString(),
    };
  }
  return out;
}

const calls = [];
window.__calls = calls;

// --- Mock Home Assistant per-user frontend data (frontend/get|set_user_data) ---
// Stored apart from the card's own localStorage cache to emulate the HA profile
// (so tests can clear the local cache and check that the profile state is used).
const USER_DATA_KEY = "ac-dev-user-data";
const wsCalls = [];
window.__wsCalls = wsCalls;

function readUserData() {
  try {
    return JSON.parse(window.localStorage.getItem(USER_DATA_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeUserData(store) {
  try {
    window.localStorage.setItem(USER_DATA_KEY, JSON.stringify(store));
  } catch {
    /* ignore */
  }
}

const hass = {
  language: lang,
  locale: { language: { es: "es-ES", en: "en-GB", ca: "ca-ES" }[lang] || "es-ES" },
  states,
  user: { is_admin: true, name: "Dev" },
  callService: async (domain, service, data = {}) => {
    calls.push({ domain, service, data: { ...data } });
    await new Promise((resolve) => setTimeout(resolve, 280));
    if (failCalls) throw new Error("Service call failed (simulated)");
    applyService(domain, service, data);
    pushHass();
  },
  callWS: async (msg = {}) => {
    wsCalls.push({ type: msg.type, key: msg.key, value: msg.value });
    if (msg.type === "frontend/get_user_data") {
      const store = readUserData();
      return { value: msg.key in store ? store[msg.key] : null };
    }
    if (msg.type === "frontend/set_user_data") {
      const store = readUserData();
      if (msg.value === null || msg.value === undefined) delete store[msg.key];
      else store[msg.key] = msg.value;
      writeUserData(store);
      return null;
    }
    return {};
  },
  connection: { subscribeEvents: async () => () => {}, subscribeMessage: async () => () => {} },
};
window.__hass = hass;

function setState(key, state) {
  const id = IDS[key];
  const prev = states[id];
  if (!prev) return;
  states = {
    ...states,
    [id]: { ...prev, state: String(state), last_updated: new Date().toISOString() },
  };
}

function applyService(domain, service, data) {
  const id = data.entity_id;
  const key = Object.keys(IDS).find((k) => IDS[k] === id);
  if (!key) return;

  if (domain === "input_number" && service === "set_value") {
    setState(key, Number(data.value));
    return;
  }
  if (domain === "input_select" && service === "select_option") {
    setState(key, data.option);
    return;
  }
  if (domain === "input_boolean" && (service === "turn_on" || service === "turn_off")) {
    const on = service === "turn_on";
    setState(key, on ? "on" : "off");
    // Node-RED keeps the three schedule modes exclusive.
    if (on && key.startsWith("auto_")) {
      for (const other of ["auto_hoy", "auto_manana", "auto_horas"]) {
        if (other !== key) setState(other, "off");
      }
    }
    return;
  }
  if (domain === "switch" && (service === "turn_on" || service === "turn_off")) {
    if (key === "boton") {
      // The template switch state is unreliable and normally reports "off".
      setState("boton", "off");
      return;
    }
    const on = service === "turn_on";
    setState(key, on ? "on" : "off");
    if (key === "power") setState("potencia", on ? "1875.4" : "0");
  }
}

function pushHass() {
  hass.states = states;
  window.__hass = hass;
  window.__states = states;
  if (card) card.hass = hass;
  if (editor) editor.hass = hass;
}

// --- Config ----------------------------------------------------------------

let config = {};
const configParam = params.get("config");
if (configParam) {
  try {
    config = JSON.parse(configParam);
  } catch {
    config = {};
  }
} else if (preset === "custom") {
  config = { preset: "custom" };
  if (params.get("keep") === "1") config.entities = presetEntities();
} else {
  config = { preset };
}
if (params.get("title")) config.title = params.get("title");
const hide = (params.get("hide") || "").split(",").filter(Boolean);
for (const part of hide) {
  if (part === "programs") config.show_programs = false;
  if (part === "durations") config.show_durations = false;
  if (part === "controls") config.show_controls = false;
  if (part === "schedule") config.show_schedule = false;
  if (part === "energy") config.show_energy = false;
}
if (scenario === "unavailable_boton") {
  config.entities = { ...(config.entities || {}), boton: "switch.boton_inexistente" };
}

// --- Bootstrap -------------------------------------------------------------

await import("../dist/appliance-card.js");

let card = null;
let editor = null;

if (view === "editor") {
  const host = document.getElementById("editor-host");
  host.hidden = false;
  editor = document.createElement("appliance-card-editor");
  editor.hass = hass;
  editor.setConfig(config);
  editor.addEventListener("config-changed", (e) => {
    window.__editorConfig = e.detail.config;
    // Mimic Home Assistant echoing the new config back to the editor.
    editor.setConfig(e.detail.config);
  });
  host.append(editor);
  window.__editor = editor;
  const openGroups = (params.get("groups") || "").split(",").filter(Boolean);
  for (const group of openGroups) {
    editor.shadowRoot.querySelector(`details[data-group="${group}"]`)?.setAttribute("open", "");
  }
} else {
  card = document.createElement("appliance-card");
  card.setConfig(config);
  card.hass = hass;
  document.getElementById("root").append(card);
  window.__card = card;
}

// Optional live power updates (like a chatty power sensor) to verify that the
// duration editor keeps focus/draft while hass keeps pushing new states.
if (params.get("live") === "1") {
  let watt = 1850;
  setInterval(() => {
    watt += 2 + Math.random() * 5;
    setState("potencia", watt.toFixed(1));
    pushHass();
  }, 1000);
}

// Wait for the first render, then optionally trigger interactions.
await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

if (card) {
  if (params.get("edit") === "1") {
    card.shadowRoot.querySelector('[data-action="open-edit"]')?.click();
  }
  const clickSel = params.get("click");
  if (clickSel) {
    card.shadowRoot.querySelector(clickSel)?.click();
  }
}

window.__ready = true;
