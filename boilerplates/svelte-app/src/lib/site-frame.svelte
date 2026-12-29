<script lang="ts">
	import { page } from '$app/state';
	import type { ComponentProps, Snippet } from 'svelte';
	import SiteLayout from '$brand/blocks/site/site-layout.svelte';
	import LocaleSwitcher from '$brand/components/locale-switcher.svelte';
	import LocalizedHead from '$brand/components/localized-head.svelte';
	import { latest } from '#lib/release.js';
	import { siteChrome } from '#lib/site-chrome.js';

	let {
		children,
		head,
		locales: pageLocales,
		docSlugs
	}: {
		children: Snippet;
		head?: ComponentProps<typeof SiteLayout>['head'];
		locales?: readonly string[];
		docSlugs?: readonly string[];
	} = $props();

	const chrome = $derived(siteChrome(docSlugs));
	const fullPath = $derived.by(() => {
		try {
			return `${page.url.pathname}${page.url.search}${page.url.hash}`;
		} catch {
			// why: SvelteKit throws on url.search while prerendering, and prerendered entries have no query string.
			return page.url.pathname;
		}
	});
	const announcement = $derived({
		text: latest ? `Example announcement: v${latest.v} is out, read what changed` : 'Example announcement: read what changed',
		href: chrome.go('/changelog'),
	});
</script>

{#snippet navEnd()}
	<LocaleSwitcher path={fullPath} locales={pageLocales} />
{/snippet}

<LocalizedHead path={page.url.pathname} locales={pageLocales} canonical={head === undefined} />

<SiteLayout
	head={head ?? { canonical: false, theme: false, pathname: page.url.pathname }}
	path={page.url.pathname}
	rhythm="flush"
	nav={{ ...chrome.nav, announcement }}
	footer={chrome.footer}
	nav-end={navEnd}
>
	{@render children()}
</SiteLayout>
