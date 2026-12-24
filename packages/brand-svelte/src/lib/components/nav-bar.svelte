<script lang="ts" module>
	import { claimHotkey } from "@hmziqrs/brand-core/interactive";
	import type { Component } from "svelte";
	import type { NavChild as CoreNavChild, NavItem } from "@hmziqrs/brand-core/vocabulary";

	export type NavChild = CoreNavChild & { icon?: Component };
	export type NavLink = Omit<NavItem, "children"> & {
		children?: readonly NavChild[];
	};
	export type NavAnnouncement = import("@hmziqrs/brand-core/props").AnnouncementItem;
</script>

<script lang="ts">
	import Menu from "@lucide/svelte/icons/menu";
	import X from "@lucide/svelte/icons/x";
	import { siGithub } from "@hmziqrs/brand-core/brand-icons";
	import type { NavBarProps } from "@hmziqrs/brand-core/props";
	import { isCurrent } from "@hmziqrs/brand-core/site";
	import { container, focusRing } from "@hmziqrs/brand-core/recipes";
	import { cn } from "$brand/brand-utils.js";
	import { brandSite } from "$brand/site.js";
	import * as NavigationMenu from "$brand/ui/navigation-menu/index.js";
	import { trackDirection } from "$brand/direction.svelte.js";
	import { Button, buttonVariants } from "$brand/ui/button/index.js";
	import Container from "$brand/blocks/site/container.svelte";
	import Wordmark from "./wordmark.svelte";
	import BrandIcon from "./brand-icon.svelte";
	import ThemeToggle from "./theme-toggle.svelte";
	import Banner from "./banner.svelte";
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { brandkit_common_menu } from "$paraglide/messages/brandkit_common_menu.js";
	import { brandkit_common_more } from "$paraglide/messages/brandkit_common_more.js";
	import { brandkit_kit_nav_github } from "$paraglide/messages/brandkit_kit_nav_github.js";
	import { brandkit_kit_nav_main } from "$paraglide/messages/brandkit_kit_nav_main.js";

	const config = brandSite();
	let navRef = $state<HTMLElement | null>(null);
	const navDirection = trackDirection(() => undefined, () => navRef);

	let {
		wordmark: wordmarkProp,
		maker: makerProp,
		href = config.link("/"),
		links: linksProp,
		currentPath,
		cta: ctaProp,
		secondary,
		github: githubProp,
		align = "end",
		size = "wide",
		announcement = null,
		announcementKey = `${config.id}-announce-dismissed`,
		variant = "bar",
		sticky = true,
		start,
		end,
		menu,
		toggle = true,
		rowClass,
		labels,
		class: className,
		...rest
	}: Omit<NavBarProps, "links"> & { links?: readonly NavLink[]; start?: Snippet; end?: Snippet; menu?: Snippet; class?: string } & Omit<HTMLAttributes<HTMLElement>, keyof NavBarProps | "children" | "class"> = $props();

	const mainLabel = $derived(labels?.main ?? brandkit_kit_nav_main());
	const moreLabel = $derived(labels?.more ?? brandkit_common_more());
	const menuLabel = $derived(labels?.menu ?? brandkit_common_menu());
	const githubLabel = $derived(labels?.github ?? brandkit_kit_nav_github());

	type Shown = { label: string; href?: string; current: boolean; children: (NavChild & { current: boolean })[] };

	const based = $derived(linksProp === undefined);
	const matches = (item: Pick<NavItem, "href" | "match">) => currentPath !== undefined && (config.isCurrent(item, currentPath) || isCurrent(item, currentPath, "/"));
	const resolve = (path: string | undefined) => (path && based ? config.link(path) : path);
	const links: Shown[] = $derived(
		((linksProp ?? config.nav) as readonly NavLink[]).map((item) => {
			const children = (item.children ?? []).map((child) => ({ ...child, href: resolve(child.href) ?? child.href, current: matches(child) }));
			return {
				...item,
				href: resolve(item.href),
				children,
				current: item.current ?? (matches(item) || children.some((c) => c.current)),
			};
		}),
	);

	const wordmark = $derived(wordmarkProp ?? config.wordmark);
	const maker = $derived(makerProp === false ? undefined : (makerProp ?? config.maker));
	const github = $derived(githubProp === false ? undefined : (githubProp ?? (config.github ? config.link(config.github) : undefined)));
	const cta = $derived(ctaProp === false ? undefined : (ctaProp ?? (config.cta ? { ...config.cta, href: config.link(config.cta.href) } : undefined)));
	const barCta = $derived(cta && (cta.on ?? "both") !== "phone" ? cta : undefined);
	const phoneCta = $derived(cta && (cta.on ?? "both") !== "desktop" ? cta : undefined);

	let open = $state(false);
	let phone = $state<HTMLDetailsElement | null>(null);
	const half = $derived(Math.ceil(links.length / 2));

	const linkClass = "h-8 justify-center bg-transparent px-3 text-sm font-normal text-foreground underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 hover:bg-transparent hover:decoration-brand-ink focus:bg-transparent focus-visible:decoration-brand-ink data-open:bg-transparent data-open:decoration-brand-ink data-current:decoration-brand-ink aria-[current=page]:decoration-brand-ink motion-reduce:transition-none";
	const row = cn("rounded-control px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground aria-[current=page]:text-foreground motion-reduce:transition-none", focusRing);
