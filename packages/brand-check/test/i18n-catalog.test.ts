import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  checkI18n,
  i18nFailed,
  inputFiles,
  inputsHash,
  placeholdersIn,
  scriptPattern,
  STAMP_FILE,
} from "../src/i18n.ts";

let dir = "";
const schema = "https://inlang.com/schema/inlang-message-format";
const plural = (one: string, other: string, extra: Record<string, string> = {}) => [
  {
    declarations: ["input count", "local countPlural = count: plural"],
    selectors: ["countPlural"],
    match: { "countPlural=one": one, "countPlural=other": other, ...extra },
  },
];

function put(path: string, value: unknown): void {
  const file = join(dir, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value, null, 2));
}

function project(name: string, patterns: string[], locales = ["en", "ar"]): string {
  put(`${name}/project.inlang/settings.json`, {
    baseLocale: "en",
    locales,
    modules: ["https://cdn.jsdelivr.net/npm/@inlang/plugin-message-format@4/dist/index.js"],
    "plugin.inlang.messageFormat": { pathPattern: patterns },
  });
  return join(dir, name);
}

const brand = "./node_modules/@hmziqrs/brand-core/messages/kit/{locale}.json";

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-i18n-"));
  for (const name of ["good", "bad", "order"]) {
    put(`${name}/node_modules/@hmziqrs/brand-core/messages/kit/en.json`, {
      $schema: schema,
      brandkit_kit_hello: "Hello {name}",
      brandkit_kit_items: plural("{count} item", "{count} items"),
    });
    put(`${name}/node_modules/@hmziqrs/brand-core/messages/kit/ar.json`, {
      $schema: schema,
      brandkit_kit_hello: "مرحبا {name}",
      brandkit_kit_items: plural("عنصر واحد", "{count} عنصر", {
        "countPlural=zero": "لا عناصر",
        "countPlural=two": "عنصران",
        "countPlural=few": "{count} عناصر",
        "countPlural=many": "{count} عنصرًا",
      }),
    });
  }
  put("good/messages/brand/ar.json", { $schema: schema, brandkit_kit_hello: "أهلًا {name}" });
  put("good/messages/en.json", { $schema: schema, app_title: "My app" });
  put("bad/messages/brand/ar.json", {
    $schema: schema,
    brandkit_kit_hello: "أهلًا {person}",
    brandkit_kit_gone: "قديم",
    brandkit_kit_items: plural("عنصر واحد", "{count} عنصر"),
  });
  put("bad/messages/en.json", {
    $schema: schema,
    brandkit_kit_extra: "Nope",
    app_title: "My app",
    app_count: "{count} files",
  });
  put("bad/messages/ar.json", { $schema: schema, app_title: "My app", app_count: "{count} ملفات" });
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("checkI18n", () => {
  test("a project that lists the brand packs first and overrides cleanly passes", async () => {
    const cwd = project("good", [brand, "./messages/brand/{locale}.json", "./messages/{locale}.json"]);
    const findings = await checkI18n({ cwd });
    expect(findings.filter((finding) => finding.level === "error")).toEqual([]);
    expect(i18nFailed(findings)).toBe(false);
  });

  test("reports placeholders, plural forms, orphans, brand keys outside overrides, untranslated project text and counts", async () => {
    const cwd = project("bad", [brand, "./messages/brand/{locale}.json", "./messages/{locale}.json"]);
    const findings = await checkI18n({ cwd });
    const codes = new Set(findings.map((finding) => finding.code));
    for (const code of ["placeholders", "plurals", "orphan", "brand-key", "untranslated", "numeric"])
      expect(codes.has(code)).toBe(true);
    expect(findings.some((finding) => finding.code === "numeric" && finding.locale === "ar")).toBe(true);
  });

  test("flags a bare paraglide plugin even beside brandI18n", async () => {
    const cwd = project("config", [brand]);
    put(
      "config/vite.config.ts",
      'import { brandI18n } from "@hmziqrs/brand-core/vite";\nimport { paraglideVitePlugin } from "@inlang/paraglide-js";\nbrandI18n();\nparaglideVitePlugin({ project: "./project.inlang" });\n',
    );
    const findings = await checkI18n({ cwd });
    expect(findings.some((finding) => finding.code === "output")).toBe(true);
  });

  test("requires a resolvable plugin-message-format v4 module", async () => {
    const cwd = project("plugin-missing", [brand]);
    put("plugin-missing/project.inlang/settings.json", {
      baseLocale: "en",
      locales: ["en"],
      modules: ["./node_modules/@inlang/plugin-message-format/dist/index.js"],
      "plugin.inlang.messageFormat": { pathPattern: [brand] },
    });
    const findings = await checkI18n({ cwd });
    expect(findings.some((finding) => finding.code === "plugin")).toBe(true);
  });

  test("wants the brand packs before the project's own files", async () => {
    const cwd = project("order", ["./messages/{locale}.json", brand]);
    const findings = await checkI18n({ cwd });
    expect(findings.some((finding) => finding.code === "order" && finding.level === "error")).toBe(true);
  });

  test("names a missing project", async () => {
    const findings = await checkI18n({ cwd: join(dir, "nowhere") });
    expect(findings.map((finding) => [finding.code, finding.level])).toEqual([["project", "error"]]);
  });

  test("calls compiled output older than the messages stale", async () => {
    const cwd = project("good", [brand, "./messages/brand/{locale}.json", "./messages/{locale}.json"]);
    put("good/src/paraglide/runtime.js", "export {};\n");
    const past = new Date(Date.now() - 60_000);
    utimesSync(join(cwd, "src/paraglide/runtime.js"), past, past);
    const findings = await checkI18n({ cwd });
    expect(findings.some((finding) => finding.code === "stale")).toBe(true);
  });
});

