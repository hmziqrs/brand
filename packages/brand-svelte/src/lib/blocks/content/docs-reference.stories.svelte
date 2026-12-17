<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import DocsReference from './docs-reference.svelte'

	const { Story } = defineMeta({ id: 'content-docs-reference', title: 'Sections/Docs pages/Docs reference', component: DocsReference, parameters: { layout: 'fullscreen' } })
</script>

<script lang="ts">
	import { claudeMultiDocs, gpuiQueryDocs } from './stories-data-docs.js'
</script>

<Story name="gpui-query" asChild>
	<DocsReference site={gpuiQueryDocs} prefix="gpui-query" />
</Story>

<Story name="claude-multi" tags={['!dev', '!autodocs']} asChild>
	<DocsReference site={claudeMultiDocs} prefix="claude-multi" />
</Story>
