<script lang="ts">
	import Banner from "@hmziqrs/brand-svelte/components/banner.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<div class="flex w-full min-w-0 flex-col gap-4">
	<Banner announcement={{ text: "Version 2 is out. Read what changed", href: "/docs/" }} />
	<Banner title="Recurring invoices" description="Set a custom schedule for each client." dismissible>
		{#snippet actions()}
			<Button size="sm" variant="outline">Learn more</Button>
		{/snippet}
	</Banner>
</div>
