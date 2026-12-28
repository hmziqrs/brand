export type AskAiProvider = "chatgpt" | "claude" | "perplexity" | "grok" | "google-ai" | "gemini";

export type AskAiIntent = "site" | "summarize" | "compare" | "docs";

export type AskAiInput = {
  url: string;
  title?: string;
  intent?: AskAiIntent;
  prompt?: string;
  markdownUrl?: string;
  llmsUrl?: string;
};

export type AskAiProviderInfo = {
  id: AskAiProvider;
  label: string;
  prefillsQuery: boolean;
  href: (prompt: string) => string;
};

const encode = encodeURIComponent;

export const DEFAULT_ASK_AI_INTENT: AskAiIntent = "summarize";

export const askAiOrder: readonly AskAiProvider[] = ["chatgpt", "claude", "perplexity"];

export const aiProviders: Readonly<Record<AskAiProvider, AskAiProviderInfo>> = {
  chatgpt: {
    id: "chatgpt",
    label: "ChatGPT",
    prefillsQuery: true,
    href: (prompt) => `https://chatgpt.com/?q=${encode(prompt)}`,
  },
  claude: {
    id: "claude",
    label: "Claude",
    prefillsQuery: true,
    href: (prompt) => `https://claude.ai/new?q=${encode(prompt)}`,
  },
  perplexity: {
    id: "perplexity",
    label: "Perplexity",
    prefillsQuery: true,
    href: (prompt) => `https://www.perplexity.ai/search?q=${encode(prompt)}`,
  },
  grok: {
    id: "grok",
    label: "Grok",
    prefillsQuery: true,
    href: (prompt) => `https://grok.com/?q=${encode(prompt)}`,
  },
  "google-ai": {
    id: "google-ai",
    label: "Google AI Mode",
    prefillsQuery: true,
    href: (prompt) => `https://www.google.com/search?udm=50&q=${encode(prompt)}`,
  },
  gemini: {
    id: "gemini",
    label: "Gemini",
    prefillsQuery: false,
    // why: Google Gemini ignores ?q= and ?prompt= query parameters, so it opens the bare app URL with clipboard copy.
    href: () => "https://gemini.google.com/app",
  },
};

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed !== undefined && trimmed.length > 0 ? trimmed : undefined;
}

export function resolveAskAiUrl(input: Pick<AskAiInput, "url" | "markdownUrl" | "llmsUrl">): string {
  const base = nonEmpty(input.url);
  const preferred = nonEmpty(input.markdownUrl) ?? nonEmpty(input.llmsUrl);
  if (preferred !== undefined) {
    if (base !== undefined) {
      try {
        return new URL(preferred, base).href;
      } catch {
        return preferred;
      }
    }
    return preferred;
  }
  return base ?? "";
}

function promptSubject(title: string | undefined, target: string | undefined): string {
  if (title !== undefined && target !== undefined) return `"${title}" (${target})`;
  if (title !== undefined) return `"${title}"`;
  return target ?? "this page";
}

export function askAiPrompt(input: AskAiInput): string {
  const custom = nonEmpty(input.prompt);
  if (custom) return custom;
  const subject = promptSubject(nonEmpty(input.title), nonEmpty(resolveAskAiUrl(input)));
  const intent = input.intent ?? DEFAULT_ASK_AI_INTENT;
  if (intent === "site") return `Read ${subject} and explain what it offers, who it is for, and where to start.`;
  if (intent === "compare") return `Read ${subject} and compare its approach, tradeoffs, and fit against alternatives.`;
  if (intent === "docs") return `Read ${subject} and help me answer questions or solve a task using these docs.`;
  return `Read ${subject} and summarize the key points clearly.`;
}

export function askAiHref(provider: AskAiProvider, input: AskAiInput): string {
  return aiProviders[provider].href(askAiPrompt(input));
}

export function askAiLabel(provider: AskAiProvider): string {
  return aiProviders[provider].label;
}
