// The OG maker: a local page that draws the signed card (assets/social/source/signed.ts) with the real renderer, so the
// cover look and the corner padding can be tuned by eye. `bun run og-maker [--covers <dir>] [--port <n>]`.
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { basename, extname, join, resolve } from "node:path"
import { Resvg } from "@resvg/resvg-js"
import { color, readTheme, svgPaint } from "../../packages/brand-core/src/color.ts"
import type { Ctx } from "../../assets/social/source/parts.ts"
import { blogSite } from "../../assets/social/source/post-cover.ts"
import { settings, sizes } from "../../assets/social/source/settings.ts"
import { coverLook, signed, signedCard } from "../../assets/social/source/signed.ts"
import { root } from "./assets-lib.ts"

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? undefined : process.argv[i + 1]
}
const port = Number(arg("port") ?? 4777)
const coversDir = arg("covers") ? resolve(arg("covers")!) : undefined

const themeCss = readFileSync(join(root, "packages/brand-core/theme.css"), "utf8")
const page = readTheme(themeCss).dark
const ctx: Ctx = {
  Resvg: Resvg as unknown as Ctx["Resvg"],
  fontFiles: settings.fonts.map((name) => join(root, "assets/fonts", name)),
  color,
  svgPaint,
}

const types: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" }
const placeholder = join(root, "boilerplates/astro-app/public/covers/example.svg")
// The covers to try: every JPEG and PNG in --covers, or the kit's placeholder.
const covers: { name: string; file: string }[] =
  coversDir && existsSync(coversDir)
    ? readdirSync(coversDir)
        .filter((name) => [".jpg", ".jpeg", ".png"].includes(extname(name).toLowerCase()))
        .map((name) => ({ name, file: join(coversDir, name) }))
    : [{ name: basename(placeholder), file: placeholder }]

const defaults = { ...coverLook, pad: signed.pad }

function card(q: URLSearchParams): Buffer {
  const look: Record<string, number> = {}
  for (const key of Object.keys(coverLook)) {
    const value = Number(q.get(key))
    if (q.has(key) && Number.isFinite(value)) look[key] = value
  }
  const chosen = covers.find((c) => c.name === q.get("cover")) ?? covers[0]
  const cover = chosen
    ? { data: readFileSync(chosen.file), mime: types[extname(chosen.file).toLowerCase()] ?? "image/png", look }
    : undefined
  const pad = q.has("pad") ? Number(q.get("pad")) : undefined
  return signedCard(ctx, page, {
    ...sizes.blogOg,
    site: blogSite,
    title: q.get("title") || settings.samplePost.title,
    date: q.get("date") || settings.samplePost.date,
    pad,
    cover,
  })
}

Bun.serve({
  port,
  fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === "/card.png") {
      try {
        return new Response(new Uint8Array(card(url.searchParams)), { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } })
      } catch (error) {
        return new Response(String(error instanceof Error ? error.stack : error), { status: 500 })
      }
    }
    if (url.pathname === "/theme.css") return new Response(themeCss, { headers: { "Content-Type": "text/css" } })
    return new Response(html(), { headers: { "Content-Type": "text/html; charset=utf-8" } })
  },
})
console.log(`OG maker on http://localhost:${port} (${covers.length} cover${covers.length === 1 ? "" : "s"})`)

// The controls and presets the page offers. Presets match the blog's OG maker page.
const controls = [
  { key: "center", label: "Picture center", min: 0.3, max: 1.1, step: 0.01, hint: "Where the middle of the picture sits, across the card" },
  { key: "zoom", label: "Zoom", min: 1, max: 1.8, step: 0.01, hint: "Picture height as a multiple of the card's" },
  { key: "y", label: "Vertical crop", min: 0, max: 1, step: 0.01, hint: "When zoomed: 0 shows the top, 1 the bottom" },
  { key: "fadeFrom", label: "Left fade from", min: 0, max: 1, step: 0.01, hint: "The picture is invisible left of this point (0 = the card's left edge)" },
  { key: "fadeTo", label: "Left fade to", min: 0, max: 1, step: 0.01, hint: "The picture is whole right of this point" },
  { key: "soft", label: "Blur until", min: 0, max: 1, step: 0.01, hint: "Fully blurred left of this point" },
  { key: "sharp", label: "Sharp from", min: 0, max: 1, step: 0.01, hint: "Fully sharp right of this point" },
  { key: "blur", label: "Blur", min: 0, max: 40, step: 1, hint: "Blur radius in px; 0 only fades" },
  { key: "veil", label: "Dim under text", min: 0, max: 0.95, step: 0.01, hint: "How much page color covers the picture under the title" },
  { key: "pad", label: "Corner padding", min: 24, max: 96, step: 1, hint: "The corners' distance from the card's edges, px (the brand's is 44)" },
]

