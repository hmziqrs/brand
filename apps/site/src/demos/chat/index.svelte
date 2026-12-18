<script lang="ts">
	import { Bubble, BubbleContent } from "@hmziqrs/brand-svelte/ui/bubble";
	import { Marker, MarkerContent } from "@hmziqrs/brand-svelte/ui/marker";
	import { Message, MessageContent } from "@hmziqrs/brand-svelte/ui/message";
</script>

<div class="flex w-full max-w-md min-w-0 flex-col gap-4">
	<Marker variant="separator">
		<MarkerContent>Today</MarkerContent>
	</Marker>
	<Message>
		<MessageContent>
			<Bubble variant="secondary">
				<BubbleContent>The build failed during dependency installation.</BubbleContent>
			</Bubble>
		</MessageContent>
	</Message>
	<Message align="end">
		<MessageContent>
			<Bubble>
				<BubbleContent>Try clearing the cache and running it again.</BubbleContent>
			</Bubble>
		</MessageContent>
	</Message>
</div>
