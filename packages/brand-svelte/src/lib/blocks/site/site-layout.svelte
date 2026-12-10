<script lang="ts">
	import type { ComponentProps, Snippet } from "svelte";
	import type { SiteLayoutProps } from "@hmziqrs/brand-core/props";
	import { focusRing } from "@hmziqrs/brand-core/recipes";
	import { cn } from "$brand/utils.js";
	import { brandSite } from "$brand/site.js";
	import NavBar from "$brand/components/nav-bar.svelte";
	import SiteFooter from "$brand/components/site-footer.svelte";
	import SiteHead from "./site-head.svelte";
	import BrandDevCheck from "./brand-dev-check.svelte";

	const rhythms = {
		landing: "flex flex-col gap-24 py-16 md:gap-32 md:py-24",
		page: "flex flex-col gap-12 pt-12 pb-16 md:pt-24",
		flush: "flex flex-col",
	} as const;

	let {
		head,
		path,
		rhythm: rhythmProp,
		nav = {},
		footer = {},
		site: siteAlias,
		maker,
		layout,
		mainClassName,
		banner,
		header,
		"nav-end": navEnd,
		extra,
		after,
		children,
	}: Omit<SiteLayoutProps, "nav"> & {
		nav?: Partial<ComponentProps<typeof NavBar>> | false;
		banner?: Snippet;
		header?: Snippet;
		"nav-end"?: Snippet;
		extra?: Snippet;
		after?: Snippet;
		children?: Snippet;
	} = $props();

	const config = brandSite();
	const rhythm = $derived(rhythmProp ?? layout ?? "landing");
	const hasEnd = $derived(navEnd !== undefined || extra !== undefined);
	const navProps = $derived(
		nav === false
			? false
			: {
					...(siteAlias ? { wordmark: siteAlias } : {}),
					...(maker ? { maker } : {}),
					...(extra !== undefined && nav.toggle === undefined ? { toggle: false } : {}),
					...nav,
				},
	);
	const footerProps = $derived(footer === false ? false : { ...(siteAlias ? { wordmark: siteAlias } : {}), ...footer });
</script>

<SiteHead {...head} />

{#snippet end()}
	{@render navEnd?.()}
	{@render extra?.()}
{/snippet}

<a href="#main" data-slot="skip-link" class={cn("sr-only border bg-background text-sm text-foreground rounded-control focus-visible:not-sr-only focus-visible:absolute focus-visible:top-2 focus-visible:left-2 focus-visible:z-50 focus-visible:m-0", focusRing)}><span class="block px-3 py-2">{config.strings.nav.skip}</span></a>
<div class="flex min-h-screen flex-col bg-background text-foreground">
	{@render banner?.()}
	{#if header}
		{@render header()}
	{:else if navProps}
		<NavBar currentPath={path} {...navProps} toggle={navProps.toggle ?? true} extra={hasEnd ? end : undefined} />
	{/if}
	<main id="main" tabindex="-1" class={cn("flex-1 outline-none", rhythms[rhythm], mainClassName)}>
		{@render children?.()}
	</main>
	{#if footerProps}
		<SiteFooter {...footerProps} />
	{/if}
	{@render after?.()}
</div>
{#if import.meta.env.DEV}<BrandDevCheck />{/if}
