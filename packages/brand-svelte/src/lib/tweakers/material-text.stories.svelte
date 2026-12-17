<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import MaterialTextTweaker from './material-text-tweaker.svelte'

	const { Story } = defineMeta({
		id: 'tweakers-material-text',
		title: 'Primitives/Tweakers/Material text tweaker',
		component: MaterialTextTweaker,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Page" />
