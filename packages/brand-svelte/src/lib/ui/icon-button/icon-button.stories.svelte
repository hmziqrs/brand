<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Ellipsis from '@lucide/svelte/icons/ellipsis'
	import Trash2 from '@lucide/svelte/icons/trash-2'
	import IconButton from './icon-button.svelte'

	const { Story } = defineMeta({
		id: 'ui-base-icon-button',
		title: 'Primitives/Inputs & Controls/Icon button',
		component: IconButton,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<IconButton label="More actions"><Ellipsis class="lucide" /></IconButton>
</Story>

<Story name="Outline, small" tags={['!dev', '!autodocs']} asChild>
	<IconButton label="Delete" variant="outline" size="icon-sm"><Trash2 class="lucide" /></IconButton>
</Story>

<Story name="Ghost, extra small" tags={['!dev', '!autodocs']} asChild>
	<IconButton label="More actions" variant="ghost" size="icon-xs"><Ellipsis class="lucide" /></IconButton>
</Story>
