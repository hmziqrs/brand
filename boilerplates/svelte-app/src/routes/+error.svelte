<script lang="ts">
	import { page } from '$app/state';
	import { brandkit_pages_head_not_found_description } from '$paraglide/messages/brandkit_pages_head_not_found_description.js';
	import { OG_SIZE } from '@hmziqrs/brand-core/og';
	import type { SiteHeadProps } from '@hmziqrs/brand-core/props';
	import NotFoundPage from '$brand/blocks/content/not-found-page.svelte';
	import SiteFrame from '#lib/site-frame.svelte';
	import { notFoundPage } from '#lib/pages.js';
	import site from '#lib/site.js';

	const missing = $derived(page.status === 404);
	const data = $derived(
		missing
			? notFoundPage()
			: {
					...notFoundPage(),
					status: String(page.status),
					title: 'Something went wrong'
				}
	);
	const head: SiteHeadProps = $derived({
		title: missing ? `Page not found · ${site.name}` : `Something went wrong · ${site.name}`,
		description: missing
			? brandkit_pages_head_not_found_description({ siteName: site.name })
			: 'An error happened while drawing this page.',
		pathname: missing ? '/404' : '/500',
		canonical: false,
		theme: false,
		image: {
			src: '/og.png',
			...OG_SIZE,
			alt: missing ? 'Page not found' : 'Something went wrong'
		}
	});
</script>

<SiteFrame {head} docSlugs={page.data.docSlugs}><NotFoundPage {data} /></SiteFrame>
