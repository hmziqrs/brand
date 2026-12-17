<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import LiveDemo from './live-demo.svelte'

	const { Story } = defineMeta({
		id: 'piece-live-demo',
		title: 'Components/Feedback/Live demo',
		component: LiveDemo,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" args={{ kind: 'downloads', placement: 'widget', autoplay: true }} />
