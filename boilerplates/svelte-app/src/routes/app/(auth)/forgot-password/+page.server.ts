import type { Actions } from "./$types";
import { fail } from "@sveltejs/kit";
import { forgotPasswordSchema } from "#lib/auth-schemas.js";
import { invalid } from "#lib/auth-form.svelte.js";

export const actions = {
  send: async ({ request }) => {
    const posted = Object.fromEntries(await request.formData()) as Record<string, string>;
    const parsed = forgotPasswordSchema.safeParse(posted);
    if (!parsed.success) {
      return fail(400, { values: posted, form: invalid(parsed.error) });
    }
    return { form: { ok: true }, values: { email: parsed.data.email } };
  },
} satisfies Actions;
