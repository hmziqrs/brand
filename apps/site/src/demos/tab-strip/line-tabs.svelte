<script lang="ts">
	import { LineTabs } from "@hmziqrs/brand-svelte";
</script>

{#snippet overview()}
	<div class="flex flex-col gap-2 text-sm text-muted-foreground">
		<p>The project is live. The last deploy finished without errors.</p>
	</div>
{/snippet}

{#snippet activity()}
	<div class="flex flex-col gap-2 text-sm text-muted-foreground">
		<p>Four changes were made this week.</p>
	</div>
{/snippet}

{#snippet settings()}
	<div class="flex flex-col gap-2 text-sm text-muted-foreground">
		<p>Project name, domain and billing contact.</p>
	</div>
{/snippet}

<LineTabs
	label="Project"
	tabs={[
		{ value: "overview", label: "Overview", content: overview },
		{ value: "activity", label: "Activity", count: 4, content: activity },
		{ value: "settings", label: "Settings", content: settings },
	]}
/>
