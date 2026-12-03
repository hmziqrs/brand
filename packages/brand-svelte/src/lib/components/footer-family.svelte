<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import Mark from "./mark.svelte";
	import { footerLabel, footerLinkBox, footerLinkText } from "./footer-ui.js";

	let {
		/** This site's family id or name, left out of the row. Default: the site config's id. */
		site,
		/** The row's name. Default: the site config's family title. */
		title,
		class: className,
	}: { site?: string; title?: string; class?: string } = $props();

	const config = brandSite();
	const leaveOut = $derived(site ?? config.id);
	const others = $derived(config.family.sites.filter((f) => f.id !== leaveOut && f.name !== leaveOut));
</script>

{#if others.length}
	<div data-slot="footer-family" class={cn("flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-10", className)}>
		<h2 class={cn(footerLabel, "shrink-0")}>{title ?? config.family.title}</h2>
		<ul class="flex flex-wrap gap-x-6 gap-y-3">
			{#each others as f (f.id)}
				<li><a href={f.href} class={cn(footerLinkBox, "inline-flex items-center gap-2 text-[15px]")}><Mark symbol={f.symbol} material={f.material} size={20} /><span class={footerLinkText}>{f.name}</span></a></li>
			{/each}
		</ul>
	</div>
{/if}
