<script lang="ts" module>
	import type { Component } from "svelte";
	import type { NavChild as CoreNavChild, NavItem } from "@hmziq/brand-core/vocabulary";

	/** A dropdown link: core's NavChild with the Svelte icon component. */
	export type NavChild = CoreNavChild & { icon?: Component };
	/** @deprecated Use NavChild: `body` is now `description`. */
	export type NavMenuLink = { label: string; body?: string; href: string; icon?: Component };
	export type NavLink = Omit<NavItem, "children"> & {
		children?: readonly NavChild[];
		/** @deprecated Use `children`. */
		menu?: NavMenuLink[];
	};
	export type NavAnnouncement = { text: string; href: string; preset?: string };
</script>

<script lang="ts">
	import Menu from "@lucide/svelte/icons/menu";
	import X from "@lucide/svelte/icons/x";
	import ArrowRight from "@lucide/svelte/icons/arrow-right";
	import { siGithub } from "simple-icons";
	import { shaderPosters } from "@hmziq/brand-core/shaders/posters";
	import type { NavBarProps } from "@hmziq/brand-core/props";
	import { isCurrent } from "@hmziq/brand-core/site";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import * as NavigationMenu from "$brand/ui/navigation-menu/index.js";
	import { buttonVariants } from "$brand/ui/button/index.js";
	import ButtonLink from "$brand/blocks/site/button-link.svelte";
	import Container from "$brand/blocks/site/container.svelte";
	import Wordmark from "./wordmark.svelte";
	import BrandIcon from "./brand-icon.svelte";
	import Glass from "./glass.svelte";
	import ThemeToggle from "./theme-toggle.svelte";
	import type { Snippet } from "svelte";

	const t = brandSite().strings;
	const config = brandSite();

	let {
		site: siteAlias,
		wordmark: wordmarkProp,
		maker: makerProp,
		href = config.link("/"),
		links: linksProp,
		currentPath,
		cta: ctaProp,
		secondary,
		github: githubProp,
		align = "end",
		size: _size,
		/** Closing it is remembered per text, under `announcementKey`. */
		announcement = null,
		announcementKey = `${config.id}-announce-dismissed`,
		variant = "bar",
		sticky = false,
		extra,
		toggle = !extra,
		/** Classes for the inner row, merged over its own (as in the Astro NavBar). */
		rowClass,
		class: className,
	}: Omit<NavBarProps, "links"> & { links?: readonly NavLink[]; extra?: Snippet; class?: string } = $props();

	type Shown = { label: string; href?: string; current: boolean; children: (NavChild & { current: boolean })[] };

	const based = $derived(linksProp === undefined);
	const matches = (item: Pick<NavItem, "href" | "match">) => currentPath !== undefined && (config.isCurrent(item, currentPath) || isCurrent(item, currentPath, "/"));
	const resolve = (path: string | undefined) => (path && based ? config.link(path) : path);
	const menuLinks = (link: NavLink): readonly NavChild[] =>
		link.children ?? link.menu?.map((m) => ({ label: m.label, href: m.href, description: m.body, icon: m.icon })) ?? [];
	const links: Shown[] = $derived(
		((linksProp ?? config.nav) as readonly NavLink[]).map((item) => {
			const children = menuLinks(item).map((child) => ({ ...child, href: resolve(child.href) ?? child.href, current: matches(child) }));
			return {
				...item,
				href: resolve(item.href),
				children,
				current: item.current ?? (matches(item) || children.some((c) => c.current)),
			};
		}),
	);

	const wordmark = $derived(wordmarkProp ?? siteAlias ?? config.wordmark);
	const maker = $derived(makerProp === false ? undefined : (makerProp ?? config.maker));
	const github = $derived(githubProp === false ? undefined : (githubProp ?? (config.github ? config.link(config.github) : undefined)));
	const cta = $derived(ctaProp === false ? undefined : (ctaProp ?? (config.cta ? { ...config.cta, href: config.link(config.cta.href) } : undefined)));
	const barCta = $derived(cta && (cta.on ?? "both") !== "phone" ? cta : undefined);
	const phoneCta = $derived(cta && (cta.on ?? "both") !== "desktop" ? cta : undefined);

	let open = $state(false);
	let phone = $state<HTMLDetailsElement | null>(null);
	let dismissed = $state<string | null>(null);
	const half = $derived(Math.ceil(links.length / 2));
	const showBanner = $derived(!!announcement && dismissed !== announcement.text);
	const poster = $derived(announcement ? (shaderPosters[announcement.preset ?? "copper-sweep"] ?? shaderPosters["copper-sweep"]).src : "");

	$effect(() => {
		try {
			dismissed = localStorage.getItem(announcementKey);
		} catch {
			dismissed = null;
		}
	});

	function dismiss() {
		if (!announcement) return;
		dismissed = announcement.text;
		try {
			localStorage.setItem(announcementKey, announcement.text);
		} catch {}
	}

	const linkClass = "h-8 justify-center bg-transparent px-3 text-sm font-normal text-muted-foreground hover:bg-transparent hover:text-foreground focus:bg-transparent data-open:bg-transparent data-open:text-foreground aria-[current=page]:text-foreground";
