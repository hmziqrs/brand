<script lang="ts">
	import FaqPage from '$brand/blocks/content/faq-page.svelte';
	import { localizeMarkdownLinks } from '@hmziqrs/brand-core/i18n/routing';
	import { faqIntro } from '#lib/pages.js';
	import { faqEntries } from '#lib/example.js';
	import { siteGo } from '#lib/site-chrome.js';

	let { data } = $props();

	const faq = $derived({ intro: faqIntro(), entries: localizeMarkdownLinks(faqEntries, siteGo(data.docSlugs)) });
</script>

<FaqPage data={faq} />
