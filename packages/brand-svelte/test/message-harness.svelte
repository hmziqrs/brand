<script lang="ts">
	import Copy from "@lucide/svelte/icons/copy";
	import RefreshCcw from "@lucide/svelte/icons/refresh-ccw";
	import { Bubble, BubbleContent } from "$brand/ui/bubble/index.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Message, MessageContent, MessageFooter } from "$brand/ui/message/index.js";

	let { variant }: { variant: "copy" | "retry" } = $props();
</script>

<div class="w-full min-w-sm max-w-md">
	<Message>
		<MessageContent>
			{#if variant === "copy"}
				<Bubble variant="secondary">
					<BubbleContent>Copy this message.</BubbleContent>
				</Bubble>
				<MessageFooter>
					<Button variant="ghost" size="icon-xs" aria-label="Copy message">
						<Copy class="lucide" />
					</Button>
				</MessageFooter>
			{:else}
				<Bubble variant="destructive">
					<BubbleContent>Failed to send.</BubbleContent>
				</Bubble>
				<MessageFooter>
					<Button variant="ghost" size="icon-xs" aria-label="Retry message">
						<RefreshCcw class="lucide" />
					</Button>
				</MessageFooter>
			{/if}
		</MessageContent>
	</Message>
</div>
