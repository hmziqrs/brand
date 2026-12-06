#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { allRules, checkHtml, checkSource, htmlRules, optInRules, sourceRules } from "../index.ts"
import type { Finding } from "../index.ts"

const sinceRules = ["comments", "suppressions"]
const usage = `Usage: brand check [paths...] [options]

Checks the hmziq brand rules.
  Source rules (${sourceRules.join(", ")}) run on the given paths, default ./src.
  HTML rules (${htmlRules.join(", ")}) run on built pages: --html <dir>, default ./dist when it holds .html files.

Options:
  --rules a,b           only these rules (${allRules.join(", ")}); ${optInRules.join(" and ")} run only when named
  --since <rev>         ${sinceRules.join(" and ")} report only what is new since this git revision
  --html <dir>          run the HTML rules on this folder of built pages
  --no-html             skip the HTML rules
  --stylesheet <css>    the Tailwind entry stylesheet the classes rule compiles against
                        (default: src/styles/app.css, src/styles/global.css or src/app.css)
  --format text|json    output format, default text
  --warn <rule>         report this rule as a warning, not an error (repeatable, or a,b)
  -h, --help            show this

Config: package.json "brand": { "check": { "exempt": ["globs"], "warn": ["rules"], "stylesheet": "src/styles/app.css" } }
Exit 1 when any finding is an error.`

interface Args {
  command: string
  paths: string[]
  rules?: string[]
  html?: string | false
  format: string
  warn: string[]
  stylesheet: string[]
  since?: string
  help: boolean
}

function parse(argv: string[]): Args {
  const out: Args = {
    command: "",
    paths: [],
    format: "text",
    warn: [],
    stylesheet: [],
    help: false,
  }
  const list = (v: string | undefined) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean)
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const [flag, inline] = arg.startsWith("--") && arg.includes("=") ? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)] : [arg, undefined]
    const value = () => inline ?? argv[++i]
    if (["-h", "--help"].includes(flag)) out.help = true
    else if (flag === "--rules") out.rules = list(value())
    else if (flag === "--html") out.html = value()
    else if (flag === "--no-html") out.html = false
    else if (flag === "--format") out.format = value() ?? "text"
    else if (flag === "--warn") out.warn.push(...list(value()))
    else if (flag === "--stylesheet") out.stylesheet.push(...list(value()))
    else if (flag === "--since") out.since = value()
    else if (flag.startsWith("-")) throw new Error(`Unknown option ${flag}`)
    else if (!out.command) out.command = arg
    else out.paths.push(arg)
  }
  return out
}

function readConfig(cwd: string) {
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

const show = (cwd: string, file: string) => {
  const rel = relative(cwd, file)
  return rel && !rel.startsWith("..") ? rel : file
}

function holdsHtml(dir: string) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return false
  const walk = (d: string): boolean =>
    readdirSync(d, { withFileTypes: true }).some((e) =>
      e.isDirectory() ? !e.name.startsWith(".") && e.name !== "node_modules" && walk(join(d, e.name)) : e.name.endsWith(".html"),
    )
  return walk(dir)
}

type CheckOptions = {
  cwd: string
  warn: Set<string>
  srcRules: typeof sourceRules
  pageRules: typeof htmlRules
  paths: string[]
  htmlDir: string | undefined
  stylesheet: string[]
  format: "text" | "json"
  since: string | undefined
}

function validateArgs(args: ReturnType<typeof parse>): number | undefined {
  if (args.command !== "check") {
    console.error(`Unknown command ${args.command}\n\n${usage}`)
    return 2
  }
  if (args.format !== "text" && args.format !== "json") {
    console.error("--format must be text or json")
    return 2
  }
  const unknown = [...(args.rules ?? []), ...args.warn].filter((rule) => !(allRules as readonly string[]).includes(rule))
  if (!unknown.length) return undefined
  console.error(`Unknown rule ${unknown.join(", ")}. Rules: ${allRules.join(", ")}`)
  return 2
}

