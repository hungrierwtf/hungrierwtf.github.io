"use strict";

const ABILITIES = {
  coins: "Coins",
  magnets: "Magnets",
  coinAddicts: "Coin addicts",
  freezes: "Freezes",
  bonusLevels: "Bonus levels",
  scoreBoosters: "Score boosters",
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

const { masks: MASKS, bonusPerLevel: BONUS_PER_LEVEL } = window.MASK_DATA;
const $ = (id) => document.getElementById(id);

/* ---------- Saved progress ---------- */

// Save format: { app, version, masks: { [id]: { owned, level } } }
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
    clean[id] = {
      owned: entry.owned === true,
      level: Number.isInteger(entry.level) && entry.level > 0 ? entry.level : 1,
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
  progress[mask.id] = { owned: false, level: 1, ...progress[mask.id], ...change };
  save();
}

// A mask's percentage at your level, or at level 1 if you don't own it.
function currentBonus(mask, key) {
  if (!(key in mask.abilities)) return 0;
  const base = mask.abilities[key];
  const level = isOwned(mask) ? progress[mask.id].level : 1;
  const bonus = base + (level - 1) * (mask.bonusPerLevel ?? BONUS_PER_LEVEL);
  return Number(bonus.toFixed(4)); // hide floating point noise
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
    [...selected].every((key) => key in mask.abilities));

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

function bonusList(mask) {
  const keys = Object.keys(ABILITIES).filter((key) => key in mask.abilities);
  return el("ul", { className: "bonuses" }, ...keys.map((key) =>
    mask.abilities[key] === true
      ? el("li", {}, ABILITIES[key])
      : el("li", {}, `${ABILITIES[key]} `, el("b", { textContent: `+${currentBonus(mask, key)}%` }))));
}

function levelInput(mask, onChange) {
  const input = el("input", { type: "number", min: 1, step: 1, value: progress[mask.id].level });
  input.addEventListener("input", () => {
    const level = input.valueAsNumber;
    if (!Number.isInteger(level) || level < 1) return;
    update(mask, { level });
    onChange();
  });
  // Leaving the field empty or invalid restores the last good level.
  input.addEventListener("change", () => { input.value = progress[mask.id].level; });
  return el("label", { className: "level" }, "Level ", input);
}

function row(mask) {
  const owned = isOwned(mask);
  const checkbox = el("input", { type: "checkbox", checked: owned });
  let bonuses = bonusList(mask);
  const refreshBonuses = () => {
    const fresh = bonusList(mask);
    bonuses.replaceWith(fresh);
    bonuses = fresh;
  };
  const unlock = UNLOCKS[mask.unlock.type] || UNLOCKS.unknown;

  const node = el("li", { className: owned ? "mask is-owned" : "mask" },
    el("label", { className: "name" }, checkbox, mask.name),
    bonuses,
    owned
      ? levelInput(mask, refreshBonuses)
      : el("span", { className: "unlock", textContent: unlock.text(mask.unlock), title: mask.note || "" }));

  checkbox.addEventListener("change", () => {
    update(mask, { owned: checkbox.checked });
    if ($("owned").value === "all") {
      const fresh = row(mask);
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
    ? masks.map(row)
    : [el("li", { className: "empty", textContent: "No masks match these filters." })]));
  $("count").textContent = `Showing ${masks.length} of ${MASKS.length}`;
  $("clear").hidden = !(selected.size || $("search").value || $("owned").value !== "all" || $("unlock").value !== "all");
  renderProgress();
}

/* ---------- Setup ---------- */

$("unlock").append(new Option("Any unlock method", "all"),
  ...Object.entries(UNLOCKS).map(([key, u]) => new Option(u.label, key)));
$("sort").append(new Option("Sort: in-game order", "default"), new Option("Sort: name", "name"), new Option("Sort: mask level", "level"),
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
