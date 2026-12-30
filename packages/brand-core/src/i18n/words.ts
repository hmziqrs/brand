import { BRAND_BASE_LOCALE } from "./packs.ts";

type Words = { en: string; ar: string; zh: string };

const kitWords = {
  copyCode: { en: "Copy code", ar: "نسخ الرمز", zh: "复制代码" },
  closeSearch: { en: "Close search", ar: "إغلاق البحث", zh: "关闭搜索" },
  table: { en: "Table", ar: "جدول", zh: "表格" },
  terminalOutput: { en: "Terminal output", ar: "مخرجات الطرفية", zh: "终端输出" },
  moreFrom: { en: "More from {siteName}", ar: "المزيد من {siteName}", zh: "{siteName} 的更多内容" },
} satisfies Record<string, Words>;

const changeKinds: Readonly<Record<string, Words>> = {
  Added: { en: "Added", ar: "إضافات", zh: "新增" },
  Changed: { en: "Changed", ar: "تغييرات", zh: "变更" },
  Deprecated: { en: "Deprecated", ar: "مهملة", zh: "弃用" },
  Removed: { en: "Removed", ar: "محذوفة", zh: "移除" },
  Fixed: { en: "Fixed", ar: "إصلاحات", zh: "修复" },
  Security: { en: "Security", ar: "الأمان", zh: "安全" },
  Blog: { en: "Blog", ar: "المدونة", zh: "博客" },
  CI: { en: "CI", ar: "التكامل المستمر", zh: "持续集成" },
  Tests: { en: "Tests", ar: "الاختبارات", zh: "测试" },
  Features: { en: "Features", ar: "الميزات", zh: "功能" },
};

const inLocale = (words: Words, locale: string = BRAND_BASE_LOCALE): string =>
  locale === "ar" || locale === "zh" ? words[locale] : words.en;

export const kitWord = (word: keyof typeof kitWords, locale?: string): string => inLocale(kitWords[word], locale);

export const moreFromLabel = (siteName: string, locale?: string): string =>
  kitWord("moreFrom", locale).replace("{siteName}", () => siteName);

export function changeKindLabel(kind: string, locale?: string): string {
  const words = Object.hasOwn(changeKinds, kind) ? changeKinds[kind] : undefined;
  return words ? inLocale(words, locale) : kind;
}
