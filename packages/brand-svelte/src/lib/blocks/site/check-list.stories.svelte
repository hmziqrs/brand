<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import CheckList from './check-list.svelte'

	const { Story } = defineMeta({ id: 'content-check-list', title: 'Components/Content & Docs/Check list', component: CheckList })
</script>

<Story name="Default" asChild>
	<CheckList items={['Unlimited projects', 'Priority support', 'Audit log']} />
</Story>