function checkOptions(args: ReturnType<typeof parse>, config: ReturnType<typeof readConfig>, cwd: string): CheckOptions | number {
  const warn = new Set([...config.warn, ...args.warn])
  const wanted = (rule: string) => (args.rules ? args.rules.includes(rule) : !(optInRules as readonly string[]).includes(rule))
  const pageRules = htmlRules.filter(wanted)
  const stylesheet = [args.stylesheet, config.stylesheet].find((list) => list.length) ?? ["src/styles/app.css", "src/styles/global.css", "src/app.css"].filter((path) => existsSync(join(cwd, path))).slice(0, 1)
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
  return { cwd, warn, srcRules, pageRules, paths, htmlDir, stylesheet, format: args.format as "text" | "json", since: args.since }
}

type Levelled = Finding & { level: "warning" | "error" }

function groupByFile(levelled: Levelled[], cwd: string) {
  const byFile = new Map<string, Levelled[]>()
  for (const f of levelled) {
    const key = show(cwd, f.file)
    byFile.set(key, [...(byFile.get(key) ?? []), f])
  }
  return byFile
}

function printFile(file: string, list: Levelled[]) {
  console.log(file)
  for (const f of list) {
    const where = f.line ? `${f.line}`.padStart(5) : "    -"
    const slot = f.slot ? ` [${f.slot}]` : ""
    console.log(`${where}  ${f.level === "error" ? "error" : "warn "}  ${f.rule.padEnd(8)}  ${f.snippet}${slot}`)
    console.log(`${" ".repeat(7)}${" ".repeat(7)}${f.message}`)
  }
}

function summaryLine(levelled: Levelled[], byFile: Map<string, Levelled[]>, errors: number, warnings: number, options: CheckOptions) {
  const counts: Record<string, number> = {}
  for (const f of levelled) counts[f.rule] = (counts[f.rule] ?? 0) + 1
  const summary = Object.entries(counts).map(([rule, n]) => `${rule} ${n}`).join(", ")
  const scope = [options.paths.length ? `source: ${options.paths.join(" ")}` : "", options.htmlDir ? `html: ${options.htmlDir}` : ""].filter(Boolean).join("; ")
  if (!levelled.length) return `Brand check passed (${scope}).`
  return `\n${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"} (${summary}) in ${byFile.size} file${byFile.size === 1 ? "" : "s"} (${scope}).`
}

function printReport(levelled: Levelled[], cwd: string, options: CheckOptions): number {
  const errors = levelled.filter((f) => f.level === "error").length
  const warnings = levelled.length - errors
  if (options.format === "json") {
    console.log(JSON.stringify({ errors, warnings, findings: levelled.map((f) => ({ ...f, file: show(cwd, f.file) })) }, null, 2))
    return errors ? 1 : 0
  }
  const byFile = groupByFile(levelled, cwd)
  for (const [file, list] of byFile) printFile(file, list)
  console.log(summaryLine(levelled, byFile, errors, warnings, options))
  return errors ? 1 : 0
}

async function main() {
  let args
  try {
    args = parse(process.argv.slice(2))
  } catch (error) {
    console.error(String((error as Error).message))
    console.error(usage)
    return 2
  }
  if (args.help || !args.command) {
    console.log(usage)
    return args.help ? 0 : 2
  }
  const invalid = validateArgs(args)
  if (invalid !== undefined) return invalid
  const cwd = process.cwd()
  const options = checkOptions(args, readConfig(cwd), cwd)
  if (typeof options === "number") return options
  const findings: Finding[] = []
  try {
    if (options.paths.length && options.srcRules.length) findings.push(...(await checkSource(options.paths, { rules: options.srcRules, exempt: readConfig(cwd).exempt, cwd, stylesheet: options.stylesheet.length ? options.stylesheet : undefined, since: options.since })))
    if (options.htmlDir && options.pageRules.length) findings.push(...(await checkHtml(options.htmlDir, { rules: options.pageRules, exempt: readConfig(cwd).exempt, cwd })))
  } catch (error) {
    const e = error as Error & { missing?: string[] }
    console.error(e.missing ? `Not found: ${e.missing.map((p) => show(cwd, p)).join(", ")}` : String(e.stack ?? e))
    return 2
  }
  const levelled: Levelled[] = findings.map((f) => ({ ...f, level: options.warn.has(f.rule) ? "warning" : "error" }))
  return printReport(levelled, cwd, options)
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error)
    process.exit(2)
  },
)

