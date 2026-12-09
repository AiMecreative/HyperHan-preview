"use strict";

// Set a resource URL here when its public release is ready.
const resourceURLs = {
  weights: "",
  github: "",
  arxiv: ""
};

const root = document.documentElement;
const video = document.querySelector("#mapping");
const phase = document.querySelector("#phase");
const resourceNote = document.querySelector("#resource-note");
const dialog = document.querySelector("#viewer");
const viewerImage = document.querySelector("#viewer-image");
const viewerScroll = document.querySelector("#viewer-scroll");
const zoomButton = document.querySelector("#zoom");
let language = "en";
let activeResource = null;
let activePlate = null;

const choose = (en, zh) => language === "zh-CN" ? zh : en;
const langButtons = document.querySelectorAll("[data-lang]");
const translatedAttributes = document.querySelectorAll("[data-label-zh], [data-alt-zh]");
for (const element of translatedAttributes) {
  const attribute = element.hasAttribute("data-label-zh") ? "aria-label" : "alt";
  element.dataset.originalText = element.getAttribute(attribute);
}

function setLanguage(next) {
  language = next;
  root.lang = next;
  for (const button of langButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.lang === next));
  }
  for (const element of translatedAttributes) {
    const isLabel = element.hasAttribute("data-label-zh");
    element.setAttribute(isLabel ? "aria-label" : "alt",
      choose(element.dataset.originalText, isLabel ? element.dataset.labelZh : element.dataset.altZh));
  }
  updateResourceNote();
  updatePhase();
  if (activePlate) updateViewer();
}

function updateResourceNote() {
  if (!activeResource) {
    resourceNote.textContent = "";
    return;
  }
  const names = { weights: choose("Model weights", "模型权重"), github: "GitHub", arxiv: "arXiv" };
  const name = names[activeResource];
  resourceNote.textContent = choose(name + " link to be added.", name + " 链接待补充。");
}

for (const link of document.querySelectorAll("[data-resource]")) {
  const key = link.dataset.resource;
  if (resourceURLs[key]) {
    link.href = resourceURLs[key];
    continue;
  }
  link.addEventListener("click", event => {
    event.preventDefault();
    activeResource = key;
    updateResourceNote();
  });
}

const compactSource = video.querySelector("source[media]");
const compactLayout = window.matchMedia(compactSource.media);
const widePoster = video.poster;
function updateMappingPoster() {
  video.poster = compactLayout.matches ? video.dataset.stackedPoster : widePoster;
}
updateMappingPoster();
compactLayout.addEventListener("change", () => {
  const time = video.currentTime;
  updateMappingPoster();
  video.addEventListener("loadedmetadata", () => { video.currentTime = time; }, { once: true });
  video.load();
});

const mappingCharacters = ["呆", "保", "堡"];
const secondsPerCharacter = 7.2;

function updatePhase() {
  const time = video.currentTime;
  const directStart = mappingCharacters.length * secondsPerCharacter;
  if (time >= directStart) {
    const elapsed = time - directStart;
    if (elapsed < 4) {
      phase.textContent = choose("Depth 3 · 木 → 相 → 霜 → 孀", "深度 3 · 木 → 相 → 霜 → 孀");
    } else if (elapsed < 8) {
      phase.textContent = choose("Depth 3 · 木 + 旦 → 查 → 渣", "深度 3 · 木 + 旦 → 查 → 渣");
    } else {
      phase.textContent = choose("堡 · 孀 · 渣 — three depth-3 trees", "堡 · 孀 · 渣 — 三棵深度为 3 的树");
    }
    return;
  }
  const index = Math.min(Math.floor(time / secondsPerCharacter), mappingCharacters.length - 1);
  const glyph = mappingCharacters[index];
  const elapsed = time - index * secondsPerCharacter;
  if (elapsed < 1.2) {
    phase.textContent = choose(`${glyph} · Read the IDS`, `${glyph} · 读入 IDS`);
  } else if (elapsed < 4) {
    phase.textContent = choose(`${glyph} · Parse tree of depth ${index + 1}`, `${glyph} · 展开深度为 ${index + 1} 的树`);
  } else {
    phase.textContent = choose(`${glyph} · Map the tree to the hyperboloid`, `${glyph} · 将分解树映射到双曲面`);
  }
}

video.addEventListener("timeupdate", updatePhase);

function updateViewer() {
  const img = activePlate.querySelector("img");
  const section = activePlate.closest("figure");
  document.querySelector("#viewer-title").textContent = section.querySelector(".figure-title").innerText.trim();
  viewerImage.alt = img.alt;
  const zoomed = viewerScroll.classList.contains("zoomed");
  const label = zoomed ? choose("Fit figure", "适应窗口") : choose("View at original size", "查看原始尺寸");
  zoomButton.classList.toggle("zoomed", zoomed);
  zoomButton.setAttribute("aria-label", label);
  zoomButton.title = label;
}
for (const plate of document.querySelectorAll("[data-figure]")) {
  plate.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof dialog.showModal !== "function") return;
    event.preventDefault();
    activePlate = plate;
    viewerImage.src = plate.href;
    viewerScroll.classList.remove("zoomed");
    dialog.showModal();
    root.style.overflow = "hidden";
    updateViewer();
    viewerScroll.scrollTo(0, 0);
    document.querySelector("#close-viewer").focus();
  });
}
zoomButton.addEventListener("click", () => {
  viewerScroll.classList.toggle("zoomed");
  updateViewer();
});
document.querySelector("#close-viewer").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
dialog.addEventListener("close", () => {
  root.style.overflow = "";
  activePlate?.focus({ preventScroll: true });
  activePlate = null;
});

const navLinks = Array.from(document.querySelectorAll(".topbar nav a"));
const sections = navLinks.map(link => document.querySelector(link.hash));
let scrollScheduled = false;
function updateNavigation() {
  const marker = document.querySelector(".topbar").getBoundingClientRect().bottom + 65;
  let active = -1;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= marker) active = index;
  });
  if (window.scrollY > 0 && Math.ceil(window.scrollY + window.innerHeight) >= root.scrollHeight - 2) active = sections.length - 1;
  navLinks.forEach((link, index) => {
    if (active === index) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  scrollScheduled = false;
}
window.addEventListener("scroll", () => {
  if (scrollScheduled) return;
  scrollScheduled = true;
  requestAnimationFrame(updateNavigation);
}, { passive: true });

let preferred = navigator.language.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
try {
  const stored = localStorage.getItem("hyperhan-language");
  if (stored === "en" || stored === "zh-CN") preferred = stored;
} catch { /* Browser language remains available when storage is restricted. */ }
setLanguage(preferred);
updateNavigation();
for (const button of langButtons) {
  button.addEventListener("click", () => {
    setLanguage(button.dataset.lang);
    try { localStorage.setItem("hyperhan-language", language); } catch { /* Preference applies to this page. */ }
    updateNavigation();
  });
}
