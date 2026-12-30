<script lang="ts">
	import "@hmziqrs/brand-core/prose.css";
	import { mount, unmount, type Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { ProseProps } from "@hmziqrs/brand-core/props";
	import { bindCopyButtons } from "@hmziqrs/brand-core/content";
	import { BRAND_EVENTS } from "@hmziqrs/brand-core/events";
	import { cn } from "$brand/brand-utils.js";
	import CopyButton from "$brand/components/copy-button.svelte";

	let {
		size = "compact",
		copy = false,
		class: className,
		children,
		...rest
	}: ProseProps & { class?: string; children?: Snippet } & Omit<HTMLAttributes<HTMLDivElement>, keyof ProseProps | "class" | "children"> = $props();

	let root = $state<HTMLElement>();

	$effect(() => {
		const host = root;
		if (!host) return;
		return bindCopyButtons(host, {
			event: BRAND_EVENTS.CopyButton.event,
			selector: "[data-slot='copy-button'][data-code-copy]",
			skip: (target) => target.closest("[data-slot='prose']") !== host,
		});
	});

	$effect(() => {
		const host = root;
		if (!copy || !host) return;
		const added: Element[] = [];
		const padded: HTMLElement[] = [];
		const hosts: HTMLElement[] = [];
		const copies: ReturnType<typeof mount>[] = [];
		for (const block of host.querySelectorAll<HTMLElement>("[data-slot='code-block']")) {
			if (block.querySelector("[data-slot='copy-button']")) continue;
			const pre = block.querySelector("pre");
			if (!pre) continue;
			const text = (pre.textContent ?? "").replace(/\n$/, "");
			const bar = block.querySelector(":scope > [data-code-bar]");
			let target: HTMLElement;
			if (bar instanceof HTMLElement) {
				target = bar;
			} else {
				const frame = pre.parentElement ?? block;
				if (!frame.hasAttribute("dir")) {
					frame.setAttribute("dir", "ltr");
					hosts.push(frame);
				}
				frame.classList.add("relative");
				target = document.createElement("div");
				target.className = "absolute top-1.5 end-1.5 rounded-control bg-background";
				frame.append(target);
				added.push(target);
				if (!pre.classList.contains("pe-12")) {
					pre.classList.add("pe-12");
					padded.push(pre);
				}
			}
			copies.push(mount(CopyButton, { target, props: { text } }));
		}
		return () => {
			for (const copied of copies) void unmount(copied);
			for (const el of added) el.remove();
			for (const el of padded) el.classList.remove("pe-12");
			for (const el of hosts) el.removeAttribute("dir");
		};
	});
</script>

<div bind:this={root} data-slot="prose" data-size={size} data-copy={copy ? "" : undefined} class={cn("min-w-0", className)} {...rest}>
	{@render children?.()}
</div>
