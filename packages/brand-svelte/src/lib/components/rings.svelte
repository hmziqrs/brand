<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, styleText } from "$brand/brand-utils.js";
	import { ringSpec, type RingPlacement } from "@hmziqrs/brand-core/motion/rings";
	import type { RingsProps } from "@hmziqrs/brand-core/props";
	import { brandkit_kit_rings_label } from "$paraglide/messages/brandkit_kit_rings_label.js";
	import RingCircles from "./ring-circles.svelte";
	import "@hmziqrs/brand-core/rings.css";

	const PLACEMENT_CLASS: Record<RingPlacement, string> = {
		hero: "h-auto w-full",
		corner: "pointer-events-none absolute top-0 end-0 h-auto w-[70%]",
		band: "pointer-events-none absolute top-1/2 -end-[10%] hidden h-[170%] w-auto -translate-y-1/2 md:block",
	};

	let {
		seed = "brand",
		placement = "hero",
		color = "var(--primary)",
		quiet = false,
		label,
		labels,
		motion = "still",
		paused,
		thin = false,
		tall = false,
		speed = 1,
		class: className,
		style,
		...rest
	}: RingsProps & Omit<HTMLAttributes<SVGSVGElement>, keyof RingsProps | "style"> & {
		style?: Record<string, string>;
		class?: string;
	} = $props();

	const spec = $derived(ringSpec({ placement, seed, quiet, motion, thin, tall, speed }));
	const ariaLabel = $derived(spec.decorative ? undefined : (label ?? labels?.label ?? brandkit_kit_rings_label()));
</script>

<svg
	data-slot="rings"
	data-placement={placement === "hero" ? undefined : placement}
	data-paused={paused || undefined}
	viewBox={spec.viewBox}
	role={spec.decorative ? undefined : "img"}
	aria-label={ariaLabel}
	aria-hidden={spec.decorative ? "true" : undefined}
	class={cn("rtl:-scale-x-100", PLACEMENT_CLASS[placement], className)}
	style={styleText(spec.center ? { ...spec.center, ...style } : style)}
	{...rest}
>
	{#if spec.css}{@html `<style>${spec.css}</style>`}{/if}
	<RingCircles list={spec.list} cx={spec.cx} cy={spec.cy} {color} width={spec.width} dot={spec.dot} moves={spec.moves} />
</svg>
