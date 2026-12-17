<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import DocsPager from './docs-pager.svelte'

	const { Story } = defineMeta({ id: 'content-docs-pager', title: 'Components/Navigation/Docs pager', component: DocsPager })
</script>

<Story name="Default" asChild>
	<div class="max-w-[46rem] px-6">
		<DocsPager prev={{ title: "Introduction", href: "#" }} next={{ title: "Quick Start", href: "#" }} />
	</div>
</Story>
