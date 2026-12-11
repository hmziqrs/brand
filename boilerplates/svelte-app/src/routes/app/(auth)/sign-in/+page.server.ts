import type { Actions } from "./$types";
import { fail, redirect } from "@sveltejs/kit";
import { fakeRequest } from "@hmziqrs/brand-core/app/demo-data";
import { signInSchema } from "#lib/auth-schemas.js";
import { invalid } from "#lib/auth-form.svelte.js";

export const actions = {
  signIn: async ({ request }) => {
    const posted = Object.fromEntries(await request.formData()) as Record<string, string>;
    const parsed = signInSchema.safeParse(posted);
    if (!parsed.success) {
      return fail(400, { values: { email: posted.email }, form: invalid(parsed.error) });
    }
    const { email, password } = parsed.data;
    if (password === "wrong") {
      return fail(400, {
        values: { email },
        form: { message: "That email and password don't match. Try again or reset your password." },
      });
    }
    if (password === "slow") await fakeRequest(undefined, { ms: 3000 });
    return redirect(303, "/app/overview");
  },
} satisfies Actions;
