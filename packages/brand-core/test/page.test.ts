import { afterEach, describe, expect, it, vi } from "bun:test";
import { mountEach, onPage } from "../src/page";

const disposers: (() => void)[] = [];
const track = (dispose: () => void) => {
  disposers.push(dispose);
  return dispose;
};

afterEach(() => {
  while (disposers.length) disposers.pop()?.();
  document.body.innerHTML = "";
});

function navigate(html: string) {
  const next = new DOMParser().parseFromString(
    `<!doctype html><html><head></head><body>${html}</body></html>`,
    "text/html",
  );
  const before = new Event("astro:before-swap") as Event & { newDocument: Document };
  before.newDocument = next;
  document.dispatchEvent(before);
  for (const holder of Array.from(document.querySelectorAll("[data-astro-transition-persist]"))) {
    const id = holder.getAttribute("data-astro-transition-persist");
    const target = [...next.querySelectorAll("[data-astro-transition-persist]")].find(
      (el) => el.getAttribute("data-astro-transition-persist") === id,
    );
    if (target) target.replaceWith(holder);
  }
  const incoming = [...next.body.childNodes];
  document.body.innerHTML = "";
  for (const child of incoming) document.body.appendChild(document.adoptNode(child));
  document.dispatchEvent(new Event("astro:after-swap"));
  document.dispatchEvent(new Event("astro:page-load"));
}

describe("onPage", () => {
  it("runs once now and once per navigation, cleaning up before each swap", () => {
    const log: string[] = [];
    let page = 0;
    track(
      onPage(() => {
        const n = ++page;
        log.push(`setup ${n}`);
        return (next) => log.push(`cleanup ${n} ${next ? "with next" : "without next"}`);
      }),
    );
    document.dispatchEvent(new Event("astro:page-load"));
    expect(log).toEqual(["setup 1"]);
    navigate("<p>two</p>");
    navigate("<p>three</p>");
    expect(log).toEqual(["setup 1", "cleanup 1 with next", "setup 2", "cleanup 2 with next", "setup 3"]);
  });

  it("runs on page-load alone when after-swap is missed", () => {
    const setup = vi.fn();
    track(onPage(setup));
    document.dispatchEvent(Object.assign(new Event("astro:before-swap"), { newDocument: document }));
    document.dispatchEvent(new Event("astro:page-load"));
    expect(setup).toHaveBeenCalledTimes(2);
  });

  it("waits for DOMContentLoaded while the page is parsing", () => {
    const previous = Object.getOwnPropertyDescriptor(document, "readyState");
    Object.defineProperty(document, "readyState", { value: "loading", configurable: true });
    const setup = vi.fn();
    track(onPage(setup));
    expect(setup).not.toHaveBeenCalled();
    if (previous) Object.defineProperty(document, "readyState", previous);
    else Reflect.deleteProperty(document, "readyState");
    document.dispatchEvent(new Event("DOMContentLoaded"));
    document.dispatchEvent(new Event("astro:page-load"));
    expect(setup).toHaveBeenCalledTimes(1);
  });

  it("disposer removes listeners and runs the pending cleanup", () => {
    const cleanup = vi.fn();
    const setup = vi.fn(() => cleanup);
    const dispose = onPage(setup);
    dispose();
    expect(cleanup).toHaveBeenCalledTimes(1);
    navigate("<p>after</p>");
    expect(setup).toHaveBeenCalledTimes(1);
  });
});

describe("mountEach", () => {
  it("keeps going when one mount or cleanup throws", () => {
    document.body.innerHTML = '<i class="m" id="a"></i><i class="m" id="b"></i>';
    const unmounted: string[] = [];
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => {
      errors.push(event.error);
      event.preventDefault();
    };
    window.addEventListener("error", onError);
    const queue = vi.spyOn(globalThis, "queueMicrotask").mockImplementation((task) => {
      try {
        task();
      } catch (error) {
        errors.push(error);
      }
    });
    track(
      mountEach("i.m", (el) => {
        if (el.id === "a") throw new Error("mount a");
        return () => {
          unmounted.push(el.id);
          if (el.id === "b") throw new Error("cleanup b");
        };
      }),
    );
    navigate('<i class="m" id="c"></i>');
    queue.mockRestore();
    window.removeEventListener("error", onError);
    expect(unmounted).toEqual(["b"]);
    expect(errors.map((e) => (e as Error).message)).toEqual(["mount a", "cleanup b"]);
  });

  it("mounts each element once and unmounts it on swap", () => {
    document.body.innerHTML = '<div class="w" id="a"></div><div class="w" id="b"></div>';
    const log: string[] = [];
    track(
      mountEach(".w", (el) => {
        log.push(`mount ${el.id}`);
        return () => log.push(`unmount ${el.id}`);
      }),
    );
    document.dispatchEvent(new Event("astro:page-load"));
    expect(log).toEqual(["mount a", "mount b"]);
    navigate('<div class="w" id="c"></div>');
    expect(log).toEqual(["mount a", "mount b", "unmount a", "unmount b", "mount c"]);
  });

  it("keeps transition:persist elements the next page keeps", () => {
    document.body.innerHTML = `
      <div data-astro-transition-persist="player"><div class="w" id="kept"></div></div>
      <div data-astro-transition-persist="gone"><div class="w" id="dropped"></div></div>`;
    const mount = vi.fn();
    const unmounted: string[] = [];
    track(
      mountEach(".w", (el) => {
        mount(el.id);
        return () => unmounted.push(el.id);
      }),
    );
    navigate('<div data-astro-transition-persist="player"><div class="w" id="kept"></div></div>');
    expect(unmounted).toEqual(["dropped"]);
    expect(mount.mock.calls.map((c) => String(c[0]))).toEqual(["kept", "dropped"]);
    expect(document.getElementById("kept")).not.toBeNull();
  });

  it("skips roots that an astro-island owns when skipIslands is set", () => {
    document.body.innerHTML =
      '<div class="w" id="page"></div><astro-island><div class="w" id="island"></div></astro-island>';
    const seen: string[] = [];
    track(mountEach(".w", (el) => void seen.push(el.id), { skipIslands: true }));
    expect(seen).toEqual(["page"]);
  });

  it("mounts island roots when skipIslands is not set", () => {
    document.body.innerHTML = '<astro-island><div class="w" id="island"></div></astro-island>';
    const seen: string[] = [];
    track(mountEach(".w", (el) => void seen.push(el.id)));
    expect(seen).toEqual(["island"]);
  });

  it("disposer unmounts everything", () => {
    document.body.innerHTML = '<div class="w" id="a"></div>';
    const unmount = vi.fn();
    const dispose = mountEach(".w", () => unmount);
    dispose();
    expect(unmount).toHaveBeenCalledTimes(1);
  });
});
