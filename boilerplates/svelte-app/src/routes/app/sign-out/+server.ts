import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = () => {
  redirect(303, "/app/sign-in");
};
