import { createSubscriber } from "svelte/reactivity";

const subscribe = createSubscriber((update) => {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
});

export function pageMode(): "dark" | "light" {
  subscribe();
  return typeof document === "undefined" || document.documentElement.classList.contains("dark") ? "dark" : "light";
}
