<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import VerifyEmail from './verify-email.svelte'

	const { Story } = defineMeta({ id: 'app-auth', title: 'App/Authentication/Auth forms', component: VerifyEmail })
</script>

<script lang="ts">
	const email = 'maya@paperplane.app'
</script>

<Story name="Verify email" asChild>
	<form class="flex max-w-sm flex-col p-6" onsubmit={(event) => event.preventDefault()}>
		<VerifyEmail {email} resendAfter={30} continueHref="/app/overview" />
	</form>
</Story>

<Story name="Verify email, verifying" tags={['!dev', '!autodocs']} asChild>
	<form class="flex max-w-sm flex-col p-6" onsubmit={(event) => event.preventDefault()}>
		<VerifyEmail {email} status="verifying" />
	</form>
</Story>

<Story name="Verify email, wrong code" tags={['!dev', '!autodocs']} asChild>
	<form class="flex max-w-sm flex-col p-6" onsubmit={(event) => event.preventDefault()}>
		<VerifyEmail {email} result={{ message: "That code isn't right. Check it and try again." }} />
	</form>
</Story>

<Story name="Verify email, expired" tags={['!dev', '!autodocs']} asChild>
	<form class="flex max-w-sm flex-col p-6" onsubmit={(event) => event.preventDefault()}>
		<VerifyEmail {email} status="expired" />
	</form>
</Story>

<Story name="Verify email, verified" tags={['!dev', '!autodocs']} asChild>
	<form class="flex max-w-sm flex-col p-6" onsubmit={(event) => event.preventDefault()}>
		<VerifyEmail {email} status="verified" continueHref="/app/overview" />
	</form>
</Story>

<Story name="Verify email, mobile" tags={['!dev', '!autodocs']} parameters={{ viewport: { defaultViewport: 'phone360' } }} asChild>
	<form class="flex flex-col p-6" onsubmit={(event) => event.preventDefault()}>
		<VerifyEmail {email} resendAfter={30} continueHref="/app/overview" />
	</form>
</Story>
