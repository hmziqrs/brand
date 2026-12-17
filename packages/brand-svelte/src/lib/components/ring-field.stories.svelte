<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import RingField from './ring-field.svelte'

	const { Story } = defineMeta({
		id: 'custom-ring-field',
		title: 'Primitives/Materials & Backdrops/Ring field',
		component: RingField,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<section class="relative isolate flex min-h-[30rem] items-center justify-center overflow-hidden px-6 text-center">
		<RingField class="-z-10" />
		<h2 class="max-w-[16ch] text-title font-semibold">Rings drift against the pointer.</h2>
	</section>
</Story>
