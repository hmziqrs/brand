<script lang="ts">
	import EmptyState from "@hmziqrs/brand-svelte/blocks/site/empty-state.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<EmptyState title="No projects yet" description="Create a project to see it here.">
	{#snippet actions()}<Button variant="outline" size="sm">Create project</Button>{/snippet}
</EmptyState>

<EmptyState size="inline" title="No related posts yet." />
