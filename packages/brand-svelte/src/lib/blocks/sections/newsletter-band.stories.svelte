<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import NewsletterBand from './newsletter-band.svelte'

	const { Story } = defineMeta({
		id: 'piece-newsletter-band',
		title: 'Sections/Site Sections/NewsletterBand',
		component: NewsletterBand,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<NewsletterBand lede="One email when a release ships. Nothing in between." subscribe={{ label: 'Subscribe', href: '#' }} rss={{ label: 'RSS feed', href: '#' }} />
</Story>
