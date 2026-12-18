<script lang="ts">
	import type { Snippet } from "svelte";
	import type { DragWindowProps } from "@hmziqrs/brand-core/props";
	import Move from "@lucide/svelte/icons/move";
	import { dragClamp, dragRoom } from "@hmziqrs/brand-core/changelog";
	import { cn } from "$brand/brand-utils.js";
	import Glass from "./glass.svelte";
	import WindowChrome from "./window-chrome.svelte";
	import { brandkit_kit_drag_window_drag } from "$paraglide/messages/brandkit_kit_drag_window_drag.js";
	import { brandkit_kit_drag_window_handle } from "$paraglide/messages/brandkit_kit_drag_window_handle.js";
	import { brandkit_kit_drag_window_help } from "$paraglide/messages/brandkit_kit_drag_window_help.js";
	import { brandkit_kit_drag_window_role } from "$paraglide/messages/brandkit_kit_drag_window_role.js";

	let {
		title,
		drag = true,
		bounds = "[data-window-bounds]",
		labels,
		class: className,
		children,
		...rest
	}: DragWindowProps & { class?: string; children: Snippet } = $props();

	const uid = $props.id();
	const t = $derived({
		drag: labels?.drag ?? brandkit_kit_drag_window_drag(),
		handle: labels?.handle ?? ((name: string) => brandkit_kit_drag_window_handle({ title: name })),
		role: labels?.role ?? brandkit_kit_drag_window_role(),
		help: labels?.help ?? brandkit_kit_drag_window_help(),
	});

	const STEP = 8;
	const LARGE_STEP = 40;
	const KEY_MOVES: Record<string, [number, number]> = {
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, -1],
		ArrowDown: [0, 1],
	};

	let box: HTMLElement | undefined = $state();
	let x = $state(0);
	let y = $state(0);
	let held = $state(false);
	let start = { px: 0, py: 0, x: 0, y: 0 };
	let room = { left: 0, right: 0, top: 0, bottom: 0 };

	function roomAt(at: { x: number; y: number }) {
		if (!box) return null;
		const host = (box.closest(bounds) as HTMLElement | null) ?? box.parentElement;
		return host ? dragRoom(host.getBoundingClientRect(), box.getBoundingClientRect(), at) : null;
	}

	function down(e: PointerEvent) {
		if (!drag || e.button !== 0) return;
		const next = roomAt({ x, y });
		if (!next) return;
		room = next;
		start = { px: e.clientX, py: e.clientY, x, y };
		held = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function move(e: PointerEvent) {
		if (!held) return;
		x = dragClamp(start.x + e.clientX - start.px, room.left, room.right);
		y = dragClamp(start.y + e.clientY - start.py, room.top, room.bottom);
	}

	function key(e: KeyboardEvent) {
		if (!drag) return;
		if (e.key === "Home") {
			e.preventDefault();
			x = 0;
			y = 0;
			return;
		}
		const dir = KEY_MOVES[e.key];
		const next = dir ? roomAt({ x, y }) : null;
		if (!dir || !next) return;
		e.preventDefault();
		const step = e.shiftKey ? LARGE_STEP : STEP;
		x = dragClamp(x + dir[0] * step, next.left, next.right);
		y = dragClamp(y + dir[1] * step, next.top, next.bottom);
	}
</script>

{#snippet dragHint()}
	<span class="inline-flex items-center gap-2 text-xs"><Move class="lucide size-4" /><span class="hidden sm:inline">{t.drag}</span></span>
{/snippet}

<figure bind:this={box} data-slot="drag-window" class={cn("relative m-0", held && "z-30", className)} style:translate={x || y ? `${x}px ${y}px` : undefined} {...rest}>
	{#if drag}<span id={`${uid}-help`} class="sr-only">{t.help}</span>{/if}
	<Glass
		variant="frost"
		class="overflow-hidden rounded-overlay border border-background/25 shadow-overlay transition-shadow duration-200 motion-reduce:transition-none dark:border-foreground/25"
	>
		<WindowChrome
			{title}
			role={drag ? "button" : "presentation"}
			tabindex={drag ? 0 : undefined}
			aria-roledescription={drag ? t.role : undefined}
			aria-label={drag ? `${t.handle(title)} ${t.drag}` : undefined}
			aria-describedby={drag ? `${uid}-help` : undefined}
			onpointerdown={down}
			onpointermove={move}
			onpointerup={() => (held = false)}
			onpointercancel={() => (held = false)}
			onkeydown={key}
			ondblclick={() => ((x = 0), (y = 0))}
			class={cn("font-mono", drag && "cursor-grab touch-none outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:cursor-grabbing")}
			actions={drag ? dragHint : undefined}
		/>
		{@render children()}
	</Glass>
</figure>
