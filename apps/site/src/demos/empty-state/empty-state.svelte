<script lang="ts">
	import { EmptyState } from "@hmziqrs/brand-svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<EmptyState title="No projects yet" description="Create a project to see it here." size="section">
	{#snippet actions()}<Button variant="outline" size="sm">Create project</Button>{/snippet}
</EmptyState>
