<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Checks from './checks.svelte'

	const { Story } = defineMeta({ id: 'content-checks', title: 'Components/Content & Docs/Checks', component: Checks })
</script>

<script lang="ts">
	import { installChecks } from './stories-data.js'
</script>

<Story name="Default" asChild>
	<div class="px-6">
		<Checks items={installChecks} />
	</div>
</Story>
