<script lang="ts" module>
	export type FooterLink = { label: string; href: string; tag?: string };
	export type FooterColumn = { title: string; links: FooterLink[] };
</script>

<script lang="ts">
	import { brandStrings } from "$brand/site.js";
	import { cn } from "$brand/utils.js";
	import Tag from "./tag.svelte";
	import { footerLabel, footerLinkBox, footerLinkText } from "./footer-ui.js";

	const t = brandStrings();

	let {
		columns,
		/** Classes for every link, after the defaults: a text shadow over a busy stage. */
		linkClass,
		class: className,
	}: { columns: FooterColumn[]; linkClass?: string; class?: string } = $props();
</script>

<nav data-slot="footer-columns" aria-label={t.footer.columns} class={cn("grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3", className)}>
	{#each columns as col (col.title)}
		<div class="min-w-0">
			<h2 class={footerLabel}>{col.title}</h2>
			<ul class="mt-4 flex flex-col gap-2.5">
				{#each col.links as l (l.label)}
					<li>
						<a href={l.href} class={cn(footerLinkBox, "inline-flex max-w-full items-center gap-2 text-[15px] break-words", linkClass)}>
							<span class={cn(footerLinkText, "min-w-0")}>{l.label}</span>
							{#if l.tag}<Tag tone="orange">{l.tag}</Tag>{/if}
						</a>
					</li>
				{/each}
			</ul>
		</div>
	{/each}
</nav>
