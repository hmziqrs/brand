import type { z } from "zod";

export type FormResult = { message: string; field?: string } | undefined;

export function settingsForm<Values extends Record<string, string>>(
  schema: z.ZodType<Values>,
  initial: Values,
  { result, saved: savedNow = false }: { result?: FormResult; saved?: boolean } = {},
) {
  let saved = $state<Values>({ ...initial });
  let values = $state<Values>({ ...initial });
  let touched = $state<Record<string, boolean>>({});
  let submitted = $state(false);
  let pending = $state(false);
  let savedFlash = $state(savedNow);
  let formError = $state<string | undefined>(result && !result.field ? result.message : undefined);
  let serverErrors = $state<Record<string, string>>(result?.field ? { [result.field]: result.message } : {});

  const dirty = $derived(
    Object.keys(values).some(
      (key) => (values as Record<string, string>)[key] !== (saved as Record<string, string>)[key],
    ),
  );

  $effect(() => {
    if (dirty) savedFlash = false;
  });

  function issueFor(name: string): string | undefined {
    const parsed = schema.safeParse(values);
    if (parsed.success) return undefined;
    return parsed.error.issues.find((issue) => issue.path[0] === name)?.message;
  }

  function fieldError(name: string): string | undefined {
    const client = touched[name] || submitted ? issueFor(name) : undefined;
    return client ?? serverErrors[name];
  }

  function blur(name: string): void {
    touched[name] = true;
  }

  function valid(): boolean {
    return schema.safeParse(values).success;
  }

  function markSubmitted(): void {
    submitted = true;
  }

  function focusFirstInvalid(): void {
    const first = Object.keys(values).find((key) => Boolean(fieldError(key) ?? serverErrors[key]));
    if (!first) return;
    document.getElementById(first)?.focus();
  }

  function applyResult(outcome: FormResult, posted: Values): void {
    pending = false;
    submitted = false;
    touched = {};
    if (!outcome) {
      saved = { ...posted };
      values = { ...posted };
      serverErrors = {};
      formError = undefined;
      savedFlash = true;
      return;
    }
    if (outcome.field) serverErrors = { [outcome.field]: outcome.message };
    else formError = outcome.message;
  }

  return {
    get values() {
      return values;
    },
    set values(next: Values) {
      values = next;
    },
    get saved() {
      return saved;
    },
    get dirty() {
      return dirty;
    },
    get pending() {
      return pending;
    },
    set pending(next: boolean) {
      pending = next;
    },
    get savedFlash() {
      return savedFlash;
    },
    get formError() {
      return formError;
    },
    get serverErrors() {
      return serverErrors;
    },
    fieldError,
    blur,
    valid,
    markSubmitted,
    focusFirstInvalid,
    applyResult,
    restore() {
      values = { ...saved };
    },
  };
}
