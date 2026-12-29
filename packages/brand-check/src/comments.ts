import { extname } from "node:path";
import { lineAt } from "./files.ts";
import { voidTags } from "./markup.ts";
import type { Comment } from "./types.ts";

const keywords = new Set([
  "return",
  "typeof",
  "case",
  "do",
  "else",
  "in",
  "of",
  "new",
  "delete",
  "void",
  "throw",
  "yield",
  "await",
  "instanceof",
]);
const isWordCode = (c: number): boolean =>
  (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95 || c === 36 || c > 127;
const isWord = (c: string | undefined) => c !== undefined && isWordCode(c.charCodeAt(0));
const isSpace = (c: string | undefined) => c === " " || c === "\t" || c === "\n" || c === "\r";
const opensTag = (c: string | undefined) => {
  if (c === undefined) return false;
  const code = c.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 62;
};
const isName = (c: string | undefined) => isWord(c) || c === "." || c === ":" || c === "-";
const blockEnd = /\{\s*\/(?![/*])/y;
const nesting = (c: string) => (c === "{" ? 1 : c === "}" ? -1 : 0);
const operandAfter = (c: string, operand: boolean) => (isSpace(c) ? operand : c !== ")" && c !== "]");

class CommentTokenizer {
  private i = 0;
  private found: Comment[] = [];
  private readonly n: number;
  private lowerCache: string | undefined;
  private readonly ext: string;

  private readonly source: string;

  constructor(source: string, file: string) {
    this.source = source;
    this.n = source.length;
    this.ext = extname(file).slice(1).toLowerCase();
  }

  private get lower(): string {
    this.lowerCache ??= this.source.toLowerCase();
    return this.lowerCache;
  }

  private push(kind: Comment["kind"], start: number) {
    this.found.push({
      kind,
      start,
      end: this.i,
      line: lineAt(this.source, start),
      text: this.source.slice(start, this.i),
    });
  }

  private lineComment(limit: number) {
    const start = this.i;
    while (this.i < limit && this.source[this.i] !== "\n") this.i++;
    this.push(start === 0 && this.source.startsWith("#!") ? "shebang" : "line", start);
  }

  private delimited(open: string, close: string, kind: Comment["kind"], limit: number) {
    const start = this.i;
    const end = this.source.indexOf(close, this.i + open.length);
    this.i = end < 0 || end + close.length > limit ? limit : end + close.length;
    this.push(kind, start);
  }

  private quoted(limit: number, multiline: boolean) {
    const quote = this.source[this.i++];
    while (this.i < limit) {
      const c = this.source[this.i++];
      if (c === "\\") this.i++;
      else if (c === quote || (c === "\n" && !multiline)) return;
    }
  }

  private regexEnd(limit: number) {
    let inClass = false;
    for (let j = this.i + 1; j < limit; j++) {
      const c = this.source[j];
      if (c === "\n") return -1;
      if (c === "\\") j++;
      else if (c === "[") inClass = true;
      else if (c === "]") inClass = false;
      else if (c === "/" && !inClass) {
        j++;
        while (j < limit && isWord(this.source[j])) j++;
        return j;
      }
    }
    return -1;
  }

  private template(limit: number, jsx: boolean) {
    this.i++;
    while (this.i < limit) {
      const c = this.source[this.i];
      if (c === "\\") this.i += 2;
      else if (c === "`") {
        this.i++;
        return;
      } else if (c === "$" && this.source[this.i + 1] === "{") {
        this.i++;
        this.expression(limit, jsx);
      } else this.i++;
    }
  }

  private expression(limit: number, jsx: boolean) {
    this.i++;
    this.script(limit, "brace", jsx);
  }

  private openTag(limit: number) {
    while (this.i < limit) {
      const c = this.source[this.i];
      if (c === '"' || c === "'") this.quoted(limit, true);
      else if (c === "{") this.expression(limit, true);
      else if (c === "/" && this.source[this.i + 1] === ">") {
        this.i += 2;
        return true;
      } else if (c === ">") {
        this.i++;
        return false;
      } else this.i++;
    }
    return false;
  }

  private startTag(limit: number) {
    const start = ++this.i;
    while (this.i < limit && isName(this.source[this.i])) this.i++;
    const name = this.lower.slice(start, this.i);
    return this.openTag(limit) || voidTags.has(name);
  }

  private closeTag(limit: number) {
    const end = this.source.indexOf(">", this.i);
    this.i = end < 0 || end >= limit ? limit : end + 1;
    return -1;
  }

  private elementStep(limit: number): number | null {
    const c = this.source[this.i];
    if (this.source.startsWith("<!--", this.i)) this.delimited("<!--", "-->", "html", limit);
    else if (c === "{") this.expression(limit, true);
    else if (c === "}") return null;
    else if (c === "<" && this.source[this.i + 1] === "/") return this.closeTag(limit);
    else if (c === "<" && opensTag(this.source[this.i + 1])) return this.startTag(limit) ? 0 : 1;
    else this.i++;
    return 0;
  }

  private element(limit: number) {
    let depth = 0;
    while (this.i < limit) {
      const step = this.elementStep(limit);
      if (step === null) return;
      depth += step;
      if (depth <= 0) return;
    }
  }

  private comment(limit: number) {
    if (this.source[this.i] !== "/") return false;
    if (this.source[this.i + 1] === "/") this.lineComment(limit);
    else if (this.source[this.i + 1] === "*") this.delimited("/*", "*/", "block", limit);
    else return false;
    return true;
  }

  private stringLike(limit: number, jsx: boolean) {
    const c = this.source[this.i];
    if (c === '"' || c === "'") this.quoted(limit, false);
    else if (c === "`") this.template(limit, jsx);
    else return false;
    return true;
  }

  private operandLiteral(limit: number, jsx: boolean) {
    if (this.source[this.i] === "/") {
      const end = this.regexEnd(limit);
      if (end > 0) this.i = end;
      return end > 0;
    }
    if (!jsx || this.source[this.i] !== "<" || !opensTag(this.source[this.i + 1])) return false;
    this.element(limit);
    return true;
  }

  private word(limit: number) {
    const start = this.i;
    while (this.i < limit && isWord(this.source[this.i])) this.i++;
    return keywords.has(this.source.slice(start, this.i));
  }

  private fenceAt() {
    return this.source[this.i - 1] === "\n" && this.source.startsWith("---", this.i);
  }

  private script(limit: number, until: "end" | "brace" | "fence", jsx: boolean) {
    let depth = 0;
    let operand = true;
    while (this.i < limit) {
      if (until === "fence" && this.fenceAt()) {
        this.i += 3;
        return;
      }
      const c = this.source[this.i];
      if (this.comment(limit)) continue;
      if (this.stringLike(limit, jsx) || (operand && this.operandLiteral(limit, jsx))) {
        operand = false;
        continue;
      }
      if (isWord(c)) {
        operand = this.word(limit);
        continue;
      }
      const ch = c ?? "";
      depth += nesting(ch);
      this.i++;
      if (depth < 0 && until === "brace") return;
      operand = operandAfter(ch, operand);
    }
  }

  private css(limit: number) {
    while (this.i < limit) {
      const c = this.source[this.i];
      if (c === "/" && this.source[this.i + 1] === "*") this.delimited("/*", "*/", "block", limit);
      else if (c === '"' || c === "'") this.quoted(limit, false);
      else this.i++;
    }
  }

  private closingTag(region: string): number {
    const needle = `</${region}`;
    let at = this.i;
    while (at < this.n) {
      const idx = this.lower.indexOf(needle, at);
      if (idx < 0) return this.n;
      const before = this.source[idx - 1];
      const after = this.source[idx + needle.length] ?? "";
      if (before !== '"' && before !== "'" && before !== "`" && /[\s>]/.test(after)) return idx;
      at = idx + needle.length;
    }
    return this.n;
  }

  private endsBlock() {
    blockEnd.lastIndex = this.i;
    return this.ext === "svelte" && blockEnd.test(this.source);
  }

  private markup(braces: boolean) {
    while (this.i < this.n) {
      const c = this.source[this.i];
      const region =
        c === "<"
          ? this.lower.startsWith("<script", this.i)
            ? "script"
            : this.lower.startsWith("<style", this.i)
              ? "style"
              : ""
          : "";
      if (this.source.startsWith("<!--", this.i)) this.delimited("<!--", "-->", "html", this.n);
      else if (region && /[\s/>]/.test(this.source[this.i + region.length + 1] ?? "")) {
        this.i += region.length + 1;
        if (this.openTag(this.n)) continue;
        const end = this.closingTag(region);
        if (region === "script") this.script(end, "end", false);
        else this.css(end);
        this.i = end;
      } else if (braces && c === "{" && !this.endsBlock()) this.expression(this.n, this.ext === "astro");
      else this.i++;
    }
  }

  run(): Comment[] {
    const n = this.n;
    const ext = this.ext;
    if (ext === "css") this.css(n);
    else if (ext === "html" || ext === "svelte") this.markup(ext === "svelte");
    else if (ext === "astro") {
      while (isSpace(this.source[this.i])) this.i++;
      if (this.source.startsWith("---", this.i)) {
        this.i += 3;
        this.script(n, "fence", false);
      } else this.i = 0;
      this.markup(true);
    } else {
      if (this.source.startsWith("#!")) this.lineComment(n);
      this.script(n, "end", ext === "tsx" || ext === "jsx");
    }
    return this.found;
  }
}

const EMPTY_COMMENTS: Comment[] = [];
const MAX_COMMENT_CACHE = 64;
const lastComments = new Map<string, { source: string; comments: Comment[] }>();

function mayHaveComments(source: string): boolean {
  return source.includes("//") || source.includes("/*") || source.includes("<!--") || source.startsWith("#!");
}

export function tokenizeComments(file: string, source: string): Comment[] {
  if (!mayHaveComments(source)) return EMPTY_COMMENTS;
  const cached = lastComments.get(file);
  if (cached?.source === source) return cached.comments;
  const comments = new CommentTokenizer(source, file).run();
  if (lastComments.size >= MAX_COMMENT_CACHE) {
    const oldest = lastComments.keys().next();
    if (!oldest.done) lastComments.delete(oldest.value);
  }
  lastComments.set(file, { source, comments });
  return comments;
}
export function normalizeComment(text: string): string {
  return text
    .replace(/^#![^\n]*/, "")
    .replace(/^<!--|-->$/g, "")
    .replace(/^\/\*+|\*+\/$/g, "")
    .replace(/^\/\/+/, "")
    .replace(/^\s*\*\s?/gm, "")
    .trim();
}

export function unseenSince(file: string, previous?: string): (text: string) => boolean {
  if (previous === undefined) return () => true;
  const counts = new Map<string, number>();
  for (const comment of tokenizeComments(file, previous)) {
    const text = normalizeComment(comment.text);
    counts.set(text, (counts.get(text) ?? 0) + 1);
  }
  return (text) => {
    const left = counts.get(text) ?? 0;
    if (!left) return true;
    counts.set(text, left - 1);
    return false;
  };
}
