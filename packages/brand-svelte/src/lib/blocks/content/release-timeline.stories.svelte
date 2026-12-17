<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import ReleaseTimeline from './release-timeline.svelte'

	const { Story } = defineMeta({ id: 'content-changelog-release-timeline', title: 'Components/Blog & Changelog/Release timeline', component: ReleaseTimeline })
</script>

<script lang="ts">
	import { releases } from './stories-data.js'
</script>

<Story name="Default" asChild>
	<div class="max-w-[52rem] px-6">
		<ReleaseTimeline releases={releases} skip={1} />
	</div>
</Story>

<Story name="Rail" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-[52rem] px-6">
		<ReleaseTimeline releases={releases} rail latest={releases[0].v} />
	</div>
</Story>
