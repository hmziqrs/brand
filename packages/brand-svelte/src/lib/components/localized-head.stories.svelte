<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import LocalizedHead from './localized-head.svelte'

	const { Story } = defineMeta({
		id: 'custom-localized-head',
		title: 'Components/Site setup/Localized head',
		component: LocalizedHead,
	})
</script>

<script lang="ts">
	import CodeBlock from './code-block.svelte'

	let links = $state('')

	function readLinks() {
		const elements = document.head.querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]')
		links = Array.from(elements, (link) => link.outerHTML).join('\n')
	}
</script>

<Story name="Default" asChild>
	<LocalizedHead path="/pricing" url="https://brand.example" />
	<div {@attach readLinks}>
		<CodeBlock lang="text" label="Canonical and alternate links" code={links} />
	</div>
</Story>
