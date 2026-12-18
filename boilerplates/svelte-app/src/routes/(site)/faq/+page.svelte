<script lang="ts">
	import FaqPage from '$brand/blocks/content/faq-page.svelte';
	import { brandLocale } from '$brand/i18n.js';
	import { localizeHref } from '$brand/i18n/href.js';
	import { localizeMarkdownLinks } from '@hmziqrs/brand-core/i18n/routing';
	import { faqIntro } from '#lib/pages.js';
	import { faqEntries } from '#lib/example.js';

	const locale = brandLocale();
	const data = { intro: faqIntro(), entries: localizeMarkdownLinks(faqEntries, (href) => localizeHref(href, locale)) };
</script>

<FaqPage {data} class="[--pages-top:4rem]" />
