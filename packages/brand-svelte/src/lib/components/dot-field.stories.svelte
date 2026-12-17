<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import DotField from './dot-field.svelte'

	const { Story } = defineMeta({
		id: 'custom-dot-field',
		title: 'Primitives/Materials & Backdrops/Dot field',
		component: DotField,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<div class="relative isolate flex h-[28rem] items-center justify-center overflow-hidden">
		<DotField />
		<p class="text-center text-title font-semibold">Priced in writing, before any code.</p>
	</div>
</Story>
