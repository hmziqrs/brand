<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Container from './container.svelte'

	const { Story } = defineMeta({
		id: 'piece-container',
		title: 'Sections/Layout/Container',
		component: Container,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<div class="py-12">
		<Container>
			<div class="rounded-card border bg-card p-6">
				<p class="font-medium">Default width</p>
				<p class="mt-2 text-sm text-muted-foreground">Container centers the page column and adds the side gutter. Pick narrow, default or wide.</p>
			</div>
		</Container>
	</div>
</Story>
