<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import AuthDivider from './auth-divider.svelte'

	const { Story } = defineMeta({ id: 'app-auth', title: 'App/Authentication/Auth forms', component: AuthDivider })
</script>

<Story name="Auth divider" asChild>
	<div class="flex max-w-sm flex-col p-6">
		<AuthDivider />
	</div>
</Story>

<Story name="Auth divider, custom label" tags={['!dev', '!autodocs']} asChild>
	<div class="flex max-w-sm flex-col p-6">
		<AuthDivider label="ou" />
	</div>
</Story>
