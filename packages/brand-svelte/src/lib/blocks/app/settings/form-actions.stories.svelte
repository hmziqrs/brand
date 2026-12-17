<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import FormActions from './form-actions.svelte'

	const { Story } = defineMeta({ id: 'app-settings', title: 'App/Settings/Settings forms', component: FormActions })
</script>

<script lang="ts">
	import { Button } from '$brand/ui/button/index.js'
</script>

{#snippet cancelButton(disabled: boolean)}
	<Button type="reset" variant="outline" {disabled}>Cancel</Button>
{/snippet}

<Story name="Form actions" asChild>
	<div class="max-w-2xl rounded-card border border-border bg-background">
		<FormActions dirty={false} pending={false} />
	</div>
</Story>

<Story name="Form actions, dirty" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-2xl rounded-card border border-border bg-background">
		<FormActions dirty={true} pending={false} cancel={cancelButton} />
	</div>
</Story>

<Story name="Form actions, saving" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-2xl rounded-card border border-border bg-background">
		<FormActions dirty={true} pending={true} cancel={cancelButton} />
	</div>
</Story>

<Story name="Form actions, saved" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-2xl rounded-card border border-border bg-background">
		<FormActions dirty={false} pending={false} saved={true} />
	</div>
</Story>

<Story name="Form actions, error" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-2xl rounded-card border border-border bg-background">
		<FormActions
			dirty={true}
			pending={false}
			cancel={cancelButton}
			error="We couldn't save your changes. Try again."
		/>
	</div>
</Story>
