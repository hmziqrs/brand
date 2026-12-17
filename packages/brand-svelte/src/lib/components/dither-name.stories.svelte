<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import DitherName from './dither-name.svelte'

	const { Story } = defineMeta({
		id: 'custom-dither-name',
		title: 'Primitives/Brand marks/Dither name',
		component: DitherName,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Drifting" asChild>
	<div class="mx-auto max-w-[82rem] px-6 py-16"><DitherName name="example" animate /></div>
</Story>

<Story name="Still" tags={['!dev', '!autodocs']} asChild>
	<div class="mx-auto max-w-[82rem] px-6 py-16"><DitherName name="example" /></div>
</Story>
