import type { ShellPart } from "@hmziqrs/brand-core/data";
export type { ShellPart };
const shellToken = /("(?:[^"\\]|\\.)*")|(\s--?[\w-]+)/g;

export function highlightShell(command: string): ShellPart[] {
  const [program = "", ...rest] = command.split(/(?=\s)/);
  const tail = rest.join("");
  const parts: ShellPart[] = [{ text: program, tone: "function" }];
  let last = 0;
  for (const m of tail.matchAll(shellToken)) {
    parts.push({ text: tail.slice(last, m.index) });
    parts.push({ text: m[0], tone: m[1] ? "string" : "keyword" });
    last = m.index + m[0].length;
  }
  parts.push({ text: tail.slice(last) });
  return parts;
}
