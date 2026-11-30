// Cover-only homepage: one cover figure, its caption, the About section and the language switch.
const copy = {
  zh: {
    statement: "对话引导的流体仿真智能体", language: "Switch to English",
    about: "关于",
    aboutText: "CFDAgent 是面向计算流体力学（CFD）的科研助手，以 Claude\u00a0和\u00a0Codex 插件的形式提供。",
    authorLabel: "作者", affiliationLabel: "单位", emailLabel: "邮箱", university: "瓦赫宁根大学与研究中心（WUR）",
    github: "插件与源码（GitHub）", paper1: "论文（2025）", paper2: "论文（2026）",
    privacy: "隐私说明", terms: "使用条款", colorbar: "色标：流向涡量，−5 到 5",
  },
  en: {
    statement: "Flow simulation, by conversation.", language: "切换至中文",
    about: "About",
    aboutText: "CFDAgent is a research companion for CFD, available as a plugin for Claude\u00a0and\u00a0Codex.",
    authorLabel: "Author", affiliationLabel: "Affiliation", emailLabel: "Email", university: "Wageningen University & Research",
    github: "Plugin and source on GitHub", paper1: "Paper (2025)", paper2: "Paper (2026)",
    privacy: "Privacy", terms: "Terms of use", colorbar: "Color scale: streamwise vorticity, from −5 to 5",
  },
};
const results = window.CFD_RESULTS || [];
const cover = window.CFD_COVER || { type: "image", src: results[0]?.image, resultId: results[0]?.id };
const coverResult = results.find(result => result.id === cover.resultId) || cover;
const coverImage = document.querySelector(".cover-image");
const languageButton = document.querySelector(".language");
let coverVideo;
function luminance(rgb) {
  const c = rgb.map(value => {
    const channel = value / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  return c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
}
function figureSurface(image, explicitColor) {
  let rgb = [255, 255, 255];
  if (/^#[0-9a-f]{6}$/i.test(explicitColor || "")) {
    rgb = [1, 3, 5].map(start => parseInt(explicitColor.slice(start, start + 2), 16));
  } else {
    try {
      // Read only the outer border; never replace, filter or recolor the original image.
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(image, 0, 0, 64, 64);
      const pixels = context.getImageData(0, 0, 64, 64).data;
      const buckets = new Map();
      let opaque = 0;
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
        if (x > 1 && x < 62 && y > 1 && y < 62) continue;
        const offset = (y * 64 + x) * 4;
        if (pixels[offset + 3] < 250) continue;
        const color = [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
        const key = color.map(channel => Math.floor(channel / 8)).join(",");
        const bucket = buckets.get(key) || { count: 0, sum: [0, 0, 0] };
        bucket.count++;
        color.forEach((channel, index) => { bucket.sum[index] += channel; });
        buckets.set(key, bucket);
        opaque++;
      }
      const dominant = [...buckets.values()].sort((a, b) => b.count - a.count)[0];
      // Complex, transparent or inaccessible borders retain a neutral fallback.
      if (opaque > 120 && dominant && dominant.count / opaque >= .45) {
        rgb = dominant.sum.map(channel => Math.round(channel / dominant.count));
      }
    } catch { /* Local styling must never prevent a figure from being displayed. */ }
  }
  const lightness = luminance(rgb);
  const contrast = color => {
    const other = luminance(color);
    return (Math.max(lightness, other) + .05) / (Math.min(lightness, other) + .05);
  };
  let candidates = [[41, 43, 45], [235, 235, 235]];
  if (Math.max(...candidates.map(contrast)) < 4.5) candidates = [[0, 0, 0], [255, 255, 255]];
  const ink = candidates.sort((a, b) => contrast(b) - contrast(a))[0];
  return { background: "rgb(" + rgb.join(", ") + ")", ink: "rgb(" + ink.join(", ") + ")" };
}
function renderTitle(element, text) {
  element.replaceChildren();
  const condition = /(?:Re₀?|Q\*|t\*?|χ|D\/h)\s*=\s*\d+(?:\.\d+)?|\bQ\b/g;
  const symbols = { Re: "\\mathrm{Re}", "Re₀": "\\mathrm{Re}_{0}", Q: "Q", "Q*": "Q^{\\ast}", t: "t", "t*": "t^{\\ast}", "χ": "\\chi", "D/h": "D/h" };
  let end = 0;
  for (const match of text.matchAll(condition)) {
    element.append(document.createTextNode(text.slice(end, match.index)));
    const term = document.createElement("span");
    term.className = "condition";
    term.textContent = match[0];
    const [symbol, value] = match[0].split("=").map(part => part.trim());
    const tex = symbols[symbol] + (value === undefined ? "" : " = " + value);
    if (window.katex) {
      try {
        window.katex.render(tex, term, { displayMode: false, output: "htmlAndMathml", throwOnError: true, trust: false, strict: "error" });
        term.dataset.tex = tex;
      } catch { term.textContent = match[0]; }
    }
    element.append(term);
    end = match.index + match[0].length;
  }
  element.append(document.createTextNode(text.slice(end)));
}
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function mixColors(a, b, amount) { return a.map((channel, i) => Math.round(channel * (1 - amount) + b[i] * amount)); }
function colorString(rgb) { return "rgb(" + rgb.join(", ") + ")"; }
function parseColor(value) { return /^#[0-9a-f]{6}$/i.test(value || "") ? [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16)) : null; }
function contrastRatio(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
function readableColor(color, background) {
  const target = luminance(background) > .179 ? [0, 0, 0] : [255, 255, 255];
  let result = color;
  for (let step = 0; step <= 20 && contrastRatio(result, background) < 4.5; step++) result = mixColors(color, target, step / 20);
  return result;
}
function coverTheme(image, config = {}) {
  const surface = figureSurface(image, config.surface).background.match(/\d+/g).slice(0, 3).map(Number);
  let accent = parseColor(config.accent);
  if (!accent) {
    try {
      const canvas = document.createElement("canvas");canvas.width = canvas.height = 64;
      const context = canvas.getContext("2d", { willReadFrequently: true });context.drawImage(image, 0, 0, 64, 64);
      const data = context.getImageData(0, 0, 64, 64).data, bins = new Map();
      for (let offset = 0; offset < data.length; offset += 4) {
        if (data[offset + 3] < 250) continue;
        const rgb = [...data.slice(offset, offset + 3)], max = Math.max(...rgb), min = Math.min(...rgb), saturation = (max - min) / Math.max(max, 1);
        if (saturation < .28 || luminance(rgb) < .04 || luminance(rgb) > .72) continue;
        const key = rgb.map(c => Math.floor(c / 32)).join(","), bin = bins.get(key) || { weight: 0, count: 0, sum: [0, 0, 0] };
        bin.weight += saturation;bin.count++;rgb.forEach((c, i) => bin.sum[i] += c);bins.set(key, bin);
      }
      const dominant = [...bins.values()].sort((a, b) => b.weight - a.weight)[0];
      if (dominant) accent = dominant.sum.map(c => Math.round(c / dominant.count));
    } catch { /* Cross-origin or complex sources can provide explicit palette values. */ }
  }
  accent ||= [38, 109, 155];
  const dark = luminance(surface) < .179;
  const ink = readableColor(mixColors(accent, dark ? [255, 255, 255] : [0, 0, 0], .84), surface);
  const page = mixColors(surface, accent, dark ? .08 : .055);
  return {
    "--cover-surface": colorString(surface), "--page-surface": colorString(page),
    "--cover-ink": colorString(ink), "--cover-muted": colorString(readableColor(mixColors(ink, surface, .28), page)),
    "--theme-accent": colorString(readableColor(accent, surface)), "--gallery-accent": colorString(readableColor(accent, [253, 253, 253])),
    "--theme-line": "rgba(" + ink.join(", ") + ", .2)",
  };
}
function syncCoverPlayback() {
  if (!coverVideo) return;
  if (reducedMotion.matches || document.hidden) { coverVideo.pause();coverVideo.hidden = true; }
  else { coverVideo.hidden = false;coverVideo.play().catch(() => { coverVideo.hidden = true; }); }
}
async function initializeCover() {
  coverImage.src = (cover.type === "video" ? cover.poster : cover.src) || results[0]?.image || "";
  try {
    await coverImage.decode();
    const theme = coverTheme(coverImage, cover);
    Object.entries(theme).forEach(([name, value]) => document.documentElement.style.setProperty(name, value));
    document.querySelector('meta[name="theme-color"]').content = theme["--cover-surface"];
    document.documentElement.dataset.coverReady = "true";
  } catch { /* Keep the readable default theme if the cover is unavailable. */ }
  if (cover.type === "video" && cover.src) {
    coverVideo = document.createElement("video");coverVideo.className = "cover-video";
    coverVideo.muted = true;coverVideo.loop = true;coverVideo.playsInline = true;coverVideo.preload = "metadata";
    coverVideo.setAttribute("aria-hidden", "true");coverVideo.poster = coverImage.src;coverVideo.src = cover.src;
    coverVideo.addEventListener("error", () => { coverVideo.hidden = true; });
    document.querySelector(".cover-media").append(coverVideo);syncCoverPlayback();
  }
}
const readPreference = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
// A saved choice wins; otherwise follow the browser: Chinese for zh browsers, English for everyone else.
const savedLanguage = readPreference("cfdagent-language");
const prefersChinese = (navigator.languages || [navigator.language || ""]).some(tag => /^zh\b/i.test(tag));
let language = savedLanguage === "en" || savedLanguage === "zh" ? savedLanguage : (prefersChinese ? "zh" : "en");
function setLanguage(next) {
  language = next;
  const labels = copy[language];
  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  document.querySelector(".statement").textContent = labels.statement;
  document.querySelector(".about__title").textContent = labels.about;
  document.querySelector(".about__text").textContent = labels.aboutText;
  document.querySelectorAll("[data-i18n]").forEach(node => { node.textContent = labels[node.dataset.i18n]; });
  renderTitle(document.querySelector(".cover-title"), coverResult.title?.[language] || "");
  document.querySelector(".colorbar")?.setAttribute("aria-label", labels.colorbar);
  coverImage.alt = coverResult.alt?.[language] || coverResult.title?.[language] || "";
  languageButton.setAttribute("aria-label", labels.language);
  const languageLabels = languageButton.querySelectorAll("span:not(.language__divider)");
  languageLabels[0].textContent = language === "zh" ? "中" : "EN";
  languageLabels[1].textContent = language === "zh" ? "EN" : "中";
  try { localStorage.setItem("cfdagent-language", language); } catch { /* Optional preference. */ }
}
const barLabel = document.querySelector(".colorbar__label");
if (barLabel && window.katex) {
  try { window.katex.render(barLabel.dataset.tex, barLabel, { displayMode: false, throwOnError: true, trust: false, strict: "error" }); } catch { /* keep the HTML fallback */ }
}
languageButton.addEventListener("click", () => setLanguage(language === "zh" ? "en" : "zh"));
document.addEventListener("visibilitychange", syncCoverPlayback);
reducedMotion.addEventListener("change", syncCoverPlayback);
setLanguage(language);
initializeCover();
