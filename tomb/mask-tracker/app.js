"use strict";

const ABILITIES = {
  coins: "More coins",
  magnets: "More magnets",
  coinAddicts: "More coin addicts",
  freezes: "More freezes",
  bonusLevels: "More bonus levels",
  scoreBoosters: "More score boosters",
  noSnakes: "No snakes",
  noMonkeys: "No monkeys",
};
const UNLOCKS = {
  starter: { label: "Starter", text: () => "Available from the start" },
  coins: { label: "Coins", text: (u) => `${u.cost.toLocaleString()} coins` + (u.level ? `, player level ${u.level}` : "") },
  ads: { label: "Video ads", text: (u) => `Watch ${u.count} video ad${u.count === 1 ? "" : "s"}` },
  wheel: { label: "Wheel of Fortune", text: () => "Wheel of Fortune" },
  event: { label: "Event", text: (u) => `Event: ${u.event}` },
  subscription: { label: "Subscription", text: () => "Subscription" },
  purchase: { label: "Real money", text: (u) => `${u.cost.toFixed(2)} ${u.currency}` },
  unknown: { label: "Unknown", text: () => "Unlock method unknown" },
};

const MASKS = window.MASKS;
const $ = (id) => document.getElementById(id);

/* ---------- Saved progress ---------- */

// Save format: { app, version, masks: { [id]: { owned, level, bonuses: { [ability]: percent } } } }
const STORAGE_KEY = "totm-mask-tracker";
const SAVE_VERSION = 1;
let progress = load();

// Returns clean progress, or throws if the data isn't one of our saves.
function parseSave(text) {
  const data = JSON.parse(text);
  if (!data || data.app !== STORAGE_KEY || !data.masks || typeof data.masks !== "object") {
    throw new Error("That file isn't a Mask Tracker export.");
  }
  if (data.version !== SAVE_VERSION) throw new Error("That export is from a different version of the app.");
  const clean = Object.create(null);
  for (const [id, entry] of Object.entries(data.masks)) {
    if (!entry || typeof entry !== "object") continue;
    const bonuses = {};
    for (const key of Object.keys(ABILITIES)) {
      const value = entry.bonuses?.[key];
      if (Number.isFinite(value) && value >= 0) bonuses[key] = value;
    }
    clean[id] = {
      owned: entry.owned === true,
      level: Number.isInteger(entry.level) && entry.level > 0 ? entry.level : 1,
      bonuses,
    };
  }
  return clean;
}

function serialize() {
  return JSON.stringify({ app: STORAGE_KEY, version: SAVE_VERSION, masks: progress }, null, 2);
}

function load() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text) return parseSave(text);
  } catch (err) {
    showMessage("Your saved progress couldn't be read. If you have an export, import it before changing anything.");
  }
  return Object.create(null);
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, serialize());
  } catch (err) {
    showMessage("Your browser blocked saving. Export your progress before closing this page.");
  }
}

function showMessage(text) {
  $("message").textContent = text;
  $("message").hidden = !text;
}

const isOwned = (mask) => progress[mask.id]?.owned === true;

function update(mask, change) {
  progress[mask.id] = { owned: false, level: 1, bonuses: {}, ...progress[mask.id], ...change };
  save();
}

// The percentage you entered for an owned mask, otherwise the base one.
function currentBonus(mask, key) {
  const own = isOwned(mask) ? progress[mask.id].bonuses[key] : undefined;
  return own ?? mask.abilities[key] ?? 0;
}

/* ---------- Filters ---------- */

const selected = new Set();

function visibleMasks() {
  const query = $("search").value.trim().toLowerCase();
  const owned = $("owned").value;
  const unlock = $("unlock").value;
  const sort = $("sort").value;

  const result = MASKS.filter((mask) =>
    mask.name.toLowerCase().includes(query) &&
    (owned === "all" || isOwned(mask) === (owned === "yes")) &&
    (unlock === "all" || mask.unlock.type === unlock) &&
    [...selected].every((key) => mask.abilities[key]));

  if (sort === "name") result.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === "level") {
    const level = (m) => (isOwned(m) ? progress[m.id].level : 0);
    result.sort((a, b) => level(b) - level(a));
  } else if (sort !== "default") {
    result.sort((a, b) => currentBonus(b, sort) - currentBonus(a, sort));
  }
  return result;
}

/* ---------- Rendering ---------- */

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Placeholder art: a symmetrical pixel mask generated from the mask's id.
function icon(mask) {
  let seed = 2166136261;
  for (const ch of mask.id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const hue = seed % 360;
  const canvas = el("canvas", { width: 48, height: 48, className: "icon" });
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  const dot = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * 6, y * 6, 6, 6);
    ctx.fillRect((7 - x) * 6, y * 6, 6, 6);
  };
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 4; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const edge = x === 0 || y === 0 || y === 7;
      const roll = seed >>> 29;
      if (edge && roll < 4) continue;
      dot(x, y, `hsl(${hue} 75% ${roll % 2 ? 62 : 48}%)`);
    }
  }
  dot(2, 3, "#0d0b14");
  return canvas;
}

