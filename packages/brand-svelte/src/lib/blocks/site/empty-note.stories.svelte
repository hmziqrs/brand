<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import EmptyNote from './empty-note.svelte'

	const { Story } = defineMeta({ id: 'content-empty-note', title: 'Components/Content & Docs/Empty note', component: EmptyNote })
</script>

<Story name="Default" asChild>
	<EmptyNote>Nothing matches that yet. Try a shorter word.</EmptyNote>
</Story>
