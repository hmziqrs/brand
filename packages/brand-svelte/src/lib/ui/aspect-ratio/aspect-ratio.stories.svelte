<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import AspectRatio from './aspect-ratio.svelte'

	const { Story } = defineMeta({
		id: 'ui-base-aspectratio',
		title: 'Primitives/Cards & Surfaces/Aspect ratio',
		component: AspectRatio,
		parameters: { layout: 'centered' },
	})
</script>

{#snippet photo()}
	<img
		src="https://images.unsplash.com/photo-1576075796033-848c2a5f3696?w=800&dpr=2&q=80"
		alt="Shot by Alvaro Pinot"
		class="absolute inset-0 size-full rounded-control object-cover"
	/>
{/snippet}

<Story name="Default" asChild>
	<div class="w-1/2">
		<AspectRatio ratio={16 / 9} class="bg-muted">
			{@render photo()}
		</AspectRatio>
	</div>
</Story>

<Story name="Square" tags={['!dev', '!autodocs']} asChild>
	<div class="w-1/2">
		<AspectRatio ratio={1} class="bg-muted">
			{@render photo()}
		</AspectRatio>
	</div>
</Story>

<Story name="Landscape" tags={['!dev', '!autodocs']} asChild>
	<div class="w-1/2">
		<AspectRatio ratio={4 / 3} class="bg-muted">
			{@render photo()}
		</AspectRatio>
	</div>
</Story>

<Story name="Cinemascope" tags={['!dev', '!autodocs']} asChild>
	<div class="w-1/2">
		<AspectRatio ratio={2.35 / 1} class="bg-muted">
			{@render photo()}
		</AspectRatio>
	</div>
</Story>
