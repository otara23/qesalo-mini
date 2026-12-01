// The accountant's panel - tab `acct` (plans/zaza-panel.md §7; Otar approved it 26.11.2026). One company's sheet:
// the month's declarations (each row's file state, the failing checks' reasons, the down-arrow cell = the file sent to
// the asker's own chat, the filed tick), the month before while it still matters, then the bookkeeping checks grouped -
// to do, could not read, in order, not checked yet - the other deadlines and the links to the tabs that hold the lists.
// The bot computes every state and every sentence (lib/acct-panel.mjs, asked by mini/functions/mini/acct.ts); this view
// only draws them. Labels come from mini/i18n (block acct); every data string arrives in the person's language.
// A line whose `go` is one of the viewer's tabs opens that tab (data-go, handled by mini/app.js); without, a plain line.
// Buttons: data-acct = tick | file | build, with data-id / data-want / data-month and the section's company in
// data-acct-co (never data-co: that is the header's company switch). One tap disables the sheet's buttons and loads the
// tab again with { acct: { do, company, id, want, month } }; the answer carries `done`, drawn as a banner on top.
// Under the both-companies scope the view is called once per company, as on every tab.
import { t, tOr, esc, num, card, mt, monthName } from "../ui.js?v=d614b14.202612011141";

let last = null;   // the action of the last tap (the banner's tick words when the answer does not say on / off)
const has = (me, go) => !!go && ((me && me.tabs) || []).includes(go);
const shape = (s) => `<span class="dot ${s}"></span>`;
// one line of a group: a tab the viewer has -> the row opens it (›); else a plain row
function line(me, x, s, cls = "") {
  const body = `${s ? shape(s) : ""}<div class="row-m"><div class="row-t">${esc(x.text)}</div></div>`;
  return has(me, x.go) ? `<div class="row tap ${cls}" data-go="${esc(x.go)}">${body}<span class="chev">›</span></div>` : `<div class="row ${cls}">${body}</div>`;
}
// a group card: title with its shape and count; `quiet` = no › on its lines (the compact in-order list)
function group(me, key, items, s, quiet) {
  const xs = items || [];
  const body = xs.length ? xs.map((x) => (quiet ? line({ tabs: [] }, x, s, "ac-c") : line(me, x, s))).join("")
    : `<div class="row ac-c"><div class="row-m"><div class="row-t mut">${esc(t(key === "todo" ? "acct.todo_none" : "acct.ok_none"))}</div></div></div>`;
  return card(`${shape(s)} ${esc(t("acct." + key))}`, xs.length ? num(xs.length) : "", body);
}

// ---------------- the declarations ----------------
function tickCell(k, co) {
  if (!k) return "";
  const words = k.on ? t("acct.ticked", { who: k.who || "", at: k.at || "" }).replace(/ · (?= · |$)/g, "") : t("acct.tick_q");
  const mark = k.on ? shape("ok") : "";
  return k.can
    ? `<button class="ack ac-k" data-acct="tick" data-id="${Number(k.id)}" data-want="${k.on ? "off" : "on"}" data-acct-co="${esc(co)}" aria-pressed="${!!k.on}" aria-label="${esc(words)}">${mark}</button>`
    : `<span class="ack ac-k ro" role="img" aria-label="${esc(words)}">${mark}</span>`;
}
function declRow(r, me, co) {
  const k = r.tick;
  const why = (r.why || []).map((w) => (has(me, w.go)
    ? `<div class="row-c ac-why tap" data-go="${esc(w.go)}">${esc(w.text)} <span class="chev">›</span></div>`
    : `<div class="row-c ac-why">${esc(w.text)}</div>`)).join("");
  // the tick's words under the row: who ticked it and when; „filed?" next to a box the viewer may tap
  const tw = !k ? "" : k.on ? `<div class="row-c ac-tw">${esc(t("acct.ticked", { who: k.who || "", at: k.at || "" }).replace(/ · (?= · |$)/g, ""))}</div>`
    : k.can ? `<div class="row-c ac-tw">${esc(t("acct.tick_q"))}</div>` : "";
  const file = r.file && r.file.build != null
    ? `<button class="ack ac-f" data-acct="file" data-id="${Number(r.file.build)}" data-acct-co="${esc(co)}" aria-label="${esc(t("acct.file"))}" title="${esc(t("acct.file"))}">⬇</button>` : "";
  return `<div class="row ac-r" data-st="${esc(r.state)}"><div class="row-m"><div class="row-t"><span class="ac-l">${esc(r.label)}</span> <span class="ac-s">${esc(r.text)}</span></div>${why}${tw}</div>${file}${tickCell(k, co)}</div>`;
}
function declCard(B, me, co) {
  const rows = (B.rows || []).map((r) => declRow(r, me, co)).join("");
  const note = B.note ? `<div class="note">${esc(B.note)}</div>` : "";
  const label = B.past ? t("acct.build_m", { month: monthName(String(B.build && B.build.month) + "-01") }) : t("acct.build");
  const build = B.build && B.build.month
    ? `<div class="ac-bb"><button class="ac-btn" data-acct="build" data-month="${esc(B.build.month)}" data-acct-co="${esc(co)}">${esc(label)}</button></div>` : "";
  return card(esc(B.head), "", rows + note + build);
}