function abilityRow(mask, key) {
  const base = mask.abilities[key];
  if (base === true) return el("li", {}, ABILITIES[key]);
  if (!isOwned(mask)) return el("li", {}, ABILITIES[key], el("b", { textContent: `+${base}%` }));

  const input = el("input", { type: "number", min: 0, step: "any", value: currentBonus(mask, key) });
  input.setAttribute("aria-label", `${mask.name}: ${ABILITIES[key]}, current percent`);
  input.addEventListener("change", () => {
    const bonuses = { ...progress[mask.id].bonuses };
    const value = input.valueAsNumber;
    if (Number.isFinite(value) && value >= 0 && value !== base) bonuses[key] = value;
    else delete bonuses[key]; // empty or invalid goes back to the base value
    update(mask, { bonuses });
    input.value = currentBonus(mask, key);
  });
  return el("li", {}, ABILITIES[key], el("span", {}, "+", input, " %"));
}

function levelControl(mask) {
  const text = el("span");
  const down = el("button", { type: "button", textContent: "−" });
  const up = el("button", { type: "button", textContent: "+" });
  down.setAttribute("aria-label", `Lower ${mask.name} level`);
  up.setAttribute("aria-label", `Raise ${mask.name} level`);
  text.setAttribute("aria-live", "polite");
  const show = () => {
    text.textContent = `Level ${progress[mask.id].level}`;
    down.disabled = progress[mask.id].level <= 1;
  };
  const step = (by) => {
    update(mask, { level: Math.max(1, progress[mask.id].level + by) });
    show();
  };
  down.addEventListener("click", () => step(-1));
  up.addEventListener("click", () => step(1));
  show();
  return el("div", { className: "level" }, down, text, up);
}

function card(mask) {
  const owned = isOwned(mask);
  const checkbox = el("input", { type: "checkbox", checked: owned });
  checkbox.setAttribute("aria-label", `Own ${mask.name}`);
  const unlock = UNLOCKS[mask.unlock.type] || UNLOCKS.unknown;
  const keys = Object.keys(ABILITIES).filter((key) => mask.abilities[key]);

  const node = el("article", { className: owned ? "card is-owned" : "card" },
    el("div", { className: "top" }, icon(mask),
      el("div", {}, el("h2", { textContent: mask.name }),
        el("p", { className: "unlock", textContent: unlock.text(mask.unlock) }))),
    el("ul", { className: "stats" },
      ...(keys.length ? keys.map((key) => abilityRow(mask, key)) : [el("li", { textContent: "No bonuses" })])));
  if (mask.note) node.append(el("p", { className: "note", textContent: mask.note }));
  node.append(el("div", { className: "controls" },
    el("label", {}, checkbox, "Owned"), ...(owned ? [levelControl(mask)] : [])));

  checkbox.addEventListener("change", () => {
    update(mask, { owned: checkbox.checked });
    if ($("owned").value === "all") {
      const fresh = card(mask);
      node.replaceWith(fresh);
      fresh.querySelector("input[type=checkbox]").focus();
      renderProgress();
    } else render();
  });
  return node;
}

function renderProgress() {
  $("progress").textContent = `${MASKS.filter(isOwned).length} of ${MASKS.length} owned`;
}

function render() {
  const masks = visibleMasks();
  $("list").replaceChildren(...(masks.length
    ? masks.map(card)
    : [el("p", { className: "empty", textContent: "No masks match these filters." })]));
  $("count").textContent = `Showing ${masks.length} of ${MASKS.length}`;
  $("clear").hidden = !(selected.size || $("search").value || $("owned").value !== "all" || $("unlock").value !== "all");
  renderProgress();
}

/* ---------- Setup ---------- */

$("unlock").append(new Option("Any unlock method", "all"),
  ...Object.entries(UNLOCKS).map(([key, u]) => new Option(u.label, key)));
$("sort").append(new Option("Sort: wiki order", "default"), new Option("Sort: name", "name"), new Option("Sort: mask level", "level"),
  ...Object.entries(ABILITIES).filter(([key]) => !key.startsWith("no"))
    .map(([key, label]) => new Option(`Sort: ${label.toLowerCase()}`, key)));

for (const [key, label] of Object.entries(ABILITIES)) {
  const chip = el("button", { type: "button", textContent: label });
  chip.setAttribute("aria-pressed", "false");
  chip.addEventListener("click", () => {
    if (!selected.delete(key)) selected.add(key);
    chip.setAttribute("aria-pressed", String(selected.has(key)));
    render();
  });
  $("abilities").append(chip);
}

$("search").addEventListener("input", render);
for (const id of ["owned", "unlock", "sort"]) $(id).addEventListener("change", render);

$("clear").addEventListener("click", () => {
  selected.clear();
  for (const chip of $("abilities").children) chip.setAttribute("aria-pressed", "false");
  $("search").value = "";
  $("owned").value = $("unlock").value = "all";
  render();
  $("search").focus();
});

$("export").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([serialize()], { type: "application/json" }));
  el("a", { href: url, download: "mask-tracker-progress.json" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$("import").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", async () => {
  const file = $("file").files[0];
  $("file").value = "";
  if (!file) return;
  try {
    const imported = parseSave(await file.text());
    if (Object.keys(progress).length && !confirm("Replace your current progress with this file?")) return;
    progress = imported;
    showMessage("");
    save();
    render();
  } catch (err) {
    showMessage(err instanceof SyntaxError ? "That file isn't valid JSON." : err.message);
  }
});

render();
