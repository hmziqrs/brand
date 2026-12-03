import { currentUser, notificationPrefs } from "@hmziq/brand-core/app/demo-data";

export const profile = {
  name: currentUser.name,
  email: currentUser.email,
  timeZone: currentUser.timeZone,
};

export const workspace = { name: "Paperplane", slug: "paperplane" };

export const notifications: Record<string, boolean> = { ...notificationPrefs };

export function oncePerVisit() {
  let fired = false;
  return {
    reset: () => {
      fired = false;
    },
    trip: () => {
      if (fired) return false;
      fired = true;
      return true;
    },
  };
}

export const usageAt80Failure = oncePerVisit();
export const deleteWorkspaceFailure = oncePerVisit();
