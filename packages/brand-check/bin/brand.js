#!/usr/bin/env bun
// brand check [paths...] [--rules a,b] [--html <dir>] [--stylesheet <css>] [--format text|json] [--warn <rule>]
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { allRules, checkHtml, checkSource, htmlRules, sourceRules } from "../index.js"

const usage = `Usage: brand check [paths...] [options]

Checks the hmziq brand rules.
  Source rules (${sourceRules.join(", ")}) run on the given paths, default ./src.
  HTML rules (${htmlRules.join(", ")}) run on built pages: --html <dir>, default ./dist when it holds .html files.

Options:
  --rules a,b           only these rules (${allRules.join(", ")})
  --html <dir>          run the HTML rules on this folder of built pages
  --no-html             skip the HTML rules
  --stylesheet <css>    the Tailwind entry stylesheet the classes rule compiles against
                        (default: src/styles/app.css, src/styles/global.css or src/app.css)
  --format text|json    output format, default text
  --warn <rule>         report this rule as a warning, not an error (repeatable, or a,b)
  -h, --help            show this

Config: package.json "brand": { "check": { "exempt": ["globs"], "warn": ["rules"], "stylesheet": "src/styles/app.css" } }
Inline: a comment with "brand-check-ignore-next-line <rule>" skips the next line.
HTML: data-brand-allow="above-h1 labels" on an element skips its subtree for those rules.
Exit 1 when any finding is an error.`

/** @param {string[]} argv */
function parse(argv) {
  const out = {
    command: "",
    paths: /** @type {string[]} */ ([]),
    rules: /** @type {string[] | undefined} */ (undefined),
    html: /** @type {string | false | undefined} */ (undefined),
    format: "text",
    warn: /** @type {string[]} */ ([]),
    stylesheet: /** @type {string[]} */ ([]),
    help: false,
  }
  const list = (/** @type {string | undefined} */ v) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean)
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const [flag, inline] = arg.startsWith("--") && arg.includes("=") ? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)] : [arg, undefined]
    const value = () => inline ?? argv[++i]
    if (flag === "-h" || flag === "--help") out.help = true
    else if (flag === "--rules") out.rules = list(value())
    else if (flag === "--html") out.html = value()
    else if (flag === "--no-html") out.html = false
    else if (flag === "--format") out.format = value() ?? "text"
    else if (flag === "--warn") out.warn.push(...list(value()))
    else if (flag === "--stylesheet") out.stylesheet.push(...list(value()))
    else if (flag.startsWith("-")) throw new Error(`Unknown option ${flag}`)
    else if (!out.command) out.command = arg
    else out.paths.push(arg)
  }
  return out
}

/** @param {string} cwd */
function readConfig(cwd) {
  const file = join(cwd, "package.json")
  if (!existsSync(file)) return { exempt: [], warn: [], stylesheet: [] }
  const pkg = JSON.parse(readFileSync(file, "utf8"))
  const check = pkg?.brand?.check ?? {}
  return {
    exempt: Array.isArray(check.exempt) ? check.exempt.map(String) : [],
    warn: Array.isArray(check.warn) ? check.warn.map(String) : [],
    stylesheet: [check.stylesheet ?? []].flat().map(String),
  }
}

/** Path relative to cwd when inside it, else absolute. @param {string} cwd @param {string} file */
const show = (cwd, file) => {
  const rel = relative(cwd, file)
  return rel && !rel.startsWith("..") ? rel : file
}

/** @param {string} dir */
function holdsHtml(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return false
  /** @param {string} d @returns {boolean} */
  const walk = (d) =>
    readdirSync(d, { withFileTypes: true }).some((e) =>
      e.isDirectory() ? !e.name.startsWith(".") && e.name !== "node_modules" && walk(join(d, e.name)) : e.name.endsWith(".html"),
    )
  return walk(dir)
}

