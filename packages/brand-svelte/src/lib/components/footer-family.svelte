<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { brandkit_kit_footer_family } from "$paraglide/messages/brandkit_kit_footer_family.js";
	import { cn } from "$brand/brand-utils.js";
	import { brandSite } from "$brand/site.js";
	import Mark from "./mark.svelte";
	import { footerLabel, footerLinkBox, footerLinkText } from "./footer-ui.js";
	import { FAMILY_MARK_SQUARE } from "@hmziqrs/brand-core/logo";
	import type { FooterFamilyProps } from "@hmziqrs/brand-core/props";

	let {
		site,
		title,
		sites,
		labels,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & FooterFamilyProps & { class?: string } = $props();

	const config = brandSite();
	const leaveOut = $derived(site ?? config.id);
	const others = $derived(sites ?? config.family.sites.filter((f) => f.id !== leaveOut && f.name !== leaveOut));
	const hasLetterMark = $derived(others.some((f) => !f.logo));
	const heading = $derived(
		title ??
			labels?.title ??
			(config.family.title && config.family.title !== "More sites"
				? config.family.title
				: brandkit_kit_footer_family()),
	);
</script>

{#if others.length}
	<div {...rest} data-slot="footer-family" class={cn("flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-12", className)}>
		<h2 class={cn(footerLabel, "shrink-0")}>{heading}</h2>
		<ul class="flex flex-wrap gap-x-6 gap-y-3">
			{#each others as f (f.id)}
				<li><a href={f.href} target="_blank" rel="noopener noreferrer" dir="ltr" class={cn(footerLinkBox, "inline-flex items-center gap-2 text-sm", f.logo && hasLetterMark && "relative top-0.5")}>{#if f.logo}{#if f.logo.trimStart().startsWith("<")}<span data-slot="mark" dir="ltr" aria-hidden="true" class="inline-grid size-6 shrink-0 place-items-center overflow-hidden rounded-[22%] [&>svg]:size-full">{@html f.logo}</span>{:else}<span data-slot="mark" dir="ltr" aria-hidden="true" class="inline-grid size-6 shrink-0 place-items-center overflow-hidden rounded-[22%]"><img src={f.logo} alt="" width="24" height="24" decoding="async" class="size-full object-cover" /></span>{/if}{:else}<Mark symbol={f.symbol} material={f.material} square={f.square ?? FAMILY_MARK_SQUARE} size={24} />{/if}<span class={footerLinkText}>{f.name}</span></a></li>
			{/each}
		</ul>
	</div>
{/if}
