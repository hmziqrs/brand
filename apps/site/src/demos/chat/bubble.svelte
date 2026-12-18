<script lang="ts">
	import { Bubble, BubbleContent } from "@hmziqrs/brand-svelte/ui/bubble";
</script>

<div class="flex w-full max-w-md min-w-0 flex-col gap-3">
	<Bubble align="end">
		<BubbleContent>Can you check the failing test?</BubbleContent>
	</Bubble>
	<Bubble variant="secondary">
		<BubbleContent>The test passes now. I fixed the date parser.</BubbleContent>
	</Bubble>
	<Bubble variant="muted">
		<BubbleContent>This run used cached dependencies.</BubbleContent>
	</Bubble>
	<Bubble variant="outline">
		<BubbleContent>Here is the command output you asked for.</BubbleContent>
	</Bubble>
</div>