</script>

<svelte:document
	onkeydown={(event) => {
		if (event.key !== "Escape" || !open || !claimHotkey(event, phone)) return;
		if (phone?.contains(document.activeElement)) phone.querySelector("summary")?.focus();
		open = false;
	}}
	onclick={(event) => {
		if (open && !phone?.contains(event.target as Node)) open = false;
	}}
/>

{#snippet brand()}
	<a {href} dir="ltr" data-nav-aura="brand" class="flex shrink-0 items-baseline gap-[0.35em] rounded-control text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
		<Wordmark name={wordmark} glint={config.material ?? true} />
		{#if maker}<span class="hidden text-[0.78em] text-muted-foreground @min-[40rem]:inline">{maker}</span>{/if}
	</a>
{/snippet}

{#snippet banner()}
	{#if announcement}
		<Banner {announcement} storageKey={announcementKey} labels={labels?.closeAnnouncement ? { dismiss: labels.closeAnnouncement } : undefined} />
	{/if}
{/snippet}

{#snippet nav(list: Shown[], align: "start" | "end" = "start", label = mainLabel)}
	<NavigationMenu.Root bind:ref={navRef} dir={navDirection.current} aria-label={label} class="hidden @5xl:flex" viewport={false}>
		<NavigationMenu.List class={cn("gap-1", align === "end" && "justify-end")}>
			{#each list as link, i (i)}
				{const items = $derived(link.children)}
				<NavigationMenu.Item>
					{#if items.length}
						<NavigationMenu.Trigger data-nav-aura data-current={link.current ? "" : undefined} class={linkClass}>{link.label}</NavigationMenu.Trigger>
						<NavigationMenu.Content class="left-1/2 mt-2 -translate-x-1/2 rounded-overlay border p-2 shadow-overlay ring-0 group-data-[viewport=false]/navigation-menu:rounded-overlay group-data-[viewport=false]/navigation-menu:shadow-overlay group-data-[viewport=false]/navigation-menu:ring-0">
							<ul class={cn("grid gap-1", items.length > 3 ? "w-[440px] grid-cols-2" : "w-[300px]")}>
								{#each items as item, i (i)}
									<li>
										<NavigationMenu.Link href={item.href} aria-current={item.current ? "page" : undefined} class="block rounded-card-inner p-3 hover:bg-foreground/5 focus:bg-foreground/5">
											<span class="flex items-center gap-2 text-sm text-foreground">
												{#if item.icon}<item.icon class="lucide size-4 shrink-0 text-brand-ink" />{:else}<i class="size-2 shrink-0 bg-primary" aria-hidden="true"></i>{/if}
												{item.label}
											</span>
											{#if item.description}<span class="mt-1 block text-sm text-muted-foreground">{item.description}</span>{/if}
										</NavigationMenu.Link>
									</li>
								{/each}
							</ul>
						</NavigationMenu.Content>
					{:else if link.href}
						<NavigationMenu.Link href={link.href} data-nav-aura aria-current={link.current ? "page" : undefined} class={linkClass}>{link.label}</NavigationMenu.Link>
					{:else}
						<span data-nav-aura class={linkClass}>{link.label}</span>
					{/if}
				</NavigationMenu.Item>
			{/each}
		</NavigationMenu.List>
	</NavigationMenu.Root>
{/snippet}

{#snippet actions()}
	<div class="ms-auto flex items-center gap-2 @5xl:ms-0">
		{@render end?.()}
		{#if github}
			<Button href={github} variant="outline" size="sm" class={cn("hidden @min-[72rem]:inline-flex", variant === "floating" && "rounded-full")}><BrandIcon icon={siGithub} class="size-4" />{githubLabel}</Button>
		{/if}
		{#if secondary}<Button href={secondary.href} variant="ghost" size="sm" data-nav-aura class="hidden @min-[72rem]:inline-flex">{secondary.label}</Button>{/if}
		{#if barCta}<Button href={barCta.href} size="sm" class={cn("hidden @min-[48rem]:inline-flex", variant === "floating" && "rounded-full")}>{barCta.label}</Button>{/if}
		{#if toggle}<ThemeToggle data-nav-aura />{/if}
		<details bind:this={phone} bind:open data-nav-bar-phone class="group @5xl:hidden">
			<summary aria-label={menuLabel} data-nav-aura class={cn(buttonVariants({ variant: "ghost", size: "icon" }), "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
				<Menu class="lucide size-5 group-open:hidden" aria-hidden="true" />
				<X class="lucide hidden size-5 group-open:block" aria-hidden="true" />
			</summary>
			<div
				data-slot="nav-bar-phone"
				class={cn(
					"absolute inset-x-0 top-full hidden overflow-y-auto bg-background text-foreground group-open:block",
					variant === "floating" ? "mt-2 max-h-[calc(100dvh-6.5rem)] rounded-card border" : "max-h-[calc(100dvh-3.5rem)] border-b",
				)}
			>
				<div class={cn("mx-auto w-full px-6", variant !== "floating" && container[size])}>
					<nav aria-label={menuLabel} class="-mx-2 flex flex-col gap-6 py-6">
						{#each links as link, i (i)}
							{const items = $derived(link.children)}
							{#if items.length}
								<div class="flex flex-col gap-1">
									<p class="px-2 text-xs font-medium text-muted-foreground">{link.label}</p>
									{#each items as item, i (i)}
										<a href={item.href} onclick={() => (open = false)} aria-current={item.current ? "page" : undefined} class={row}>
											<span class="block">{item.label}</span>
											{#if item.description}<span class="mt-1 block text-xs text-muted-foreground">{item.description}</span>{/if}
										</a>
									{/each}
								</div>
							{:else}
								{#if link.href}<a href={link.href} onclick={() => (open = false)} aria-current={link.current ? "page" : undefined} class={row}>{link.label}</a>{:else}<span class={row}>{link.label}</span>{/if}
							{/if}
						{/each}
						{#if github}
							<a href={github} onclick={() => (open = false)} class={cn(row, "flex items-center gap-2")}><BrandIcon icon={siGithub} class="size-4" />{githubLabel}</a>
						{/if}
						{@render menu?.()}
					</nav>
					{#if phoneCta || secondary}
						<div class="flex flex-col gap-2 border-t py-6">
							{#if secondary}<Button href={secondary.href} variant="outline" class="w-full">{secondary.label}</Button>{/if}
							{#if phoneCta}<Button href={phoneCta.href} class="w-full">{phoneCta.label}</Button>{/if}
						</div>
					{/if}
				</div>
			</div>
		</details>
	</div>
{/snippet}

{#if variant === "floating"}
	{@render banner()}
	<div data-slot="nav-bar" data-variant={variant} data-sticky={sticky ? "true" : "false"} class={cn("@container relative z-40 pt-4", sticky && "sticky top-0", className)} {...rest}>
		<header class="relative isolate frost-ink before:absolute before:inset-0 before:-z-10 before:rounded-full before:ring-1 before:ring-foreground/15 before:shadow-overlay before:frost mx-auto flex h-14 w-[calc(100%-2rem)] max-w-4xl items-center gap-4 rounded-full py-2 pe-2 ps-6">
			{@render brand()}
			{@render start?.()}
			<div class={cn(align === "end" ? "ms-auto" : "me-auto")}>{@render nav(links, align)}</div>
			{@render actions()}
		</header>
	</div>
{:else if variant === "centered"}
	{@render banner()}
	<header data-slot="nav-bar" data-variant={variant} data-sticky={sticky ? "true" : "false"} class={cn("@container relative z-40 bg-background", sticky && "sticky top-0 frost-ink bg-transparent before:absolute before:inset-0 before:-z-10 before:frost", className)} {...rest}>
		<Container {size} class={cn("grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-4", rowClass)}>
			<div class="flex min-w-0 items-center gap-2">{@render start?.()}{@render nav(links.slice(0, half), "start")}</div>
			{@render brand()}
			<div class="flex items-center justify-end gap-2">
				<div class="hidden @5xl:block">{@render nav(links.slice(half), "end", moreLabel)}</div>
				{@render actions()}
			</div>
		</Container>
	</header>
{:else}
	{@render banner()}
	<header data-slot="nav-bar" data-variant={variant} data-sticky={sticky ? "true" : "false"} class={cn("@container relative z-40 bg-background", sticky && "sticky top-0 frost-ink bg-transparent before:absolute before:inset-0 before:-z-10 before:frost", className)} {...rest}>
		<Container {size} class={cn("flex h-14 items-center gap-6", rowClass)}>
			{@render brand()}
			{@render start?.()}
			<div class={cn(align === "end" ? "ms-auto" : "me-auto")}>{@render nav(links, align)}</div>
			{@render actions()}
		</Container>
	</header>
{/if}

<style>
	:global(:root:has([data-slot="nav-bar"][data-sticky="true"])) {
		--nav-h: 3.5rem;
	}
	:global(:root:has([data-slot="nav-bar"][data-sticky="true"][data-variant="floating"])) {
		--nav-h: 4.5rem;
	}
	:global([data-slot="nav-bar"] [data-nav-aura]) {
		text-shadow: 0 0 3.4rem color-mix(in oklab, var(--background) 28%, transparent);
	}
	:global([data-slot="nav-bar"] [data-nav-aura] svg) {
		filter: drop-shadow(0 0 1.2rem color-mix(in oklab, var(--background) 28%, transparent));
	}
</style>
