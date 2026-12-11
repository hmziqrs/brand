import type { Actions } from "./$types";
import { fail } from "@sveltejs/kit";
import { resetPasswordSchema } from "#lib/auth-schemas.js";
import { invalid } from "#lib/auth-form.svelte.js";

export const actions = {
  reset: async ({ request }) => {
    const posted = Object.fromEntries(await request.formData()) as Record<string, string>;
    const parsed = resetPasswordSchema.safeParse(posted);
    if (!parsed.success) {
      return fail(400, { form: invalid(parsed.error) });
    }
    return { form: { ok: true } };
  },
} satisfies Actions;
