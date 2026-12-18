<script lang="ts">
	import { Bubble, BubbleContent } from "@hmziqrs/brand-svelte/ui/bubble";
	import {
		Message,
		MessageContent,
		MessageFooter,
		MessageGroup,
		MessageHeader,
	} from "@hmziqrs/brand-svelte/ui/message";
</script>

<div class="flex w-full max-w-md min-w-0 flex-col gap-6">
	<MessageGroup>
		<Message>
			<MessageContent>
				<MessageHeader>Support</MessageHeader>
				<Bubble variant="secondary">
					<BubbleContent>Hi. What can we help with?</BubbleContent>
				</Bubble>
				<MessageFooter>Sent at 09:14</MessageFooter>
			</MessageContent>
		</Message>
		<Message align="end">
			<MessageContent>
				<Bubble>
					<BubbleContent>The export fails on large files.</BubbleContent>
				</Bubble>
			</MessageContent>
		</Message>
	</MessageGroup>
</div>
