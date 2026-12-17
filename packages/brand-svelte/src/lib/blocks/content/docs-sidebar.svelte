<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
	import ChevronDown from "@lucide/svelte/icons/chevron-down";
	import type { DocsMenuLink } from "@hmziqrs/brand-core/docs-reference";
	import type { DocsSidebarProps } from "@hmziqrs/brand-core/props";
	import { brandkit_kit_contact_opens_new_tab } from "$paraglide/messages/brandkit_kit_contact_opens_new_tab.js";
	import { brandkit_kit_docs_collapse_group } from "$paraglide/messages/brandkit_kit_docs_collapse_group.js";
	import { brandkit_kit_docs_expand_group } from "$paraglide/messages/brandkit_kit_docs_expand_group.js";
	import { brandkit_kit_docs_menu } from "$paraglide/messages/brandkit_kit_docs_menu.js";
	import { cn } from "$brand/brand-utils.js";
	import Tag from "$brand/components/tag.svelte";

	let {
		menu,
		currentSlug,
		hrefForSlug,
		homeHref: _homeHref,
		versions: _versions,
		persistenceKey: _persistenceKey,
		labels,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & DocsSidebarProps & { class?: string } = $props();

	const labelText = $derived(labels?.label ?? brandkit_kit_docs_menu());
	const externalText = $derived(labels?.external ?? brandkit_kit_contact_opens_new_tab());
	const expandText = (name: string) => labels?.expandGroup?.(name) ?? brandkit_kit_docs_expand_group({ name });
	const collapseText = (name: string) => labels?.collapseGroup?.(name) ?? brandkit_kit_docs_collapse_group({ name });
	let root = $state<HTMLElement>();
	let toggled = $state<Record<string, boolean>>({});
	let marker = $state<{ x: number; y: number; height: number }>();
	let glide = $state(false);

	const linkKey = (link: DocsMenuLink) => link.key ?? link.slug ?? link.href ?? link.title;
	const containsCurrent = (link: DocsMenuLink): boolean =>
		link.slug === currentSlug || (link.children?.some(containsCurrent) ?? false);
	const isOpen = (id: string, link: DocsMenuLink) => toggled[id] ?? containsCurrent(link);
	const linkHref = (link: DocsMenuLink) => (link.slug ? hrefForSlug(link.slug) : link.href);
	const itemClass = (link: DocsMenuLink) =>
		cn(
			"-ms-px flex items-center gap-3 border-s border-transparent py-2 ps-4 text-muted-foreground no-underline transition-colors outline-none hover:text-foreground focus-visible:text-foreground aria-[current]:border-primary aria-[current]:text-foreground motion-reduce:transition-none min-w-0 flex-1 text-start",
			containsCurrent(link) && "text-foreground",
		);
	const toggleClass =
		"group/toggle inline-flex size-6 shrink-0 items-center justify-center rounded-control text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";
	const chevronClass = "lucide size-4 shrink-0 group-aria-expanded/toggle:rotate-180";

	function place() {
		const nav = root;
		const link = nav?.querySelector<HTMLElement>('a[aria-current="page"]');
		if (!nav || !link?.offsetParent) {
			marker = undefined;
			return;
		}
		const box = nav.getBoundingClientRect();
		const at = link.getBoundingClientRect();
		const rtl = getComputedStyle(nav).direction === "rtl";
		marker = { x: rtl ? at.right - box.right : at.left - box.left, y: at.top - box.top, height: at.height };
	}

	$effect(() => {
		const nav = root;
		if (!nav) return;
		const watch = new ResizeObserver(place);
		watch.observe(nav);
		const frame = requestAnimationFrame(() => (glide = true));
		nav.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
		return () => {
			watch.disconnect();
			cancelAnimationFrame(frame);
		};
	});

	$effect(() => {
		void currentSlug;
		place();
	});
</script>

{#snippet label(link: DocsMenuLink, external: boolean)}
	<span class="truncate">{link.title}</span>
	{#if link.badge}<Tag>{link.badge}</Tag>{/if}
	{#if external}
		<ArrowUpRight class="lucide size-4 shrink-0 opacity-70" aria-hidden="true" />
		<span class="sr-only">{externalText}</span>
	{/if}
{/snippet}

{#snippet row(link: DocsMenuLink, id: string, nestable: boolean)}
	{@const active = link.slug === currentSlug}
	{@const external = !link.slug && Boolean(link.href)}
	{@const href = linkHref(link)}
	{@const nested = nestable && Boolean(link.children?.length)}
	{@const open = isOpen(id, link)}
	<div class="flex items-center gap-2">
		{#if href}
			<a
				{href}
				aria-current={active ? "page" : undefined}
				target={external ? "_blank" : undefined}
				rel={external ? "noopener noreferrer" : undefined}
				class={itemClass(link)}
			>
				{@render label(link, external)}
			</a>
			{#if nested}
				<button
					type="button"
					data-docs-toggle
					aria-expanded={open}
					aria-controls={id}
					aria-label={(open ? collapseText : expandText)(link.title)}
					data-expand-label={expandText(link.title)}
					data-collapse-label={collapseText(link.title)}
					onclick={() => (toggled[id] = !open)}
					class={toggleClass}
				>
					<ChevronDown class={chevronClass} aria-hidden="true" />
				</button>
			{/if}
		{:else if nested}
			<button
				type="button"
				data-docs-toggle
				aria-expanded={open}
				aria-controls={id}
				onclick={() => (toggled[id] = !open)}
				class={cn("group/toggle", itemClass(link))}
			>
				{@render label(link, false)}
				<ChevronDown class={cn(chevronClass, "ms-auto")} aria-hidden="true" />
			</button>
		{:else}
			<span class={itemClass(link)}>{@render label(link, false)}</span>
		{/if}
	</div>
	{#if nested}
		<ul {id} hidden={!open} class="ms-4 flex flex-col border-s">
			{#each link.children ?? [] as child, ci (linkKey(child))}
				<li>{@render row(child, id + "-" + ci, false)}</li>
			{/each}
		</ul>
	{/if}
{/snippet}

<nav
	bind:this={root}
	{...rest}
	aria-label={labelText}
	data-slot="docs-sidebar"
	data-pagefind-ignore
	class={cn("relative flex flex-col gap-6 text-sm", className)}
>
	{#each menu as group, gi (gi)}
		<div data-docs-group class="flex flex-col gap-2">
			{#if group.group}
				<h2 class="flex items-center gap-2 text-xs font-medium text-muted-foreground">
					<span class="truncate">{group.group}</span>
					{#if group.badge}<Tag>{group.badge}</Tag>{/if}
				</h2>
			{/if}
			<ul class="flex flex-col border-s">
				{#each group.pages as link, pi (linkKey(link))}
					<li>{@render row(link, "docs-nav-" + gi + "-" + pi, true)}</li>
				{/each}
			</ul>
		</div>
	{/each}
	<span
		aria-hidden="true"
		data-docs-marker
		data-placed={marker ? "" : undefined}
		data-glide={glide ? "" : undefined}
		class="pointer-events-none absolute top-0 start-0 w-px bg-primary opacity-0 data-placed:opacity-100 data-glide:transition-[transform,height,opacity] data-glide:duration-300 data-glide:ease-out motion-reduce:transition-none"
		style:transform={marker ? `translate(${marker.x}px, ${marker.y}px)` : undefined}
		style:height={marker ? `${marker.height}px` : undefined}
	></span>
</nav>
