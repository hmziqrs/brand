<script lang="ts">
	import { color, readTheme, toHex } from "@hmziq/brand-core/color";
	import { brandSite } from "$brand/site.js";
	import { twitterHandle } from "@hmziq/brand-core/head";
	import themeCss from "@hmziq/brand-core/theme.css?raw";

	let {
		/** The site's id. Its family entry (the site config's `family`) names it; default the site config's id. */
		site = brandSite().id,
		/** The page's title, as it should read in a tab and a link card. */
		title,
		description,
		/** The page's full URL, for the canonical link and the og:url tag. */
		url,
		/** Which social card this page gets. Sites use the large card; posts and products can too. */
		card = "summary_large_image",
		/** The card image, absolute. The site's og.png by default. */
		image,
		/** The X accounts for the card: `site` for the site, `creator` for the author ("@name" or a profile URL). */
		twitter,
	}: {
		site?: string;
		title: string;
		description: string;
		url: string;
		card?: "summary" | "summary_large_image";
		image?: string;
		twitter?: { site?: string; creator?: string };
	} = $props();

	const xSite = $derived(twitterHandle(twitter?.site));
	const xCreator = $derived(twitterHandle(twitter?.creator));

	const config = brandSite();
	const entry = $derived(config.family.sites.find((f) => f.id === site));
	const siteName = $derived(entry?.name ?? (site === config.id ? config.name : site));
	const origin = $derived(url && new URL(url).origin);
	const social = $derived(image ?? (origin ? `${origin}/og.png` : undefined));
	const theme = $derived.by(() => {
		const tokens = readTheme(themeCss);
		return { dark: toHex(color(tokens.dark, "background").rgb), light: toHex(color(tokens.light, "background").rgb) };
	});
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />

	<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
	<link rel="icon" href="/favicon.ico" sizes="32x32" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<link rel="manifest" href="/site.webmanifest" />
	<meta name="theme-color" media="(prefers-color-scheme: dark)" content={theme.dark} />
	<meta name="theme-color" media="(prefers-color-scheme: light)" content={theme.light} />

	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={siteName} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	{#if social}<meta property="og:image" content={social} />{/if}
	<meta name="twitter:card" content={card} />
	{#if xSite}<meta name="twitter:site" content={xSite} />{/if}
	{#if xCreator}<meta name="twitter:creator" content={xCreator} />{/if}
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	{#if social}<meta name="twitter:image" content={social} />{/if}
</svelte:head>