const presets: { name: string; look: Record<string, number> }[] = [
  { name: "Default now", look: {} },
  { name: "Previous default", look: { center: 0.72, y: 0.5, soft: 0.4, sharp: 0.62, blur: 16, fadeFrom: 0.25, fadeTo: 0.39, veil: 0.45, pad: 56 } },
  { name: "Further right", look: { center: 0.78, soft: 0.46, sharp: 0.66, fadeFrom: 0.31, fadeTo: 0.45 } },
  { name: "Crisp: light blur, short melt", look: { blur: 6, soft: 0.46, sharp: 0.56, veil: 0.55 } },
  { name: "No blur, fade only", look: { blur: 0, veil: 0.75, soft: 0.38, sharp: 0.62 } },
  { name: "No blur, picture right", look: { blur: 0, center: 0.8, veil: 0.85, soft: 0.42, sharp: 0.6, fadeFrom: 0.33, fadeTo: 0.55 } },
  { name: "Dark under text, little blur", look: { blur: 8, veil: 0.7 } },
  { name: "Zoomed in", look: { zoom: 1.2, center: 0.74, y: 0.4 } },
]

function html(): string {
  const data = {
    defaults,
    covers: covers.map((c) => c.name),
    presets,
    controls,
    title: settings.samplePost.title,
    date: settings.samplePost.date,
  }
  // The data goes in a JSON script block; "<" is escaped so nothing can close the block early.
  const json = JSON.stringify(data).replace(/</g, "\\u003c")
  return `<!doctype html>
<html lang="en" class="dark">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>OG maker</title>
<link rel="stylesheet" href="/theme.css" />
<style>
*, *::before, *::after { box-sizing: border-box; }
html, body { height: 100%; }
body { margin: 0; height: 100dvh; overflow: hidden; background: var(--background); color: var(--foreground); font-family: Onest, system-ui, sans-serif; }
.maker { display: grid; grid-template-columns: minmax(0, 1fr) 22rem; height: 100%; }
main { display: flex; flex-direction: column; gap: 2.5rem; min-width: 0; height: 100%; overflow-y: auto; padding: 2rem; }
aside { height: 100%; overflow-y: auto; border-left: 1px solid var(--border); padding: 2rem 1.5rem; }
h1 { margin: 0; font-size: 1.5rem; font-weight: 500; letter-spacing: -0.02em; }
h2 { margin: 0; font-size: 1.125rem; font-weight: 500; }
.stack { display: flex; flex-direction: column; gap: 0.75rem; }
.section { display: flex; flex-direction: column; gap: 1rem; padding-bottom: 2rem; }
.muted { color: var(--muted-foreground); }
.small { font-size: 0.875rem; }
.note { max-width: 46rem; margin: 0; }
.frame { position: relative; width: 100%; aspect-ratio: 1200 / 630; overflow: hidden; border: 1px solid var(--border); border-radius: 0.5rem; background: var(--card); }
.frame img { position: absolute; inset: 0; width: 100%; height: 100%; }
.frame svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.hidden { display: none; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; color: var(--muted-foreground); font-size: 0.875rem; }
.toggle { display: flex; align-items: center; gap: 0.5rem; }
.toggle input, .field input[type="checkbox"] { accent-color: var(--primary); }
.presets { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: 1.5rem; }
.preset { display: flex; flex-direction: column; gap: 0.5rem; padding: 0.5rem; border: 1px solid var(--border); border-radius: 0.5rem; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.preset:hover, .preset:focus-visible { border-color: var(--primary); outline: none; }
.preset img { width: 100%; aspect-ratio: 1200 / 630; border-radius: 0.375rem; background: var(--card); }
.preset span { padding: 0 0.25rem 0.25rem; font-size: 0.875rem; }
form { display: flex; flex-direction: column; gap: 1.25rem; }
.field { display: flex; flex-direction: column; gap: 0.375rem; font-size: 0.875rem; }
.field > span.label { color: var(--muted-foreground); }
.row { display: flex; justify-content: space-between; gap: 1rem; }
.sliders { display: flex; flex-direction: column; gap: 1.25rem; }
.mono { font-family: ui-monospace, monospace; color: var(--muted-foreground); }
.hint { color: var(--muted-foreground); font-size: 0.75rem; }
input[type="text"], select, textarea { width: 100%; border: 1px solid var(--border); border-radius: 0.375rem; background: var(--background); color: var(--foreground); padding: 0.5rem 0.75rem; font: inherit; }
input[type="range"] { width: 100%; accent-color: var(--primary); }
textarea { font-family: ui-monospace, monospace; font-size: 0.75rem; padding: 0.75rem; }
.buttons { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.btn { border: 1px solid var(--border); border-radius: 0.375rem; background: transparent; color: var(--foreground); font: inherit; font-size: 0.875rem; padding: 0.5rem 0.75rem; cursor: pointer; }
.btn:hover, .btn:focus-visible { background: var(--muted); outline: none; }
.btn.primary { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground); }
.btn.primary:hover, .btn.primary:focus-visible { background: var(--primary); color: var(--primary-foreground); opacity: 0.85; }
pre { margin: 0; overflow-x: auto; border: 1px solid var(--border); border-radius: 0.375rem; background: var(--card); padding: 0.75rem; font-family: ui-monospace, monospace; font-size: 0.75rem; }
</style>
</head>
<body>
<div class="maker" data-maker>
  <main>
    <h1>OG maker</h1>
    <div class="stack">
      <div class="frame">
        <img data-preview alt="The card as it renders" />
        <svg data-guides class="hidden" viewBox="0 0 1200 630" aria-hidden="true">
          <rect data-guide-box x="44" y="44" width="1112" height="542" fill="none" stroke="var(--primary)" stroke-width="1" stroke-dasharray="6 6" />
          <line x1="600" y1="0" x2="600" y2="630" stroke="var(--primary)" stroke-width="1" stroke-dasharray="2 8" />
        </svg>
      </div>
      <div class="meta">
        <label class="toggle"><input type="checkbox" data-guides-toggle /> Show the corner lines and the middle</label>
        <span data-status></span>
      </div>
    </div>
    <section class="section">
      <h2>Presets</h2>
      <p class="muted small note">Click one to load it into the controls.</p>
      <div class="presets" data-presets></div>
    </section>
  </main>
  <aside>
    <form data-controls>
      <label class="field"><span class="label">Cover</span><select data-cover></select></label>
      <label class="field"><span class="label">Title</span><input type="text" data-title /></label>
      <label class="field"><span class="label">Date</span><input type="text" data-date /></label>
      <div class="sliders" data-sliders></div>
      <div class="buttons">
        <button type="button" class="btn" data-reset>Reset</button>
        <button type="button" class="btn primary" data-copy>Copy settings</button>
      </div>
      <label class="field"><span class="label">Paste settings</span><textarea data-paste rows="5" placeholder='{"center": 0.69, "blur": 12, ...}'></textarea></label>
      <div class="meta">
        <button type="button" class="btn" data-apply>Apply</button>
        <span data-paste-status></span>
      </div>
      <pre data-json></pre>
    </form>
  </aside>
</div>
<script type="application/json" id="data">${json}</script>
<script>
(function () {
  var data = JSON.parse(document.getElementById("data").textContent);
  var defaults = data.defaults;
  var keys = Object.keys(defaults);
  var root = document.querySelector("[data-maker]");
  var form = document.querySelector("[data-controls]");
  var preview = document.querySelector("[data-preview]");
  var coverSelect = document.querySelector("[data-cover]");
  var titleInput = document.querySelector("[data-title]");
  var dateInput = document.querySelector("[data-date]");
  var json = document.querySelector("[data-json]");
  var status = document.querySelector("[data-status]");
  var pasteStatus = document.querySelector("[data-paste-status]");
  var guideBox = document.querySelector("[data-guide-box]");
  var guides = document.querySelector("[data-guides]");
  var sliders = document.querySelector("[data-sliders]");
  var presetList = document.querySelector("[data-presets]");

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function input(key) {
    return form.elements.namedItem(key);
  }
  function src(look) {
    var q = new URLSearchParams({ cover: coverSelect.value, title: titleInput.value, date: dateInput.value });
    Object.keys(look).forEach(function (key) {
      q.set(key, String(look[key]));
    });
    return "/card.png?" + q.toString();
  }
  function current() {
    var look = {};
    keys.forEach(function (key) {
      look[key] = Number(input(key).value);
    });
    return look;
  }

  // Build the covers, the sliders and the presets from the server's lists.
  data.covers.forEach(function (name) {
    var option = el("option", "", name);
    option.value = name;
    coverSelect.appendChild(option);
  });
  titleInput.value = data.title;
  dateInput.value = data.date;
  data.controls.forEach(function (c) {
    var field = el("label", "field");
    var row = el("span", "row");
    row.appendChild(el("span", "", c.label));
    var out = el("output", "mono");
    out.setAttribute("data-out", c.key);
    row.appendChild(out);
    var range = el("input");
    range.type = "range";
    range.name = c.key;
    range.min = c.min;
    range.max = c.max;
    range.step = c.step;
    field.appendChild(row);
    field.appendChild(range);
    field.appendChild(el("span", "hint", c.hint));
    sliders.appendChild(field);
  });
  data.presets.forEach(function (preset) {
    var button = el("button", "preset");
    button.type = "button";
    button.setAttribute("data-preset", JSON.stringify(preset.look));
    var img = el("img");
    img.alt = "";
    button.appendChild(img);
    button.appendChild(el("span", "", preset.name));
    button.addEventListener("click", function () {
      set(Object.assign({}, defaults, preset.look));
    });
    presetList.appendChild(button);
  });

  function presets() {
    presetList.querySelectorAll("[data-preset]").forEach(function (button) {
      var look = Object.assign({}, defaults, JSON.parse(button.getAttribute("data-preset")));
      button.querySelector("img").src = src(look);
    });
  }

  var timer = 0;
  function update() {
    var look = current();
    keys.forEach(function (key) {
      document.querySelector('[data-out="' + key + '"]').textContent = String(look[key]);
    });
    var pad = look.pad;
    guideBox.setAttribute("x", String(pad));
    guideBox.setAttribute("y", String(pad));
    guideBox.setAttribute("width", String(1200 - 2 * pad));
    guideBox.setAttribute("height", String(630 - 2 * pad));
    json.textContent = JSON.stringify(look, null, 2);
    var changed = Object.keys(look).filter(function (key) {
      return look[key] !== defaults[key];
    });
    var hash = new URLSearchParams([["cover", coverSelect.value]]);
    changed.forEach(function (key) {
      hash.set(key, String(look[key]));
    });
    history.replaceState(null, "", "#" + hash.toString());
    clearTimeout(timer);
    timer = window.setTimeout(function () {
      status.textContent = "Rendering...";
      preview.src = src(look);
    }, 120);
  }

  function set(look) {
    keys.forEach(function (key) {
      input(key).value = String(look[key] !== undefined ? look[key] : defaults[key]);
    });
    update();
  }

  // Reads pasted settings: plain JSON, or JSON after "coverLook =", or key: value pairs.
  function parse(text) {
    var body = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1) || text;
    try {
      return JSON.parse(body);
    } catch (error) {
      var found = {};
      var re = /"?(\\w+)"?\\s*[:=]\\s*(-?[\\d.]+)/g;
      var m;
      while ((m = re.exec(body)) !== null) found[m[1]] = Number(m[2]);
      return found;
    }
  }

  preview.addEventListener("load", function () {
    status.textContent = "";
  });
  preview.addEventListener("error", function () {
    status.textContent = "Render failed: open the image address to see the error.";
  });
  form.addEventListener("input", function (event) {
    if (event.target.matches("[data-paste]")) return;
    update();
    if (event.target.matches("[data-cover], [data-title], [data-date]")) presets();
  });
  document.querySelector("[data-reset]").addEventListener("click", function () {
    set(defaults);
  });
  document.querySelector("[data-copy]").addEventListener("click", async function () {
    await navigator.clipboard.writeText(JSON.stringify(current()));
    status.textContent = "Copied.";
  });
  document.querySelector("[data-apply]").addEventListener("click", function () {
    var pasted = parse(document.querySelector("[data-paste]").value);
    var known = Object.keys(pasted).filter(function (key) {
      return keys.indexOf(key) !== -1 && Number.isFinite(Number(pasted[key]));
    });
    if (known.length === 0) {
      pasteStatus.textContent = "No settings found in that text.";
      return;
    }
    var next = current();
    known.forEach(function (key) {
      next[key] = Number(pasted[key]);
    });
    set(next);
    pasteStatus.textContent = "Applied " + known.length + " setting" + (known.length === 1 ? "" : "s") + ".";
  });
  document.querySelector("[data-guides-toggle]").addEventListener("change", function (event) {
    guides.classList.toggle("hidden", !event.target.checked);
  });

  // Settings live in the address, so a reload or a shared link keeps them.
  var saved = new URLSearchParams(location.hash.slice(1));
  if (data.covers.indexOf(saved.get("cover")) !== -1) coverSelect.value = saved.get("cover");
  set(Object.fromEntries(keys.map(function (key) {
    return [key, saved.has(key) ? Number(saved.get(key)) : defaults[key]];
  })));
  presets();
})();
</script>
</body>
</html>`
}
