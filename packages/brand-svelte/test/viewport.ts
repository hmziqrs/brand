import { page } from "vitest/browser";

export const withPhoneViewport = async (run: () => Promise<void>) => {
  const { innerWidth, innerHeight } = window;
  await page.viewport(360, 740);
  try {
    await run();
  } finally {
    await page.viewport(innerWidth, innerHeight);
  }
};
