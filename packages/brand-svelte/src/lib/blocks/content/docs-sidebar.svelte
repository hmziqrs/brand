<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { DocsMenuLink } from "@hmziqrs/brand-core/docs-reference";
	import type { DocsSidebarProps, RailGroupData, RailItemData } from "@hmziqrs/brand-core/props";
	import { brandkit_kit_docs_menu } from "$paraglide/messages/brandkit_kit_docs_menu.js";
	import Rail from "$brand/components/rail.svelte";

	let {
		menu,
		currentSlug,
		hrefForSlug,
		homeHref: _homeHref,
		versions: _versions,
		persistenceKey,
		labels,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & DocsSidebarProps & { class?: string } = $props();

	const labelText = $derived(labels?.label ?? brandkit_kit_docs_menu());
	const toItem = (link: DocsMenuLink): RailItemData => ({
		id: link.slug ?? link.key ?? link.href ?? link.title,
		label: link.title,
		href: link.slug === undefined ? link.href : hrefForSlug(link.slug),
		external: link.slug === undefined && Boolean(link.href),
		badge: link.badge,
		children: link.children?.map(toItem),
	});
	const groups = $derived<RailGroupData[]>(
		menu.map((group) => ({
			title: group.group ?? undefined,
			badge: group.badge,
			collapsible: true,
			items: group.pages.map(toItem),
		})),
	);
</script>

<Rail
	{groups}
	driver="route"
	marker
	current={currentSlug}
	label={labelText}
	data-slot="docs-sidebar"
	data-pagefind-ignore
	persistKey={persistenceKey ? `docs-sidebar-${persistenceKey}` : "docs-sidebar"}
	class={className}
	{...rest}
	{labels}
/>
