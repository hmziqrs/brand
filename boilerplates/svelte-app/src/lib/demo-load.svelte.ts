import { page } from "$app/state";
import { fakeRequest } from "@hmziqrs/brand-core/app/demo-data";
import { readDemoState, type DemoState } from "./demo-state.svelte.js";

export type PageStatus = "pending" | "error" | "success";
export type PageErrorKind = "failed" | "offline" | "denied";

let hydrated = false;

const errorKindOf = (state: DemoState): PageErrorKind =>
  state === "offline" ? "offline" : state === "denied" ? "denied" : "failed";

export class DemoLoad {
  status = $state<PageStatus>("success");
  kind = $state<PageErrorKind>("failed");
  state = $state<DemoState>("normal");
  private run = 0;

  constructor(stateParam: string | null | undefined, { denied = false }: { denied?: boolean } = {}) {
    this.state = readDemoState(stateParam);
    if (this.state === "error" || this.state === "offline" || (this.state === "denied" && denied)) {
      this.kind = errorKindOf(this.state);
      this.status = "error";
    } else if (this.state === "pending") {
      this.status = "pending";
      $effect(() => {
        void this.load();
        return () => {
          this.run++;
        };
      });
    } else {
      $effect(() => {
        if (hydrated) void this.load();
        hydrated = true;
        return () => {
          this.run++;
        };
      });
    }
    $effect(() => {
      const next = readDemoState(page.url.searchParams.get("state"));
      if (next === this.state) return;
      this.apply(next, denied);
    });
  }

  private apply(next: DemoState, denied: boolean) {
    this.run++;
    this.state = next;
    if (next === "error" || next === "offline" || (next === "denied" && denied)) {
      this.kind = errorKindOf(next);
      this.status = "error";
      return;
    }
    if (next === "pending") {
      void this.load();
      return;
    }
    this.status = "success";
  }

  load = async () => {
    const run = ++this.run;
    this.status = "pending";
    await fakeRequest(undefined, { ms: 600 });
    if (run === this.run) this.status = "success";
  };
}
