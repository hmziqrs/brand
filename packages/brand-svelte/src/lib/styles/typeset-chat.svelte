<script lang="ts">
	import { Button } from '$brand/ui/button/index.js'
	import OutlineCard from '$brand/blocks/site/outline-card.svelte'

	let continued = $state(false)
</script>

<OutlineCard class="block static overflow-visible w-full border border-border bg-muted/30 p-4 text-base ring-0">
	<div class="typeset typeset-chat" data-testid="chat-content">
		<p data-testid="existing-block">
			Typeset uses forward-only spacing so streamed content can be appended without changing
			blocks already on screen.
		</p>
		{#if continued}
			<p>
				This paragraph arrived later, while the first paragraph kept the same computed
				presentation.
			</p>
		{/if}
	</div>
	<Button
		variant="outline"
		size="sm"
		class="mt-4"
		disabled={continued}
		onclick={() => (continued = true)}
	>
		{continued ? 'Response continued' : 'Continue response'}
	</Button>
</OutlineCard>
