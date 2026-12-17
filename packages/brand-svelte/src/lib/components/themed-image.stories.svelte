<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import ThemedImage from './themed-image.svelte'

	const { Story } = defineMeta({
		id: 'piece-themed-image',
		title: 'Components/Content & Docs/ThemedImage',
		component: ThemedImage,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<div class="w-full max-w-xl p-6">
		<ThemedImage image={{ src: './covers/example.svg', alt: 'Monochrome line art of a person working late at a laptop in a dark, minimal room', width: 1200, height: 675, lineArt: true }} class="h-auto w-full rounded-card" />
		<p class="mt-3 text-sm text-muted-foreground">Line art inverts in light mode and keeps its colors in dark mode.</p>
	</div>
</Story>
