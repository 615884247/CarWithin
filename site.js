const filterButtons = [...document.querySelectorAll(".filter")];
const search = document.getElementById("model-search");
const modelList = document.getElementById("model-list");
const STATUS_CLASS = { "已验证": "good", "已有适配": "", "实验": "test" };
let statusFilter = "";

function normalize(value) {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}

function getModelRows() {
  return [...modelList.querySelectorAll(".model")];
}

const brands = document.getElementById("brands");
const more = document.getElementById("more");
const previewSize = 4;
let expanded = false;

// Apply the same controls to static fallback markup and JSON results.
function prepareModels() {
  const selected = brands.value;
  brands.length = 1;
  const options = new Set();
  for (const row of getModelRows()) {
    const brand = row.querySelector(".model-brand").textContent;
    row.dataset.brand = brand;
    options.add(brand);
    row.classList.add("compact");
    const details = row.querySelector("details");
    const summary = details.querySelector("summary");
    summary.textContent = "连接方式与验证记录";
    summary.after(row.querySelector(".model-meta"));
  }
  for (const name of options) brands.add(new Option(name, name));
  brands.value = options.has(selected) ? selected : "";
  brands.hidden = false;
  filterModels();
}

function filterModels() {
  let matches = 0;
  const query = normalize(search.value);
  const preview = !query && !statusFilter && !brands.value;
  for (const row of getModelRows()) {
    const match = normalize(row.textContent).includes(query)
      && (!statusFilter || row.dataset.status === statusFilter)
      && (!brands.value || brands.value === row.dataset.brand);
    if (match) matches++;
    row.hidden = !match || (preview && !expanded && matches > previewSize);
  }
  more.hidden = !preview || matches <= previewSize;
  more.textContent = expanded ? "收起记录" : "查看全部 " + matches + " 条记录";
  more.setAttribute("aria-expanded", String(expanded));
  const count = preview && !expanded ? Math.min(matches, previewSize) : matches;
  document.getElementById("model-matches").textContent = "显示 " + count + " / " + matches + " 条适配记录";
  document.getElementById("model-empty").hidden = matches !== 0;
}

function createMetaItem(term, value, asCode = false) {
  const wrap = document.createElement("div");
  const dt = document.createElement("dt");
  dt.textContent = term;
  const dd = document.createElement("dd");
  if (asCode) {
    const code = document.createElement("code");
    code.textContent = value;
    dd.appendChild(code);
  } else {
    dd.textContent = value;
  }
  wrap.append(dt, dd);
  return wrap;
}

function renderVehiclesFromJSON(dataset) {
  if (!dataset || !Array.isArray(dataset.vehicles) || dataset.vehicles.length === 0) return;
  const blobBase = (dataset.repositoryBlobBase || "https://github.com/xmz28/CarWithin/blob/main/").replace(/\/?$/, "/");
  const fragment = document.createDocumentFragment();

  for (const item of dataset.vehicles) {
    const li = document.createElement("li");
    li.className = "model";
    li.dataset.status = item.status;

    const main = document.createElement("div");
    main.className = "model-main";

    const name = document.createElement("div");
    name.className = "model-name";
    const brand = document.createElement("span");
    brand.className = "model-brand";
    brand.textContent = item.brand;
    const models = document.createElement("strong");
    models.textContent = item.models;
    name.append(brand, models);

    const meta = document.createElement("dl");
    meta.className = "model-meta";
    meta.append(
      createMetaItem("连接", item.connection),
      createMetaItem("默认 IP", item.defaultIP, true),
      createMetaItem("官方 App", item.officialApp),
      createMetaItem("版本", item.minVersion)
    );
    main.append(name, meta);

    const state = document.createElement("span");
    const modifier = STATUS_CLASS[item.status] || "";
    state.className = modifier ? "state " + modifier : "state";
    state.textContent = item.statusLabel;

    const details = document.createElement("details");
    details.className = "model-details";
    const summary = document.createElement("summary");
    summary.textContent = "验证说明与文档";
    const p = document.createElement("p");
    p.append(document.createTextNode(item.notes + " "));
    if (item.docPath && item.docLabel) {
      const link = document.createElement("a");
      link.className = "text-link";
      link.href = /^https?:\/\//.test(item.docPath) ? item.docPath : blobBase + item.docPath.replace(/^\//, "");
      link.textContent = item.docLabel;
      p.appendChild(link);
    }
    details.append(summary, p);

    li.append(main, state, details);
    fragment.appendChild(li);
  }

  modelList.replaceChildren(fragment);
  prepareModels();
}

prepareModels();
brands.addEventListener("change", filterModels);
more.addEventListener("click", () => {
  expanded = !expanded;
  filterModels();
  if (expanded) getModelRows()[previewSize].querySelector("summary").focus();
  else search.focus();
});

if (location.protocol === "http:" || location.protocol === "https:") {
  fetch("./vehicles.json")
    .then(response => (response.ok ? response.json() : null))
    .then(data => { if (data && !modelList.querySelector("details[open]") && !modelList.contains(document.activeElement)) renderVehiclesFromJSON(data); })
    .catch(() => {});
}

search.addEventListener("input", filterModels);
filterButtons.forEach(button => button.addEventListener("click", () => {
  statusFilter = button.dataset.filter;
  filterButtons.forEach(item => item.setAttribute("aria-pressed", item === button));
  filterModels();
}));

document.querySelector('a[href="#ios-install"]').addEventListener("click", () => {
  document.getElementById("ios-install").open = true;
});

// Add approved promotion links here when the mirrors are ready.
const quarkMirrors = { ios: "", android: "" };
for (const link of document.querySelectorAll("[data-mirror]")) {
  const url = quarkMirrors[link.dataset.mirror];
  if (url) {
    link.href = url;
    link.hidden = false;
  }
}

for (const button of document.querySelectorAll(".copy")) {
  button.addEventListener("click", async () => {
    const hash = button.parentElement.querySelector(".hash");
    const status = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(hash.textContent);
      status.textContent = "已复制";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(hash);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "已选中，请手动复制";
    }
  });
}

const menu = document.querySelector(".menu");
document.addEventListener("click", event => {
  if (!menu.contains(event.target) || event.target.closest("a")) menu.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});
if (/Android/i.test(navigator.userAgent)) {
  document.querySelector(".platforms").classList.add("android-first");
}
