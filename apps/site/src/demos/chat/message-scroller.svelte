<script lang="ts">
	import { Bubble, BubbleContent } from "@hmziqrs/brand-svelte/ui/bubble";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import { Message, MessageContent } from "@hmziqrs/brand-svelte/ui/message";
	import {
		MessageScroller,
		MessageScrollerButton,
		MessageScrollerProvider,
		MessageScrollerContent,
		MessageScrollerItem,
		MessageScrollerViewport,
	} from "@hmziqrs/brand-svelte/ui/message-scroller";

	type Entry = { id: string; role: "user" | "assistant"; text: string };

	let entries = $state<Entry[]>([
		{ id: "m1", role: "user", text: "Can you review the onboarding numbers?" },
		{ id: "m2", role: "assistant", text: "Most people drop off between creating a workspace and inviting a teammate." },
		{ id: "m3", role: "user", text: "Which group should I compare first?" },
		{ id: "m4", role: "assistant", text: "Start with people who skipped the invite step and came back within a day." },
	]);

	function addMessage() {
		const role = entries.length % 2 === 0 ? "user" : "assistant";
		const text = role === "user" ? "Send me the numbers for last week." : "Here they are. Signups rose by 12 percent.";
		entries = [...entries, { id: `m${entries.length + 1}`, role, text }];
	}
</script>

<div class="flex w-full max-w-md min-w-0 flex-col gap-3">
	<div class="relative h-72 min-w-0 overflow-hidden rounded-control border">
		<MessageScrollerProvider autoScroll>
		<MessageScroller>
			<MessageScrollerViewport class="h-full">
				<MessageScrollerContent class="p-4">
					{#each entries as entry (entry.id)}
						<MessageScrollerItem messageId={entry.id}>
							<Message align={entry.role === "user" ? "end" : "start"}>
								<MessageContent>
									<Bubble variant={entry.role === "user" ? "default" : "secondary"}>
										<BubbleContent>{entry.text}</BubbleContent>
									</Bubble>
								</MessageContent>
							</Message>
						</MessageScrollerItem>
					{/each}
				</MessageScrollerContent>
			</MessageScrollerViewport>
			<MessageScrollerButton />
		</MessageScroller>
		</MessageScrollerProvider>
	</div>
	<div>
		<Button size="sm" variant="outline" onclick={addMessage}>Add message</Button>
	</div>
</div>
