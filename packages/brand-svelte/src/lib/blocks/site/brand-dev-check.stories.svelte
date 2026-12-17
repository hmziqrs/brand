<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import BrandDevCheck from './brand-dev-check.svelte'

	const { Story } = defineMeta({
		id: 'piece-brand-dev-check',
		title: 'Components/Site setup/Brand dev check',
		component: BrandDevCheck,
		parameters: { layout: 'padded' },
	})
</script>

<script lang="ts">
	const dev = import.meta.env.DEV
</script>

<Story name="Default" asChild>
	<div class="flex max-w-xl flex-col gap-4">
		<BrandDevCheck />
		<p class="text-sm text-muted-foreground">BrandDevCheck renders nothing. In dev builds it reads the page once after mount and logs a [brand] warning in the browser console for each house rule the page breaks. Production builds skip the check.</p>
		<p class="text-sm">{dev ? 'This is a dev build, so the check ran. Open the console to read its warnings.' : 'This is a production build, so the check did not run.'}</p>
		<div class="flex flex-col gap-2 rounded-card border bg-card p-6">
			<h1 class="font-medium">First page title</h1>
			<h1 class="font-medium">Second page title</h1>
			<p class="text-sm text-muted-foreground">Two h1 headings break the one-title rule, so a dev build logs: More than one h1 on the page (2).</p>
		</div>
	</div>
</Story>
