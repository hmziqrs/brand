<script lang="ts">
	import type { SiteHeadProps } from "@hmziq/brand-core/props";
	import { color, readTheme, toHex } from "@hmziq/brand-core/color";
	import { brandSite } from "$brand/site.js";
	import { twitterHandle } from "@hmziq/brand-core/head";
	import themeCss from "@hmziq/brand-core/theme.css?raw";

	const config = brandSite();
	const authorX = config.author?.socials?.find((s) => s.platform === "x");
	const defaultTwitter = { site: config.handle("x"), creator: authorX ? (authorX.handle ?? authorX.href) : undefined };

	let {
		site,
		title = config.name,
		description = config.description,
		canonical,
		url,
		card = "summary_large_image",
		image,
		twitter = defaultTwitter,
		icons = true,
	}: SiteHeadProps & { image?: string } = $props();

	const xSite = $derived(twitterHandle(twitter ? twitter.site : undefined));
	const xCreator = $derived(twitterHandle(twitter ? twitter.creator : undefined));

	const entry = $derived(site ? config.family.sites.find((f) => f.id === site) : undefined);
	const siteName = $derived(entry?.name ?? config.name);
	const canonicalHref = $derived(canonical === false ? undefined : (canonical ?? url));
	const origin = $derived(canonicalHref && /^https?:\/\//.test(canonicalHref) ? new URL(canonicalHref).origin : undefined);
	const social = $derived(image ?? (origin ? `${origin}/og.png` : undefined));
	const theme = $derived.by(() => {
		const tokens = readTheme(themeCss);
		return { dark: toHex(color(tokens.dark, "background").rgb), light: toHex(color(tokens.light, "background").rgb) };
	});
</script>

<svelte:head>
	<title>{title}</title>
	{#if description}<meta name="description" content={description} />{/if}
	{#if canonicalHref}<link rel="canonical" href={canonicalHref} />{/if}

	{#if icons}
		<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
		<link rel="icon" href="/favicon.ico" sizes="32x32" />
		<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
		<link rel="manifest" href="/site.webmanifest" />
	{/if}
	<meta name="theme-color" media="(prefers-color-scheme: dark)" content={theme.dark} />
	<meta name="theme-color" media="(prefers-color-scheme: light)" content={theme.light} />

	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={siteName} />
	<meta property="og:title" content={title} />
	{#if description}<meta property="og:description" content={description} />{/if}
	{#if canonicalHref}<meta property="og:url" content={canonicalHref} />{/if}
	{#if social}<meta property="og:image" content={social} />{/if}
	<meta name="twitter:card" content={card} />
	{#if xSite}<meta name="twitter:site" content={xSite} />{/if}
	{#if xCreator}<meta name="twitter:creator" content={xCreator} />{/if}
	<meta name="twitter:title" content={title} />
	{#if description}<meta name="twitter:description" content={description} />{/if}
	{#if social}<meta name="twitter:image" content={social} />{/if}
</svelte:head>
