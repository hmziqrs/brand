<script lang="ts">
	import Notice from "@hmziqrs/brand-svelte/components/notice.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<div class="flex w-full min-w-0 flex-col gap-4">
	<Notice tone="warning" title="Your trial ends on Friday">
		Add a payment method to keep your projects.
		{#snippet actions()}
			<Button size="sm" variant="outline">Add payment method</Button>
		{/snippet}
	</Notice>
</div>
