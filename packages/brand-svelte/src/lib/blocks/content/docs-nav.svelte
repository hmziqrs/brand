<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import { brandkit_kit_docs_nav } from "$paraglide/messages/brandkit_kit_docs_nav.js";
	import { brandkit_kit_docs_no_match } from "$paraglide/messages/brandkit_kit_docs_no_match.js";
	import Rail from "$brand/components/rail.svelte";
	import type { DocsNavProps } from "@hmziqrs/brand-core/props";

	let {
		menu,
		current,
		go,
		query = "",
		labels,
		inside,
		class: className,
		...rest
	}: DocsNavProps & Omit<HTMLAttributes<HTMLElement>, keyof DocsNavProps | "class"> & { inside?: Snippet; class?: string } = $props();

	const label = $derived(labels?.label ?? brandkit_kit_docs_nav());
	const noMatch = (value: string) => (labels?.noMatch ? labels.noMatch(value) : brandkit_kit_docs_no_match({ query: value }));
	const groups = $derived(
		menu.map((group) => ({
			title: group.group ?? undefined,
			items: group.pages.map((p) => ({
				id: p.key ?? p.href ?? "",
				label: p.title,
				href: p.key ? go(p.key) : p.href,
				external: !p.key,
				itemAttrs: { "data-docs-page": "" },
				linkAttrs: p.key ? { "data-docs-key": p.key } : undefined,
			})),
		})),
	);
</script>

<Rail {...rest} {groups} driver="route" filter={query} {current} {label} data-slot="docs-menu" labels={{ noMatch }} class={className}>
	{#snippet after()}{#if inside}{@render inside()}{/if}{/snippet}
</Rail>
