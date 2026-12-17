<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import AppPage from './app-page.svelte'

	const { Story } = defineMeta({
		id: 'app-shell',
		title: 'App/Navigation/App shell',
		component: AppPage,
		parameters: { layout: 'fullscreen' },
	})
</script>

<script lang="ts">
	import AppPageHeader from './app-page-header.svelte'
</script>

<Story name="Page" asChild>
	<div class="bg-background">
		<AppPage>
			<AppPageHeader title="Overview" description="What happened in the workspace lately." />
			<p class="mt-6 text-sm text-muted-foreground">The page's content starts under its header.</p>
		</AppPage>
	</div>
</Story>

<Story name="Page, narrow" tags={['!dev', '!autodocs']} asChild>
	<div class="bg-background">
		<AppPage width="narrow">
			<AppPageHeader title="Profile" description="Your name, email and time zone." />
			<p class="mt-6 text-sm text-muted-foreground">Forms sit in this column so lines stay readable.</p>
		</AppPage>
	</div>
</Story>
