const filterButtons = [...document.querySelectorAll(".filter")];
const search = document.getElementById("model-search");
const models = [...document.querySelectorAll(".model")];
let statusFilter = "";

function normalize(value) {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}

function filterModels() {
  let matches = 0;
  const query = normalize(search.value);
  for (const row of models) {
    const matchesQuery = normalize(row.textContent).includes(query);
    row.hidden = !matchesQuery || (!!statusFilter && row.dataset.status !== statusFilter);
    if (!row.hidden) matches++;
  }
  document.getElementById("model-matches").textContent = "显示 " + matches + " 条适配记录";
  document.getElementById("model-empty").hidden = matches !== 0;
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
