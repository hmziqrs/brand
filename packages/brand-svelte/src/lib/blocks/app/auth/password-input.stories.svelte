<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import PasswordInput from './password-input.svelte'

	const { Story } = defineMeta({ id: 'app-auth', title: 'App/Authentication/Auth forms', component: PasswordInput })
</script>

<Story name="Password input" asChild>
	<form class="flex max-w-sm flex-col gap-2 p-6" onsubmit={(event) => event.preventDefault()}>
		<label class="text-sm font-medium" for="pw">Password</label>
		<PasswordInput id="pw" name="password" autocomplete="current-password" />
	</form>
</Story>

<Story
	name="Password input, shown" tags={['!dev', '!autodocs']}
	asChild
	play={({ canvasElement }) => {
		const toggle = canvasElement.querySelector('button[aria-label="Show password"]')
		if (toggle instanceof HTMLButtonElement) toggle.click()
	}}
>
	<form class="flex max-w-sm flex-col gap-2 p-6" onsubmit={(event) => event.preventDefault()}>
		<label class="text-sm font-medium" for="pw-shown">Password</label>
		<PasswordInput id="pw-shown" name="password" autocomplete="current-password" value="correct horse" />
	</form>
</Story>