async function main() {
  let args
  try {
    args = parse(process.argv.slice(2))
  } catch (error) {
    console.error(String(/** @type {Error} */ (error).message))
    console.error(usage)
    return 2
  }
  if (args.help || !args.command) {
    console.log(usage)
    return args.help ? 0 : 2
  }
  if (args.command !== "check") {
    console.error(`Unknown command ${args.command}\n\n${usage}`)
    return 2
  }
  if (args.format !== "text" && args.format !== "json") {
    console.error(`--format must be text or json`)
    return 2
  }
  const unknown = [...(args.rules ?? []), ...args.warn].filter((r) => !(/** @type {readonly string[]} */ (allRules)).includes(r))
  if (unknown.length) {
    console.error(`Unknown rule ${unknown.join(", ")}. Rules: ${allRules.join(", ")}`)
    return 2
  }

  const cwd = process.cwd()
  const config = readConfig(cwd)
  const warn = new Set([...config.warn, ...args.warn])
  const wanted = (/** @type {string} */ rule) => !args.rules || args.rules.includes(rule)
  const pageRules = htmlRules.filter(wanted)
  const stylesheet = [args.stylesheet, config.stylesheet].find((list) => list.length) ??
    ["src/styles/app.css", "src/styles/global.css", "src/app.css"].filter((path) => existsSync(join(cwd, path))).slice(0, 1)
  let srcRules = sourceRules.filter(wanted)
  if (srcRules.includes("classes") && !stylesheet.length) {
    if (args.rules) {
      console.error("The classes rule needs the site's Tailwind stylesheet: --stylesheet <css> or brand.check.stylesheet in package.json.")
      return 2
    }
    console.error("classes skipped: no Tailwind stylesheet found (set brand.check.stylesheet in package.json).")
    srcRules = srcRules.filter((rule) => rule !== "classes")
  }

  let paths = args.paths
  if (!paths.length && existsSync(join(cwd, "src"))) paths = ["src"]
  const htmlDir = args.html === false ? undefined : (args.html ?? (holdsHtml(join(cwd, "dist")) ? "dist" : undefined))
  if (!paths.length && !htmlDir) {
    console.error("Nothing to check: no paths given, no ./src, and no built pages in ./dist.")
    return 2
  }

  /** @type {import("../index.js").Finding[]} */
  const findings = []
  try {
    if (paths.length && srcRules.length) findings.push(...(await checkSource(paths, { rules: srcRules, exempt: config.exempt, cwd, stylesheet: stylesheet.length ? stylesheet : undefined })))
    if (htmlDir && pageRules.length) findings.push(...(await checkHtml(htmlDir, { rules: pageRules, exempt: config.exempt, cwd })))
  } catch (error) {
    const e = /** @type {Error & { missing?: string[] }} */ (error)
    console.error(e.missing ? `Not found: ${e.missing.map((p) => show(cwd, p)).join(", ")}` : String(e.stack ?? e))
    return 2
  }

  const levelled = findings.map((f) => ({ ...f, level: warn.has(f.rule) ? "warning" : "error" }))
  const errors = levelled.filter((f) => f.level === "error").length
  const warnings = levelled.length - errors

  if (args.format === "json") {
    console.log(JSON.stringify({ errors, warnings, findings: levelled.map((f) => ({ ...f, file: show(cwd, f.file) })) }, null, 2))
    return errors ? 1 : 0
  }

  /** @type {Map<string, typeof levelled>} */
  const byFile = new Map()
  for (const f of levelled) {
    const key = show(cwd, f.file)
    byFile.set(key, [...(byFile.get(key) ?? []), f])
  }
  for (const [file, list] of byFile) {
    console.log(file)
    for (const f of list) {
      const where = f.line ? `${f.line}`.padStart(5) : "    -"
      const slot = f.slot ? ` [${f.slot}]` : ""
      console.log(`${where}  ${f.level === "error" ? "error" : "warn "}  ${f.rule.padEnd(8)}  ${f.snippet}${slot}`)
      console.log(`${" ".repeat(7)}${" ".repeat(7)}${f.message}`)
    }
  }
  /** @type {Record<string, number>} */
  const counts = {}
  for (const f of levelled) counts[f.rule] = (counts[f.rule] ?? 0) + 1
  const summary = Object.entries(counts).map(([rule, n]) => `${rule} ${n}`).join(", ")
  const scope = [paths.length ? `source: ${paths.join(" ")}` : "", htmlDir ? `html: ${htmlDir}` : ""].filter(Boolean).join("; ")
  if (!levelled.length) console.log(`Brand check passed (${scope}).`)
  else console.log(`\n${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"} (${summary}) in ${byFile.size} file${byFile.size === 1 ? "" : "s"} (${scope}).`)
  return errors ? 1 : 0
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error)
    process.exit(2)
  },
)

