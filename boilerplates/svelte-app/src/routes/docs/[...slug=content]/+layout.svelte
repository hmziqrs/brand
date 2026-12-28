<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { logAnalyticsEvent } from '@hmziqrs/brand-core/firebase-analytics';
	import DocsLayout from '$brand/blocks/content/docs-layout.svelte';
	import LocaleSwitcher from '$brand/components/locale-switcher.svelte';
	import { OG_SIZE, ogPathFor } from '@hmziqrs/brand-core/og';
	import { twinPath } from '@hmziqrs/brand-core/site-index';
	import { brandkit_pages_head_title } from '$paraglide/messages/brandkit_pages_head_title.js';
	import { brandkit_pages_nav_docs } from '$paraglide/messages/brandkit_pages_nav_docs.js';
	import site from '#lib/site.js';
	import { siteChrome } from '#lib/site-chrome.js';

	let { data, children } = $props();

	const chrome = $derived(siteChrome(Object.keys(data.site.pages)));

	const title = $derived(
		page.params.slug ? data.page.title : brandkit_pages_head_title({ page: brandkit_pages_nav_docs(), siteName: site.name })
	);
	const meta = $derived({
		title,
		image: { src: ogPathFor(page.url.pathname), ...OG_SIZE, alt: title },
		twins: { md: twinPath(data.path, '.md'), txt: twinPath(data.path, '.txt') }
	});

	onMount(() => {
		const handler = (event: Event) => {
			const detail = (event as CustomEvent<{ query: string; locale: string; results: number }>).detail;
			if (!detail) return;
			logAnalyticsEvent('search', {
				surface: 'docs',
				result_count: detail.results,
				query_length: Math.min(200, detail.query.length),
				locale: detail.locale
			});
		};
		window.addEventListener('docs-search', handler);
		return () => window.removeEventListener('docs-search', handler);
	});
</script>

{#snippet navEnd()}
	<LocaleSwitcher path={page.url.pathname} locales={data.page.alternates?.map((alternate) => alternate.locale)} />
{/snippet}

<DocsLayout
	site={data.site}
	page={data.page}
	locale={data.locale}
	toc={data.toc}
	trail={data.trail}
	prev={data.prev}
	next={data.next}
	path={data.path}
	{meta}
	nav-end={navEnd}
	nav={chrome.nav}
	footer={chrome.footer}
>
	{@render children()}
</DocsLayout>
