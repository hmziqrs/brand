<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import CarbonTweaker from './carbon-tweaker.svelte'

	const { Story } = defineMeta({
		title: 'Tweakers/Carbon twill',
		component: CarbonTweaker,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Page" />
