import type { z } from "zod";

export type FormResult = { message: string; field?: string } | undefined;

export function seededAction<Action>(action: Action | null | undefined) {
  if (!action) return { result: undefined as FormResult, values: {} as Record<string, string>, ok: false };
  const form = (action as { form?: { message?: string; field?: string; ok?: boolean } }).form;
  const values = (action as { values?: Record<string, string> }).values ?? {};
  const result: FormResult = form?.message ? { message: form.message, field: form.field } : undefined;
  return { result, values, ok: Boolean(form?.ok) };
}

export function invalid(parsed: z.ZodError): { message: string; field?: string } {
  const issue = parsed.issues[0];
  const field = issue?.path[0];
  return { message: issue?.message ?? "Check the form fields.", field: field != null ? String(field) : undefined };
}