describe("compiled output stamp", () => {
  const cwd = () => project("good", [brand, "./messages/brand/{locale}.json", "./messages/{locale}.json"]);
  const stampOf = (base: string) => {
    const projectDir = join(base, "project.inlang");
    const settings = JSON.parse(readFileSync(join(projectDir, "settings.json"), "utf8")) as Parameters<
      typeof inputFiles
    >[1];
    return inputsHash(inputFiles(projectDir, settings));
  };
  const stampPath = (base: string) => join(base, "src/paraglide", STAMP_FILE);

  test("trusts a matching content stamp over older mtimes", async () => {
    const base = cwd();
    put("good/src/paraglide/runtime.js", "export {};\n");
    const past = new Date(Date.now() - 60_000);
    utimesSync(join(base, "src/paraglide/runtime.js"), past, past);
    put(`good/src/paraglide/${STAMP_FILE}`, `${stampOf(base)}\n`);
    const findings = await checkI18n({ cwd: base });
    rmSync(stampPath(base), { force: true });
    expect(findings.some((finding) => finding.code === "stale")).toBe(false);
  });

  test("flags a stamp that differs from the messages even when the build is newer", async () => {
    const base = cwd();
    put("good/src/paraglide/runtime.js", "export {};\n");
    const future = new Date(Date.now() + 3_600_000);
    utimesSync(join(base, "src/paraglide/runtime.js"), future, future);
    put(`good/src/paraglide/${STAMP_FILE}`, "0000\n");
    const findings = await checkI18n({ cwd: base });
    rmSync(stampPath(base), { force: true });
    expect(findings.some((finding) => finding.code === "stale")).toBe(true);
  });
});

describe("untranslated allowlist", () => {
  test("allows brand fonts and each project locale's endonym", async () => {
    const pack = {
      $schema: schema,
      brandkit_kit_font_onest: "Onest",
      brandkit_kit_font_doto: "Doto",
      brandkit_kit_font_mono: "JetBrains Mono",
      brandkit_kit_font_arabic: "Noto Sans Arabic",
      brandkit_kit_language_name: "English",
      brandkit_kit_hello: "Hello",
    };
    put("allow/node_modules/@hmziqrs/brand-core/messages/kit/en.json", pack);
    put("allow/node_modules/@hmziqrs/brand-core/messages/kit/ar.json", pack);
    const cwd = project("allow", [brand]);
    const findings = await checkI18n({ cwd });
    expect(findings.filter((finding) => finding.code === "untranslated").map((finding) => finding.key)).toEqual([
      "brandkit_kit_hello",
    ]);
  });
});

