import { ACCENT_COLORS } from "./constants.js";

const ACCENT_RULES = ACCENT_COLORS.map(
  (color) =>
    `.card.${color.id} { --accent: ${color.accent}; --grad: linear-gradient(135deg, ${color.stops[0]}, ${color.stops[1]} 52%, ${color.stops[2]}); }`
).join("\n  ");

export const CARD_CSS = `
  :host {
    --ac-text: var(--primary-text-color, #1f2937);
    --ac-muted: var(--secondary-text-color, #6b7280);
    --ac-card: var(--ha-card-background, var(--card-background-color, #ffffff));
    --ac-fill: color-mix(in srgb, var(--ac-text) 5%, transparent);
    --ac-fill-strong: color-mix(in srgb, var(--ac-text) 9%, transparent);
    --ac-line: color-mix(in srgb, var(--ac-text) 10%, transparent);
    --ac-green: #10b981;
    --ac-cyan: #06b6d4;
    --ac-blue: #3b82f6;
    --ac-violet: #8b5cf6;
    --ac-amber: #f59e0b;
    --ac-red: #ef4444;
    --ac-grey: #94a3b8;
  }
  * { box-sizing: border-box; }
  ha-icon { display: inline-flex; pointer-events: none; }
  button { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  button:disabled { cursor: default; }
  button:focus-visible, input:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent, #0ea5e9) 70%, transparent); outline-offset: 2px; }
  .entity-link { transition: background .2s, border-color .2s, box-shadow .2s, transform .08s; }
  .entity-link:hover:not(:disabled) { background: var(--ac-fill-strong); }
  .entity-link:active:not(:disabled) { transform: scale(.98); }

  .card {
    position: relative;
    overflow: hidden;
    padding: 16px 18px 18px;
    color: var(--ac-text);
    background: var(--ac-card);
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--ac-line));
    border-radius: var(--ha-card-border-radius, 24px);
    box-shadow: var(--ha-card-box-shadow, none);
    container-type: inline-size;
    font-size: 14px;
    line-height: 1.3;
    --accent: #0ea5e9;
    --grad: linear-gradient(135deg, #06b6d4, #0ea5e9 52%, #6366f1);
  }
  ${ACCENT_RULES}
  .card.editing { min-height: 460px; }

  /* Header ---------------------------------------------------------------- */
  .head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
  .logo {
    position: relative;
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 14px;
    color: #fff;
    background: var(--grad);
    box-shadow: 0 6px 16px color-mix(in srgb, var(--accent) 36%, transparent);
    --mdc-icon-size: 25px;
  }
  .logo.live::after {
    content: "";
    position: absolute;
    inset: -4px;
    border-radius: 18px;
    border: 2px solid color-mix(in srgb, var(--accent) 55%, transparent);
    animation: ac-pulse 2.4s ease-out infinite;
  }
  .titles { min-width: 0; }
  .title {
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.2px;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .subtitle {
    margin-top: 1px;
    font-size: 12px;
    color: var(--ac-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
    padding: 6px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    color: color-mix(in oklab, var(--tone) 74%, var(--ac-text));
    background: color-mix(in srgb, var(--tone) 13%, transparent);
    border: 1px solid color-mix(in srgb, var(--tone) 22%, transparent);
  }
  .status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--tone); flex: none; }
  .status.green { --tone: var(--ac-green); }
  .status.violet { --tone: var(--ac-violet); }
  .status.amber { --tone: var(--ac-amber); }
  .status.grey { --tone: var(--ac-grey); }
  .status.red { --tone: var(--ac-red); }
  .status.green .status-dot { animation: ac-blink 1.6s ease-in-out infinite; }

  /* Notes / banners -------------------------------------------------------- */
  .note {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-top: 12px;
    padding: 9px 11px;
    border-radius: 13px;
    font-size: 12px;
    line-height: 1.4;
    color: color-mix(in oklab, var(--tone) 72%, var(--ac-text));
    background: color-mix(in srgb, var(--tone) 11%, transparent);
    border: 1px solid color-mix(in srgb, var(--tone) 22%, transparent);
  }
  .note ha-icon { flex: none; margin-top: 1px; --mdc-icon-size: 16px; }
  .note-text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .note.warn { --tone: var(--ac-amber); }
  .note.error { --tone: var(--ac-red); }
  .note.ok { --tone: var(--ac-green); }
  .icon-btn {
    display: grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    color: inherit;
    background: transparent;
    --mdc-icon-size: 16px;
  }
  .icon-btn:hover { background: var(--ac-fill-strong); }
  .note .icon-btn { width: 22px; height: 22px; margin: -2px -4px 0 0; }

  /* Hero ------------------------------------------------------------------- */
  .hero { display: flex; flex-direction: column; align-items: center; margin-top: 10px; }
  .gauge-wrap {
    position: relative;
    display: block;
    width: 172px;
    height: 172px;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
  }
  .gauge { display: block; width: 100%; height: 100%; transform: rotate(-90deg); }
  .gauge-track { fill: none; stroke: var(--ac-fill-strong); stroke-width: 11; }
  .gauge-arc {
    fill: none;
    stroke: url(#acGauge);
    stroke-width: 11;
    stroke-linecap: round;
    transition: stroke-dashoffset .6s cubic-bezier(.22, .61, .36, 1);
  }
  #acGauge .ga { stop-color: #10b981; }
  #acGauge .gb { stop-color: #0ea5e9; }
  .gauge-wrap.paused #acGauge .ga { stop-color: #f59e0b; }
  .gauge-wrap.paused #acGauge .gb { stop-color: #fbbf24; }
  .gauge-center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 0 16px;
    pointer-events: none;
  }
  .gauge-value {
    font-size: 36px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: -1px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .gauge-value.len-6 { font-size: 30px; }
  .gauge-value.len-7 { font-size: 26px; letter-spacing: -0.6px; }
  .gauge-value.len-8 { font-size: 22px; letter-spacing: -0.4px; }
  .gauge-label {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--ac-muted);
    white-space: nowrap;
  }
  .gauge-wrap.run .gauge-label { color: color-mix(in oklab, var(--ac-green) 68%, var(--ac-text)); }
  .gauge-wrap.paused .gauge-value,
  .gauge-wrap.paused .gauge-label { color: color-mix(in oklab, var(--ac-amber) 74%, var(--ac-text)); }
  .gauge-wrap.scheduled .gauge-value { color: color-mix(in oklab, var(--ac-violet) 76%, var(--ac-text)); }
  .gauge-wrap.scheduled .gauge-label { color: color-mix(in oklab, var(--ac-violet) 68%, var(--ac-text)); }
  .hero-sub {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex-wrap: wrap;
    margin-top: 8px;
    min-height: 18px;
    font-size: 12.5px;
    line-height: 1.35;
    text-align: center;
    color: var(--ac-muted);
  }
  .hero-sub ha-icon { flex: none; --mdc-icon-size: 15px; }

  /* Sections --------------------------------------------------------------- */
  .section { margin-top: 16px; }
  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 30px;
    margin-bottom: 8px;
    cursor: pointer;
  }
  .section-title {
    flex: none;
    margin: 0;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .09em;
    text-transform: uppercase;
    color: var(--ac-muted);
    white-space: nowrap;
  }
  .section-actions {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
    flex: 1 1 auto;
    min-width: 0;
  }
  .section-btn {
    display: grid;
    place-items: center;
    flex: none;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 9px;
    color: var(--ac-muted);
    background: var(--ac-fill);
    --mdc-icon-size: 18px;
    transition: background .2s, color .2s;
  }
  .section-head:hover .section-btn { background: var(--ac-fill-strong); color: var(--ac-text); }
  .section.collapsed .section-head { margin-bottom: 0; }

  /* Píldoras de resumen en cabeceras plegadas ------------------------------ */
  .count-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: 0 1 auto;
    min-width: 0;
    padding: 4px 8px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--ac-muted);
    background: var(--ac-fill);
  }
  .count-chip ha-icon { flex: none; --mdc-icon-size: 12px; }
  .count-chip-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .count-chip.tone-green { --tone: var(--ac-green); }
  .count-chip.tone-amber { --tone: var(--ac-amber); }
  .count-chip.tone-red { --tone: var(--ac-red); }
  .count-chip.tone-grey { --tone: var(--ac-grey); }
  .count-chip.tone-violet { --tone: var(--ac-violet); }
  .count-chip.tone-cyan { --tone: var(--ac-cyan); }
  .count-chip.tone-accent { --tone: var(--accent); }
  .count-chip.tone-green,
  .count-chip.tone-amber,
  .count-chip.tone-red,
  .count-chip.tone-grey,
  .count-chip.tone-violet,
  .count-chip.tone-cyan,
  .count-chip.tone-accent {
    color: color-mix(in oklab, var(--tone) 74%, var(--ac-text));
    background: color-mix(in srgb, var(--tone) 13%, transparent);
  }
  .edit-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: none;
    padding: 5px 10px 5px 8px;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--accent) 24%, transparent);
    background: color-mix(in srgb, var(--accent) 10%, transparent);
    color: color-mix(in oklab, var(--accent) 76%, var(--ac-text));
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1;
    transition: background .2s, transform .08s;
  }
  .edit-pill ha-icon { --mdc-icon-size: 14px; }
  .edit-pill:hover:not(:disabled) { background: color-mix(in srgb, var(--accent) 18%, transparent); }
  .edit-pill:active:not(:disabled) { transform: scale(.97); }

  /* Programs --------------------------------------------------------------- */
  .segmented { display: grid; grid-template-columns: repeat(auto-fit, minmax(104px, 1fr)); gap: 8px; }
  .seg {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 54px;
    padding: 9px 8px;
    border: 1px solid transparent;
    border-radius: 16px;
    background: var(--ac-fill);
    text-align: center;
    transition: background .2s, border-color .2s, box-shadow .2s, transform .08s;
  }
  .seg:hover:not(:disabled):not(.active) { background: var(--ac-fill-strong); }
  .seg:active:not(:disabled) { transform: scale(.98); }
  .seg-name { font-size: 13.5px; font-weight: 600; line-height: 1.2; }
  .seg-dur { font-size: 11px; font-weight: 500; line-height: 1.2; color: var(--ac-muted); }
  .seg.active {
    color: #fff;
    background: var(--grad);
    border-color: transparent;
    box-shadow: 0 4px 14px color-mix(in srgb, var(--accent) 35%, transparent);
  }
  .seg.active .seg-dur { color: rgba(255, 255, 255, .86); }
  .seg.busy { opacity: .65; }
  .seg:disabled { opacity: .5; }

  /* Controls --------------------------------------------------------------- */
  .controls { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
  .control {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    min-height: 58px;
    padding: 10px 12px;
    overflow: hidden;
    border: 1px solid transparent;
    border-radius: 16px;
    background: var(--ac-fill);
    text-align: left;
    transition: background .2s, border-color .2s, box-shadow .2s, transform .08s;
  }
  .control:hover:not(:disabled):not(.pressing) { background: var(--ac-fill-strong); }
  .control:active:not(:disabled):not(.pressing) { transform: scale(.985); }
  .control:disabled { opacity: .55; }
  .control-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 11px;
    background: var(--ac-fill-strong);
    color: var(--ac-muted);
    transition: background .2s, color .2s;
    --mdc-icon-size: 19px;
  }
  .control-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
  .control-label {
    font-size: 11px;
    font-weight: 600;
    line-height: 1.25;
    color: var(--ac-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .control-value {
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .control.busy { opacity: .78; }
  .control.power.on {
    background: color-mix(in srgb, var(--ac-green) 11%, transparent);
    border-color: color-mix(in srgb, var(--ac-green) 28%, transparent);
  }
  .control.power.on .control-icon {
    background: color-mix(in srgb, var(--ac-green) 18%, transparent);
    color: color-mix(in oklab, var(--ac-green) 74%, var(--ac-text));
  }
  .control.boton .control-icon {
    background: color-mix(in srgb, var(--accent) 14%, transparent);
    color: color-mix(in oklab, var(--accent) 76%, var(--ac-text));
  }
  .control.boton.pressing {
    background: var(--grad);
    border-color: transparent;
    color: #fff;
    box-shadow: 0 8px 20px color-mix(in srgb, var(--accent) 38%, transparent);
  }
  .control.boton.pressing .control-icon {
    background: rgba(255, 255, 255, .22);
    color: #fff;
    animation: ac-tap .55s ease;
  }
  .control.boton.pressing .control-label { color: rgba(255, 255, 255, .82); }
  .control.boton.pressing .control-value { color: #fff; animation: ac-blink 1s ease-in-out infinite; }
  .control.boton.pressing::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    border: 2px solid rgba(255, 255, 255, .65);
    animation: ac-burst .9s ease-out infinite;
    pointer-events: none;
  }

  .mini-switch {
    position: relative;
    flex: none;
    width: 34px;
    height: 20px;
    border-radius: 999px;
    background: var(--ac-fill-strong);
    transition: background .2s;
  }
  .mini-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--ac-card);
    box-shadow: 0 1px 3px rgba(0, 0, 0, .3);
    transition: transform .22s cubic-bezier(.3, 1.4, .5, 1), background .2s;
  }
  .on > .mini-switch, .on .mini-switch { background: var(--tone-on, var(--ac-green)); }
  .mini-switch.on { background: var(--ac-green); }
  .mini-switch.on .mini-knob { transform: translateX(14px); background: #fff; }

  /* Schedule --------------------------------------------------------------- */
  .sched-block + .sched-block { margin-top: 12px; }
  .sched-head {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 0 2px 6px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: .07em;
    text-transform: uppercase;
    line-height: 1.3;
    color: var(--ac-muted);
  }
  .sched-head ha-icon { flex: none; --mdc-icon-size: 14px; }
  .sched-block.best .sched-head ha-icon { color: color-mix(in oklab, var(--ac-green) 72%, var(--ac-text)); }
  .sched-block.time .sched-head ha-icon { color: color-mix(in oklab, var(--ac-violet) 72%, var(--ac-text)); }
  .schedule { display: grid; grid-template-columns: repeat(var(--cols, 2), minmax(0, 1fr)); gap: 8px; }
  .sched {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 2px;
    min-width: 0;
    min-height: 86px;
    padding: 10px;
    border: 1px solid transparent;
    border-radius: 16px;
    background: var(--ac-fill);
    text-align: left;
    transition: background .2s, border-color .2s, transform .08s;
  }
  .sched:hover:not(:disabled):not(.on) { background: var(--ac-fill-strong); }
  .sched:active:not(:disabled) { transform: scale(.98); }
  .sched:disabled { opacity: .5; }
  .sched.on {
    background: color-mix(in srgb, var(--ac-violet) 12%, transparent);
    border-color: color-mix(in srgb, var(--ac-violet) 30%, transparent);
  }
  .sched.busy { opacity: .7; }
  .sched-top { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin-bottom: 6px; }
  .sched-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: var(--ac-fill-strong);
    color: var(--ac-muted);
    transition: background .2s, color .2s;
    --mdc-icon-size: 18px;
  }
  .sched.on .sched-icon {
    background: color-mix(in srgb, var(--ac-violet) 18%, transparent);
    color: color-mix(in oklab, var(--ac-violet) 78%, var(--ac-text));
  }
  .sched-name { font-size: 13px; font-weight: 600; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sched-desc { font-size: 11px; line-height: 1.3; color: var(--ac-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .time-tile .sched-top { justify-content: flex-start; gap: 8px; }
  .time-tile .sched-time {
    font-size: 20px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: -0.3px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .time-tile .sched-icon {
    background: color-mix(in srgb, var(--ac-violet) 13%, transparent);
    color: color-mix(in oklab, var(--ac-violet) 74%, var(--ac-text));
  }
  .time-tile .sched-desc {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
    line-height: 1.25;
  }
  .tile-chevron { flex: none; margin-left: auto; color: var(--ac-muted); --mdc-icon-size: 18px; }
  /* En el bloque horario, la descripción queda alineada abajo en ambos tiles. */
  .sched-block.time .sched-desc { margin-top: auto; }

  /* Energy metrics --------------------------------------------------------- */
  .metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .metric {
    display: block;
    width: 100%;
    min-width: 0;
    padding: 9px 10px 10px;
    border: 0;
    border-radius: 15px;
    background: var(--ac-fill);
    text-align: left;
  }
  .metric-top {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--ac-muted);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: .04em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .metric-top ha-icon { flex: none; --mdc-icon-size: 13px; }
  .metric-top span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .metric-value {
    display: block;
    margin-top: 3px;
    font-size: 21px;
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.3px;
    white-space: nowrap;
  }
  .metric-value .unit { margin-left: 3px; font-size: 11.5px; font-weight: 600; letter-spacing: 0; color: var(--ac-muted); }
  .metric-value.na { color: var(--ac-muted); font-weight: 600; }

  /* Empty state ------------------------------------------------------------ */
  .empty { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 26px 10px 10px; text-align: center; }
  .empty .logo { width: 48px; height: 48px; border-radius: 16px; }
  .empty-text { max-width: 330px; font-size: 13px; line-height: 1.5; color: var(--ac-muted); }

  /* Duration editor overlay ------------------------------------------------ */
  .edit-layer { position: absolute; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center; padding: 14px; }
  .edit-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(15, 23, 42, .42);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    cursor: pointer;
  }
  .edit-dialog {
    position: relative;
    width: 100%;
    max-width: 380px;
    max-height: 100%;
    overflow: auto;
    padding: 16px;
    border-radius: 20px;
    background: var(--ac-card);
    border: 1px solid var(--ac-line);
    box-shadow: 0 18px 48px rgba(0, 0, 0, .28);
    outline: none;
  }
  .edit-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .edit-title-wrap { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
  .edit-title-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 11px;
    color: #fff;
    background: var(--grad);
    box-shadow: 0 4px 12px color-mix(in srgb, var(--accent) 32%, transparent);
    --mdc-icon-size: 19px;
  }
  .edit-title { font-size: 15px; font-weight: 700; line-height: 1.25; }
  .edit-hint { margin-top: 2px; font-size: 11.5px; line-height: 1.4; color: var(--ac-muted); }
  .edit-rows { display: flex; flex-direction: column; gap: 8px; margin-top: 14px; }
  .edit-row { padding: 10px 11px; border-radius: 15px; background: var(--ac-fill); }
  .edit-row-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
  .edit-row-name { font-size: 13px; font-weight: 600; }
  .edit-row-total { font-size: 11.5px; font-weight: 600; color: var(--ac-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .edit-parts { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: 6px 8px; }
  .stepper {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--ac-card) 55%, var(--ac-fill-strong));
    border: 1px solid transparent;
    transition: border-color .15s, box-shadow .15s;
  }
  .stepper:focus-within {
    border-color: color-mix(in srgb, var(--accent) 55%, transparent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 18%, transparent);
  }
  .part-unit {
    flex: none;
    min-width: 30px;
    margin-left: auto;
    padding-left: 4px;
    text-align: right;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: .04em;
    text-transform: uppercase;
    color: var(--ac-muted);
  }
  .step-btn {
    display: grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: var(--ac-text);
    --mdc-icon-size: 15px;
    transition: background .15s;
  }
  .step-btn:hover:not(:disabled) { background: var(--ac-fill-strong); }
  .step-btn:active:not(:disabled) { transform: scale(.94); }
  .step-btn:disabled { opacity: .3; }
  .step-input {
    width: 32px;
    min-width: 0;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: center;
    -moz-appearance: textfield;
    appearance: textfield;
  }
  .step-input::-webkit-outer-spin-button,
  .step-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  .step-input:disabled { opacity: .55; }
  .edit-error {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    margin-top: 10px;
    padding: 8px 10px;
    border-radius: 12px;
    font-size: 12px;
    line-height: 1.4;
    color: color-mix(in oklab, var(--ac-red) 74%, var(--ac-text));
    background: color-mix(in srgb, var(--ac-red) 11%, transparent);
  }
  .edit-error ha-icon { flex: none; margin-top: 1px; --mdc-icon-size: 15px; }
  .edit-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 9px 16px;
    border: 0;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.1;
    transition: background .2s, transform .08s, opacity .2s;
  }
  .btn ha-icon { --mdc-icon-size: 16px; }
  .btn:active:not(:disabled) { transform: scale(.97); }
  .btn:disabled { opacity: .55; }
  .btn.ghost { background: var(--ac-fill-strong); color: var(--ac-text); }
  .btn.ghost:hover:not(:disabled) { background: color-mix(in srgb, var(--ac-text) 14%, transparent); }
  .btn.primary {
    color: #fff;
    background: var(--grad);
    box-shadow: 0 4px 12px color-mix(in srgb, var(--accent) 34%, transparent);
  }
  .spin ha-icon { animation: ac-spin 1s linear infinite; }

  /* Container queries ------------------------------------------------------ */
  @container (min-width: 560px) {
    .metrics { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }
  @container (max-width: 340px) {
    .card { padding: 14px 14px 16px; }
    .sched { padding: 8px; min-height: 82px; }
    .sched-icon { width: 28px; height: 28px; border-radius: 9px; --mdc-icon-size: 16px; }
    .sched .mini-switch { width: 30px; height: 18px; }
    .sched .mini-knob { width: 14px; height: 14px; }
    .sched .mini-switch.on .mini-knob { transform: translateX(12px); }
    .sched-name { font-size: 12.5px; }
    .sched-desc { font-size: 10.5px; }
    .time-tile .sched-time { font-size: 18px; }
  }
  @container (max-width: 290px) {
    .schedule { grid-template-columns: minmax(0, 1fr); }
    .sched { min-height: 0; }
    .edit-parts { grid-template-columns: minmax(0, 1fr); }
  }

  @keyframes ac-pulse {
    0% { transform: scale(.96); opacity: .8; }
    70%, 100% { transform: scale(1.18); opacity: 0; }
  }
  @keyframes ac-blink { 50% { opacity: .35; } }
  @keyframes ac-spin { to { transform: rotate(360deg); } }
  @keyframes ac-tap {
    0% { transform: scale(1); }
    35% { transform: scale(.82); }
    70% { transform: scale(1.1); }
    100% { transform: scale(1); }
  }
  @keyframes ac-burst {
    0% { transform: scale(.94); opacity: .85; }
    100% { transform: scale(1.04); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }
`;

