<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import SearchBox from './search-box.svelte'

	const { Story } = defineMeta({ id: 'content-search-box', title: 'Components/Navigation/Search box', component: SearchBox })
</script>

<script lang="ts">
	let value = $state('')
</script>

<Story name="Default" asChild>
	<SearchBox label="Search the docs" bind:value onChange={(v) => (value = v)} />
</Story>
