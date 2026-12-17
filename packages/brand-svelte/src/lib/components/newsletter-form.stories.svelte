<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import NewsletterForm from './newsletter-form.svelte'
	import type { Newsletter } from '@hmziqrs/brand-core/vocabulary'

	const config: Newsletter = { action: '/newsletter-preview', mode: 'json', note: 'One email per release. Unsubscribe from any issue.' }

	const { Story } = defineMeta({
		id: 'piece-newsletter-form',
		title: 'Components/Inputs & Controls/NewsletterForm',
		component: NewsletterForm,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<div class="w-full max-w-sm p-6">
		<NewsletterForm variant="stacked" {config} />
	</div>
</Story>
