<script lang="ts">
	import FieldRow from "@hmziqrs/brand-svelte/blocks/app/settings/field-row.svelte";
	import { Input } from "@hmziqrs/brand-svelte/ui/input";
</script>

<div class="flex w-full max-w-sm flex-col gap-6">
	<FieldRow>
		{#snippet label()}Name{/snippet}
		{#snippet description()}Shown next to anything you change.{/snippet}
		{#snippet control({ id, describedBy })}
			<Input {id} name="name" value="Maya Fernandes" aria-describedby={describedBy} />
		{/snippet}
	</FieldRow>
	<p class="text-sm text-muted-foreground">Error state</p>
	<FieldRow>
		{#snippet label()}Company{/snippet}
		{#snippet error()}Enter a company name.{/snippet}
		{#snippet control({ id, describedBy })}
			<Input {id} name="company" value="" aria-invalid={true} aria-describedby={describedBy} />
		{/snippet}
	</FieldRow>
</div>
