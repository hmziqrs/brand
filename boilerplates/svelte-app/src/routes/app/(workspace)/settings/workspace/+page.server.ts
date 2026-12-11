import type { Actions } from "./$types";
import { fail } from "@sveltejs/kit";
import { workspaceSchema } from "#lib/settings-schemas.js";

export const actions = {
  save: async ({ request }) => {
    const posted = Object.fromEntries(await request.formData()) as Record<string, string>;
    const parsed = workspaceSchema.safeParse(posted);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return fail(400, {
        values: posted,
        form: { message: issue.message, field: String(issue.path[0]) },
      });
    }
    if (parsed.data.slug === "taken") {
      return fail(400, {
        values: posted,
        form: { field: "slug", message: "That address is taken. Try another." },
      });
    }
    return { form: { ok: true }, values: parsed.data };
  },
} satisfies Actions;
