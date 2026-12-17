<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import DiagonalHatch from './diagonal-hatch.svelte'

	const { Story } = defineMeta({
		id: 'custom-diagonal-hatch',
		title: 'Primitives/Materials & Backdrops/Diagonal hatch',
		component: DiagonalHatch,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Corner" asChild>
	<section data-pointer-host class="relative isolate min-h-[30rem] overflow-hidden">
		<DiagonalHatch class="-z-10" />
		<div class="mx-auto max-w-[82rem] px-6 py-32">
			<h2 class="max-w-[14ch] text-title font-semibold">Lines grow from the <span class="text-brand-display">corner.</span></h2>
		</div>
	</section>
</Story>

<Story name="Frame" tags={['!dev', '!autodocs']} asChild>
	<section data-pointer-host class="relative isolate flex min-h-[30rem] items-center justify-center overflow-hidden px-6 text-center">
		<DiagonalHatch variant="frame" class="-z-10" />
		<h2 class="max-w-[16ch] text-title font-semibold">Two corners, a clear <span class="text-brand-display">middle.</span></h2>
	</section>
</Story>
