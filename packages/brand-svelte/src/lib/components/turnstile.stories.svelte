<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Turnstile from './turnstile.svelte'

	const { Story } = defineMeta({
		id: 'custom-turnstile',
		title: 'Components/Inputs & Controls/Turnstile',
		component: Turnstile,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Test key" asChild>
	<Turnstile sitekey="1x00000000000000000000AA" />
</Story>