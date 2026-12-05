<script lang="ts">
	import { cn, styleText } from "$brand/utils.js";
	import { logoDefaults, logoMotion, paint, surfaceStyle, wearsMaterial } from "@hmziq/brand-core/logo";
	import { shaderPosters } from "@hmziq/brand-core/shaders/posters";
	import { letterStyle } from "./logo-style.js";
	import LogoLetters from "./logo-letters.svelte";
	import LogoSquare from "./logo-square.svelte";
	import "@hmziq/brand-core/logo.css";
	import type { WordmarkProps } from "@hmziq/brand-core/props";

	let {
		name,
		/** Look from the logo tweaker; omit for the brand's logo. */
		look,
		paused = false,
		class: className,
		style,
		...rest
	}: WordmarkProps & { style?: Record<string, string>; class?: string } & Record<string, unknown> = $props();

	const l = $derived(look ? { ...logoDefaults, ...look } : undefined);
	const motion = $derived(l ? logoMotion(l, [...name].length) : undefined);
	const plate = $derived(l ? l.plate !== "none" || wearsMaterial(l, "plate") : false);
	const plateStyle = $derived(plate ? { ...surfaceStyle(l!, l!.plate, "plate", shaderPosters[l!.material]?.src), padding: `${l!.platePad * 0.6}em ${l!.platePad}em`, borderRadius: `${l!.plateCorner}em` } : undefined);
	const styles = $derived(
		l && motion
			? { ...letterStyle(l), ...plateStyle, "--logo-color": paint(l.color), ...motion.vars, ...style }
			: style,
	);
</script>

{#if !l}
	<!-- brand-check-ignore-next-line scale -->
	<span data-slot="wordmark" class={cn("font-semibold leading-none tracking-[-0.02em] whitespace-nowrap", className)} style={styleText(style)} {...rest}>{name}<i aria-hidden="true" class="ml-[0.07em] inline-block size-[0.36em] bg-primary" ></i></span>
{:else}
	<span
		data-slot="wordmark"
		data-look=""
		data-paused={paused || undefined}
		data-surface-move={plate && (l.surfaceMove === "breathe" || l.surfaceMove === "drift") ? l.surfaceMove : undefined}
		class={cn("relative leading-none whitespace-nowrap", className)}
		style={styleText(styles)}
		{...rest}
	>
		{#if motion?.css}{@html `<style>${motion.css}</style>`}{/if}{#if plate && l.surfaceMove === "shimmer"}<span data-part="sheen" aria-hidden="true" ></span>{/if}<LogoLetters text={name} look={l} perLetter={motion?.perLetter} /><LogoSquare look={l} size={l.size} color={l.square} />
	</span>
{/if}