describe("glossary", () => {
  const audit = async (name: string, english: Record<string, string>, chinese: Record<string, string>) => {
    put(`${name}/node_modules/@hmziqrs/brand-core/messages/kit/en.json`, { $schema: schema, ...english });
    put(`${name}/node_modules/@hmziqrs/brand-core/messages/kit/zh.json`, { $schema: schema, ...chinese });
    const findings = await checkI18n({ cwd: project(name, [brand], ["en", "zh"]) });
    return findings.filter((finding) => finding.code === "glossary").map((finding) => finding.message);
  };

  test("flags one English term with two translations", async () => {
    const messages = await audit(
      "glossary-term",
      { brandkit_kit_one: "Privacy", brandkit_kit_two: "Privacy" },
      { brandkit_kit_one: "隐私", brandkit_kit_two: "私隐" },
    );
    expect(messages).toHaveLength(1);
  });

  test("treats full-width punctuation as the same translation", async () => {
    const messages = await audit(
      "glossary-punctuation",
      { brandkit_kit_one: "No results", brandkit_kit_two: "No results." },
      { brandkit_kit_one: "无结果", brandkit_kit_two: "无结果。" },
    );
    expect(messages).toEqual([]);
  });

  test("skips the two halves of a split title, whose word order can change", async () => {
    const messages = await audit(
      "glossary-split",
      { brandkit_kit_nav: "Privacy", brandkit_kit_page_title_a: "Privacy ", brandkit_kit_page_title_b: "Policy." },
      { brandkit_kit_nav: "隐私", brandkit_kit_page_title_a: "政策：", brandkit_kit_page_title_b: "隐私。" },
    );
    expect(messages).toEqual([]);
  });
});

describe("placeholdersIn", () => {
  test("lists the names in braces", () => {
    expect(placeholdersIn("Hi {name}, you have { count } new")).toEqual(["name", "count"]);
  });
});

describe("locales brand ships no pack for", () => {
  const audit = async (name: string, locale: string, translated: Record<string, string>) => {
    put(`${name}/node_modules/@hmziqrs/brand-core/messages/kit/en.json`, {
      $schema: schema,
      brandkit_kit_save: "Save",
      brandkit_kit_close: "Close",
    });
    put(`${name}/messages/brand/${locale}.json`, { $schema: schema, ...translated });
    const findings = await checkI18n({
      cwd: project(name, [brand, "./messages/brand/{locale}.json"], ["en", locale]),
    });
    return findings.filter((finding) => finding.code === "untranslated").map((finding) => finding.key);
  };

  test("checks Urdu, whose Nastaliq script code has no Unicode property", async () => {
    expect(await audit("urdu", "ur", { brandkit_kit_save: "محفوظ کریں", brandkit_kit_close: "Shut" })).toEqual([
      "brandkit_kit_close",
    ]);
  });

  test("checks Japanese across kana and kanji", async () => {
    expect(await audit("japanese", "ja", { brandkit_kit_save: "保存", brandkit_kit_close: "とじる" })).toEqual([]);
    expect(await audit("japanese-latin", "ja", { brandkit_kit_save: "Hozon", brandkit_kit_close: "閉じる" })).toEqual([
      "brandkit_kit_save",
    ]);
  });

  test("asks every language not written in Latin for a letter outside Latin", () => {
    const alphabet = [..."abcdefghijklmnopqrstuvwxyz"];
    const names = new Intl.DisplayNames(["en"], { type: "language", fallback: "none" });
    const languages = alphabet
      .flatMap((first) => alphabet.map((second) => first + second))
      .filter((tag) => names.of(tag));
    for (const tag of [...languages, "ckb", "yue", "pa-Arab", "zh-Hant", "tlh-Piqd"]) {
      const latin = new Intl.Locale(tag).maximize().script?.startsWith("Lat") ?? true;
      const pattern = scriptPattern(tag);
      expect([tag, pattern === undefined]).toEqual([tag, latin]);
      expect([tag, pattern?.test("Close")]).toEqual([tag, latin ? undefined : false]);
    }
  });
});