</script>

<svelte:document
	onkeydown={(event) => {
		if (event.key === "Escape") open = false;
	}}
	onclick={(event) => {
		if (open && !phone?.contains(event.target as Node)) open = false;
	}}
/>

{#snippet brand()}
	<a {href} class="flex shrink-0 items-baseline gap-[0.35em] rounded-control text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
		<Wordmark name={wordmark} />
		{#if maker}<span class="hidden text-[0.78em] text-muted-foreground sm:inline">{maker}</span>{/if}
	</a>
{/snippet}

{#snippet banner()}
	{#if announcement && showBanner}
		<div data-slot="nav-bar-announcement" class="relative bg-cover bg-center" style:background-image={`url(${poster})`}>
			<Container size="wide" class="relative flex h-10 items-center justify-center pr-16">
				<a href={announcement.href} class="dark inline-flex max-w-full items-center gap-2 rounded-full bg-background/85 px-3 py-1 text-xs text-foreground backdrop-blur-md hover:underline">
					<span aria-hidden="true" class="size-2 shrink-0 bg-primary"></span>
					<span class="truncate">{announcement.text}</span>
					<ArrowRight class="lucide size-4 shrink-0" />
				</a>
				<button type="button" aria-label={t.nav.closeAnnouncement} onclick={dismiss} class="dark absolute right-6 grid size-7 place-items-center rounded-full bg-background/70 text-foreground backdrop-blur-md hover:bg-background/90">
					<X class="lucide size-4" />
				</button>
			</Container>
		</div>
	{/if}
{/snippet}

{#snippet nav(list: Shown[], align: "start" | "end" = "start", label = t.nav.main)}
	<NavigationMenu.Root aria-label={label} class="hidden md:flex" viewport={false}>
		<NavigationMenu.List class={cn("gap-1", align === "end" && "justify-end")}>
			{#each list as link (link.label)}
				{@const items = link.children}
				<NavigationMenu.Item>
					{#if items.length}
						<NavigationMenu.Trigger class={linkClass}>{link.label}</NavigationMenu.Trigger>
						<NavigationMenu.Content class="left-1/2 mt-2 -translate-x-1/2 rounded-overlay border bg-popover p-2 shadow-overlay ring-0 group-data-[viewport=false]/navigation-menu:rounded-overlay group-data-[viewport=false]/navigation-menu:shadow-overlay group-data-[viewport=false]/navigation-menu:ring-0">
							<ul class={cn("grid gap-1", items.length > 3 ? "w-[440px] grid-cols-2" : "w-[300px]")}>
								{#each items as item (item.label)}
									<li>
										<NavigationMenu.Link href={item.href} class="block rounded-control p-3 hover:bg-foreground/5 focus:bg-foreground/5">
											<span class="flex items-center gap-2 text-sm text-foreground">
												{#if item.icon}<item.icon class="lucide size-4 shrink-0 text-primary" />{:else}<i class="size-2 shrink-0 bg-primary" aria-hidden="true"></i>{/if}
												{item.label}
											</span>
											{#if item.description}<span class="mt-1 block text-sm text-muted-foreground">{item.description}</span>{/if}
										</NavigationMenu.Link>
									</li>
								{/each}
							</ul>
						</NavigationMenu.Content>
					{:else}
						<NavigationMenu.Link href={link.href ?? "#"} aria-current={link.current ? "page" : undefined} class={linkClass}>{link.label}</NavigationMenu.Link>
					{/if}
				</NavigationMenu.Item>
			{/each}
		</NavigationMenu.List>
	</NavigationMenu.Root>
{/snippet}

{#snippet actions()}
	<div class="ml-auto flex items-center gap-2 md:ml-0">
		{@render extra?.()}
		{#if github}
			<ButtonLink href={github} variant="outline" size="sm" class={cn("hidden sm:inline-flex", variant === "floating" && "rounded-full")}><BrandIcon icon={siGithub} class="size-4" />{t.nav.github}</ButtonLink>
		{/if}
		{#if secondary}<ButtonLink href={secondary.href} variant="ghost" size="sm" class="hidden sm:inline-flex">{secondary.label}</ButtonLink>{/if}
		{#if barCta}<ButtonLink href={barCta.href} size="sm" class={cn("hidden sm:inline-flex", variant === "floating" && "rounded-full")}>{barCta.label}</ButtonLink>{/if}
		{#if toggle}<ThemeToggle />{/if}
		<details bind:this={phone} bind:open data-nav-bar-phone class="group md:hidden">
			<summary aria-label={t.nav.menu} class={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
				<Menu class="lucide group-open:hidden" aria-hidden="true" />
				<X class="lucide hidden group-open:block" aria-hidden="true" />
			</summary>
			<div
				data-slot="nav-bar-phone"
				class={cn(
					"absolute inset-x-0 top-full overflow-y-auto bg-background text-foreground",
					variant === "floating" ? "mt-2 max-h-[calc(100dvh-6.5rem)] rounded-card border" : "max-h-[calc(100dvh-3.5rem)] border-b",
				)}
			>
				<div class={cn("mx-auto w-full", variant === "floating" ? "px-6" : "px-6", variant !== "floating" && "max-w-[82rem]")}>
					<nav aria-label={t.nav.main} class="-mx-2 flex flex-col gap-6 py-6">
						{#each links as link (link.label)}
							{@const items = link.children}
							{#if items.length}
								<div class="flex flex-col gap-1">
									<p class="px-2 text-xs font-medium text-muted-foreground">{link.label}</p>
									{#each items as item (item.label)}
										<a href={item.href} onclick={() => (open = false)} class="rounded-control px-2 py-2 hover:bg-foreground/8">
											<span class="block text-sm">{item.label}</span>
											{#if item.description}<span class="mt-1 block text-xs text-muted-foreground">{item.description}</span>{/if}
										</a>
									{/each}
								</div>
							{:else}
								<a href={link.href ?? "#"} onclick={() => (open = false)} aria-current={link.current ? "page" : undefined} class="rounded-control px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground aria-[current=page]:text-foreground motion-reduce:transition-none">{link.label}</a>
							{/if}
						{/each}
						{#if github}
							<a href={github} onclick={() => (open = false)} class="flex items-center gap-2 rounded-control px-2 py-2 text-sm hover:bg-foreground/8"><BrandIcon icon={siGithub} class="size-4" />{t.nav.github}</a>
						{/if}
					</nav>
					{#if phoneCta || secondary}
						<div class="flex flex-col gap-2 border-t py-6">
							{#if secondary}<ButtonLink href={secondary.href} variant="outline" class="w-full">{secondary.label}</ButtonLink>{/if}
							{#if phoneCta}<ButtonLink href={phoneCta.href} class="w-full">{phoneCta.label}</ButtonLink>{/if}
						</div>
					{/if}
				</div>
			</div>
		</details>
	</div>
{/snippet}

{#if variant === "floating"}
	<div data-slot="nav-bar" data-variant={variant} data-sticky={sticky ? "" : undefined} class={cn("relative z-40", sticky && "sticky top-0", className)}>
		{@render banner()}
		<div class="px-4 pt-4">
			<Glass as="header" variant="clear" class="mx-auto flex h-14 max-w-4xl items-center gap-4 rounded-full py-2 pr-2 pl-6">
				{@render brand()}
				<div class={cn(align === "end" ? "ml-auto" : "mr-auto")}>{@render nav(links, align)}</div>
				{@render actions()}
			</Glass>
		</div>
	</div>
{:else if variant === "centered"}
	{@render banner()}
	<header data-slot="nav-bar" data-variant={variant} data-sticky={sticky ? "" : undefined} class={cn("relative z-40 bg-background", sticky && "sticky top-0 bg-background/40 backdrop-blur-sm backdrop-saturate-150", className)}>
		<Container size="wide" class={cn("grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-4", rowClass)}>
			<div class="min-w-0">{@render nav(links.slice(0, half), align)}</div>
			{@render brand()}
			<div class="flex items-center justify-end gap-2">
				<div class="hidden lg:block">{@render nav(links.slice(half), "end", t.nav.more)}</div>
				{@render actions()}
			</div>
		</Container>
	</header>
{:else}
	{@render banner()}
	<header data-slot="nav-bar" data-variant={variant} data-sticky={sticky ? "" : undefined} class={cn("relative z-40 bg-background", sticky && "sticky top-0 bg-background/40 backdrop-blur-sm backdrop-saturate-150", className)}>
		<Container size="wide" class={cn("flex h-14 items-center gap-6", rowClass)}>
			{@render brand()}
			<div class={cn(align === "end" ? "ml-auto" : "mr-auto")}>{@render nav(links, align)}</div>
			{@render actions()}
		</Container>
	</header>
{/if}

<style>
	/* Sticky headers publish their height, so anchors and sticky pieces clear them: var(--nav-h, 0px). */
	:global(:root:has([data-slot="nav-bar"][data-sticky])) {
		--nav-h: 3.5rem;
	}
	:global(:root:has([data-slot="nav-bar"][data-sticky][data-variant="floating"])) {
		--nav-h: 4.5rem;
	}
</style>
