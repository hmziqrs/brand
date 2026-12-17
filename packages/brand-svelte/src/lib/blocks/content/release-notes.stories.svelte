<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import ReleaseNotes from './release-notes.svelte'

	const { Story } = defineMeta({ id: 'content-changelog-release-notes', title: 'Components/Blog & Changelog/Release notes', component: ReleaseNotes })
</script>

<script lang="ts">
	import { releases } from './stories-data.js'
	import { multiReleases } from './stories-data-changelog.js'
</script>

<Story name="Grouped" asChild>
	<div class="max-w-[52rem] px-6">
		<ReleaseNotes release={releases[2]} />
	</div>
</Story>

<Story name="Tagged" tags={['!dev', '!autodocs']} asChild>
	<div class="px-6">
		<ReleaseNotes release={releases[2]} variant="tagged" />
	</div>
</Story>

<Story name="Columns" tags={['!dev', '!autodocs']} asChild>
	<div class="px-6">
		<ReleaseNotes release={releases[2]} variant="columns" />
	</div>
</Story>

<Story name="Tabs" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-[52rem] px-6">
		<ReleaseNotes release={releases[2]} variant="tabs" />
	</div>
</Story>

<Story name="Summary" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-[52rem] px-6">
		<ReleaseNotes release={releases[1]} variant="summary" />
	</div>
</Story>

<Story name="Rich changes" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-[52rem] px-6">
		<ReleaseNotes release={multiReleases[0]} />
	</div>
</Story>