export const EDITOR_CSS = `
:host { display: block; }
.editor {
  display: flex; flex-direction: column; gap: 20px; padding: 4px 0 8px;
  color: var(--primary-text-color, #212121);
}
.section-title {
  margin: 0 0 8px 4px; font-size: 12px; font-weight: 600; letter-spacing: 0.06em;
  text-transform: uppercase; color: var(--secondary-text-color, #727272);
}
.section-desc {
  margin: -2px 4px 10px; font-size: 12px; line-height: 1.45;
  color: var(--secondary-text-color, #727272);
}
.sub-title {
  margin: 16px 0 8px 4px; font-size: 12px; font-weight: 600; letter-spacing: 0.06em;
  text-transform: uppercase; color: var(--secondary-text-color, #727272);
}
.field { display: flex; flex-direction: column; gap: 5px; margin: 0 0 14px; }
.field:last-child { margin-bottom: 0; }
.field-label { font-size: 13px; font-weight: 500; color: var(--primary-text-color, #212121); }
.field-help { font-size: 11.5px; line-height: 1.4; color: var(--secondary-text-color, #727272); }
.text-input {
  width: 100%; box-sizing: border-box; padding: 10px 12px;
  border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.35)); border-radius: 8px;
  background: rgba(127, 127, 127, 0.07); color: var(--primary-text-color, #212121);
  font: inherit; font-size: 14px; outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
}
.text-input::placeholder { color: var(--secondary-text-color, #727272); opacity: 0.7; }
select.text-input { cursor: pointer; }
select.text-input option { background: var(--card-background-color, #ffffff); color: var(--primary-text-color, #212121); }
.text-input:focus {
  border-color: var(--primary-color, #03a9f4); background: transparent;
  box-shadow: 0 0 0 1px var(--primary-color, #03a9f4);
}
.field-meta { display: flex; flex-direction: column; gap: 2px; font-size: 11.5px; line-height: 1.35; }
.field-status { color: var(--secondary-text-color, #727272); overflow-wrap: anywhere; }
.field-status.muted { opacity: 0.8; }
.field-status.warn { color: var(--warning-color, #ff9800); }
.field-status.error { color: var(--error-color, #f44336); }
.field-default { color: var(--secondary-text-color, #727272); opacity: 0.85; overflow-wrap: anywhere; }
.field-default[hidden] { display: none; }

/* Selector de color de acento */
.color-swatches { display: flex; flex-wrap: wrap; gap: 8px; padding: 2px 0; }
.swatch {
  position: relative; display: flex; align-items: center; justify-content: center;
  width: 32px; height: 32px; padding: 0; border: 0; border-radius: 50%;
  background: var(--sw-grad, var(--primary-color, #03a9f4)); color: #ffffff; cursor: pointer;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
  transition: transform 0.1s ease, box-shadow 0.15s ease;
}
.swatch ha-icon { --mdc-icon-size: 18px; opacity: 0; transform: scale(0.6); transition: opacity 0.12s ease, transform 0.12s ease; }
.swatch:hover { transform: scale(1.08); }
.swatch:active { transform: scale(0.96); }
.swatch:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
.swatch.active { box-shadow: 0 0 0 2px var(--card-background-color, #ffffff), 0 0 0 4px var(--sw-accent, var(--primary-color, #03a9f4)); }
.swatch.active ha-icon { opacity: 1; transform: scale(1); }

/* Filas con interruptor (secciones visibles) */
.checks {
  display: flex; flex-direction: column; gap: 2px; padding: 6px;
  border-radius: 14px; background: rgba(127, 127, 127, 0.07);
}
.mode-row {
  position: relative; display: flex; align-items: center; gap: 12px;
  padding: 8px; border-radius: 10px; cursor: pointer;
}
.mode-row:hover { background: rgba(127, 127, 127, 0.09); }
.mode-row input {
  position: absolute; width: 1px; height: 1px; margin: 0; padding: 0;
  opacity: 0; pointer-events: none;
}
.mode-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.mode-name { font-size: 14px; font-weight: 500; color: var(--primary-text-color, #212121); }
.mode-desc { font-size: 11.5px; line-height: 1.3; color: var(--secondary-text-color, #727272); }
.switch {
  position: relative; flex: none; width: 40px; height: 24px; border-radius: 999px;
  background: rgba(127, 127, 127, 0.45); transition: background 0.2s ease;
}
.switch::after {
  content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px;
  border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  transition: transform 0.2s ease;
}
.mode-row input:checked + .switch { background: var(--primary-color, #03a9f4); }
.mode-row input:checked + .switch::after { transform: translateX(16px); }
.mode-row input:focus-visible + .switch { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }

/* Grupos de entidades */
.groups { display: flex; flex-direction: column; gap: 8px; }
.group { border-radius: 12px; background: rgba(127, 127, 127, 0.07); overflow: hidden; }
.group-summary {
  list-style: none; display: flex; align-items: center; justify-content: space-between;
  gap: 10px; padding: 11px 12px; cursor: pointer; user-select: none;
  transition: background 0.15s ease;
}
.group-summary::-webkit-details-marker { display: none; }
.group-summary:hover { background: rgba(127, 127, 127, 0.07); }
.group-summary:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: -2px; border-radius: 10px; }
.group-title {
  display: flex; align-items: center; gap: 10px; min-width: 0;
  font-size: 14px; font-weight: 500; color: var(--primary-text-color, #212121);
}
.group-icon {
  width: 28px; height: 28px; border-radius: 50%; flex: none;
  display: flex; align-items: center; justify-content: center;
  background: rgba(127, 127, 127, 0.14); color: var(--secondary-text-color, #727272);
  --mdc-icon-size: 17px;
}
.group-tail { display: flex; align-items: center; gap: 6px; flex: none; }
.chevron {
  display: flex; color: var(--secondary-text-color, #727272);
  transition: transform 0.2s ease; --mdc-icon-size: 20px;
}
details[open] > summary .chevron { transform: rotate(90deg); }
.group-content { display: flex; flex-direction: column; gap: 10px; padding: 2px 12px 14px; }

/* Generador de entidades por prefijo (modo Personalizado) */
.prefix-box {
  display: flex; flex-direction: column; gap: 7px; margin: 0 0 10px; padding: 12px;
  border-radius: 12px; border: 1px dashed var(--divider-color, rgba(127, 127, 127, 0.4));
  background: rgba(127, 127, 127, 0.05);
}
.prefix-box[hidden] { display: none; }
.prefix-title {
  display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600;
  color: var(--primary-text-color, #212121);
}
.prefix-title ha-icon { --mdc-icon-size: 17px; color: var(--primary-color, #03a9f4); }
.prefix-row { display: flex; align-items: stretch; gap: 8px; }
.prefix-row .text-input { flex: 1; min-width: 0; }
.prefix-button {
  flex: none; padding: 0 14px; border: 0; border-radius: 8px; cursor: pointer;
  background: var(--primary-color, #03a9f4); color: var(--text-primary-color, #ffffff);
  font: inherit; font-size: 13px; font-weight: 600; white-space: nowrap;
  transition: filter 0.15s ease;
}
.prefix-button:hover { filter: brightness(1.06); }
.prefix-button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
.prefix-note { font-size: 11.5px; line-height: 1.4; color: var(--secondary-text-color, #727272); overflow-wrap: anywhere; }
.prefix-note.warn { color: var(--warning-color, #ff9800); }
.prefix-note[hidden] { display: none; }
.add-program {
  display: flex; flex-direction: column; gap: 7px; margin-top: 2px; padding-top: 12px;
  border-top: 1px dashed var(--divider-color, rgba(127, 127, 127, 0.3));
}
.group-content > .add-program:first-child { margin-top: 0; padding-top: 2px; border-top: 0; }
@media (max-width: 420px) {
  .prefix-row { flex-direction: column; }
  .prefix-button { padding: 10px 14px; }
}

.editor-footer { display: flex; justify-content: flex-end; }
.reset-button {
  padding: 8px 12px; border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.35));
  border-radius: 999px; background: transparent;
  color: var(--secondary-text-color, #727272);
  font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.reset-button:hover { background: rgba(127, 127, 127, 0.1); color: var(--primary-text-color, #212121); }
.reset-button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
`;