// ---------------- the other deadlines, the links ----------------
function other(D, me) {
  if (!D) return "";
  const items = (D.items || []).map((x) => `<div class="row ac-c"><div class="row-m"><div class="row-t">${esc(x.text)}</div></div></div>`).join("");
  const soon = [D.in30 != null ? t("acct.in30", { n: num(D.in30) }) : null, D.in90 != null ? t("acct.in90", { n: num(D.in90) }) : null].filter(Boolean).join(" · ");
  const sr = !soon ? "" : line(me, { text: soon, go: D.go }, "");
  return card(`📆 ${esc(t("acct.other"))}`, "", items + sr + `<div class="note">${esc(t("acct.cal_note"))}</div>`);
}
function links(L, me) {
  const xs = (L || []).filter((x) => has(me, x));
  return xs.length ? `<div class="chips ac-links">${xs.map((x) => `<button class="chip" data-go="${esc(x)}">${esc(mt(t("tab." + x)))}</button>`).join("")}</div>` : "";
}

// ---------------- after an action ----------------
function doneWords(x) {
  if (x.text) return x.text;   // the bot's own outcome words (a rebuild's queued / already building ...)
  const why = x.why || (x.dry ? "dry" : null);
  if (!x.ok) return tOr("acct.why." + why, t("acct.why.fail"));
  if (x.kind === "tick") {
    const on = x.on != null ? !!x.on : x.want ? x.want === "on" : !last || last.want !== "off";
    return t(on ? "acct.done.tick_on" : "acct.done.tick_off");
  }
  return tOr("acct.done." + x.kind, t("acct.done.ok"));
}
const banner = (x) => (x ? `<div class="banner${x.ok ? " ok" : ""}">${esc(doneWords(x))}</div>` : "");

export default function view(d, me, _t, company) {
  css();
  const co = company || d.company || "";
  if (d.error) {
    const retry = d.error === "no_access" ? "" : `<br><br><button class="tab" data-retry="1">${esc(t("app.retry"))}</button>`;
    return `<div class="card"><div class="empty">${esc(t(d.error === "no_access" ? "acct.no_access" : "acct.err"))}${retry}</div></div>`;
  }
  return banner(d.done)
    + (d.decl ? declCard(d.decl, me, co) : "")
    + (d.prev ? declCard(d.prev, me, co) : "")
    + group(me, "todo", d.todo, "warn")
    + ((d.unread || []).length ? group(me, "unread", d.unread, "info") : "")
    + group(me, "ok", d.ok, "ok", true)
    + ((d.na || []).length ? group(me, "na", d.na, "idle") : "")
    + other(d.deadlines, me)
    + links(d.links, me);
}

// the buttons: one tap -> the sheet's buttons off -> the tab again with the action; the foot line says what a tap does
export function mount(el, { reload }) {
  const foot = el.ownerDocument && el.ownerDocument.getElementById("foot");
  if (foot) foot.textContent = t("acct.foot");
  el.querySelectorAll("[data-acct]").forEach((b) => b.addEventListener("click", () => {
    if (b.disabled) return;
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && tg.HapticFeedback) try { tg.HapticFeedback.selectionChanged(); } catch (e) {}
    el.querySelectorAll("[data-acct]").forEach((x) => { x.disabled = true; });
    const ds = b.dataset, a = { do: ds.acct, company: ds.acctCo };
    if (ds.id) a.id = Number(ds.id);
    if (ds.want) a.want = ds.want;
    if (ds.month) a.month = ds.month;
    last = a;
    reload({ acct: a });
  }));
}

function css() {
  if (typeof document === "undefined" || document.getElementById("ac-css")) return;
  const st = document.createElement("style"); st.id = "ac-css";
  st.textContent = `
#view .ac-r{align-items:flex-start}
#view .ac-r>.ack{margin-top:1px}
#view .ac-l{font-weight:700}
#view .ac-s{overflow-wrap:anywhere}
#view .ac-why{margin-top:3px;padding-left:8px;border-left:2px solid var(--q-rule-light);overflow-wrap:anywhere}
#view .ac-why .chev{font-size:15px}
#view .ac-tw{margin-top:3px;font-weight:600;color:var(--q-ink-2)}
#view .ac-c{min-height:34px;padding:5px 0}
#view .ac-c .row-t{font-size:13.5px;line-height:18px}
#view .ac-k.ro{cursor:default;border-color:var(--q-rule-light)}
#view .ac-f{font:700 19px/1 var(--ff);color:var(--q-ink)}
#view [data-acct]:disabled{opacity:.45;cursor:default}
#view .ac-bb{padding:8px 0 12px}
#view .ac-btn{width:100%;min-height:44px;border:1.5px solid var(--q-rule);border-radius:0;background:var(--q-surface);color:var(--q-ink);font:700 13px/16px var(--ff);cursor:pointer;transition:background-color 90ms var(--step)}
#view .ac-btn:active{background:var(--q-surface-2)}
#view .ac-links{overflow:hidden}
#view .ac-links .chip{flex:1 1 25%;margin:-1.5px 0 0 -1.5px;border:0;border-top:1.5px solid var(--q-rule);border-left:1.5px solid var(--q-rule);border-radius:0;background:var(--q-surface);min-height:44px;cursor:pointer;font-stretch:75%}
#view .ac-links .chip:active{background:var(--q-surface-2)}
html:not([lang="ka"]) #view .ac-links .chip{text-transform:uppercase}
`;
  document.head.appendChild(st);
}
