<script lang="ts">
	import { Bubble, BubbleContent } from "$brand/ui/bubble/index.js";
	import { Button } from "$brand/ui/button/index.js";
	import { Message, MessageContent } from "$brand/ui/message/index.js";
	import {
		MessageScroller,
		MessageScrollerButton,
		MessageScrollerContent,
		MessageScrollerItem,
		MessageScrollerProvider,
		MessageScrollerViewport,
	} from "$brand/ui/message-scroller/index.js";
	import StoryJumpControls from "$brand/ui/message-scroller/story-jump-controls.svelte";
	import StoryRestorePosition from "$brand/ui/message-scroller/story-restore-position.svelte";

	type TranscriptMessage = { id: string; role: "user" | "assistant"; content: string };

	let { variant }: { variant: "jump" | "history" } = $props();

	const transcript: TranscriptMessage[] = [
		{ id: "m1", role: "user", content: "Can you review the activation dip after workspace creation?" },
		{
			id: "m2",
			role: "assistant",
			content: "The sharpest drop is between creating the workspace and inviting the first teammate.",
		},
		{ id: "m3", role: "user", content: "What should I compare before we change the onboarding flow?" },
		{
			id: "m4",
			role: "assistant",
			content: "Compare template users, blank workspace users, and people who skip invites but return within 24 hours.",
		},
		{ id: "m5", role: "user", content: "Can you turn that into an experiment?" },
		{
			id: "m6",
			role: "assistant",
			content: "Create a variant that shows a short checklist after workspace creation, then measure first invite completion and 24-hour return rate.",
		},
	];

	const earlier: TranscriptMessage[] = [
		{ id: "h1", role: "user", content: "Did the deploy include billing changes?" },
		{ id: "h2", role: "assistant", content: "No. The app deploy only changed the export queue worker." },
	];

	let historyMessages = $state<TranscriptMessage[]>(transcript.slice(2));
	let restoreMessageId = $state<string | null>(null);

	function loadHistory() {
		restoreMessageId = historyMessages[0]?.id ?? null;
		historyMessages = [...earlier, ...historyMessages];
	}
</script>

{#snippet transcriptBody(messages: TranscriptMessage[])}
	<MessageScroller>
		<MessageScrollerViewport>
			<MessageScrollerContent>
				{#each messages as message (message.id)}
					{@const isUser = message.role === "user"}
					<MessageScrollerItem messageId={message.id} scrollAnchor={isUser}>
						<Message align={isUser ? "end" : "start"}>
							<MessageContent>
								<Bubble variant={isUser ? "default" : "secondary"}>
									<BubbleContent>{message.content}</BubbleContent>
								</Bubble>
							</MessageContent>
						</Message>
					</MessageScrollerItem>
				{/each}
			</MessageScrollerContent>
		</MessageScrollerViewport>
		<MessageScrollerButton />
	</MessageScroller>
{/snippet}

{#if variant === "jump"}
	<div class="h-96 w-full min-w-sm max-w-lg rounded-control border">
		<MessageScrollerProvider>
			<div class="flex size-full min-h-0 flex-col overflow-hidden">
				<StoryJumpControls />
				<div class="min-h-0 flex-1 overflow-hidden">
					{@render transcriptBody(transcript)}
				</div>
			</div>
		</MessageScrollerProvider>
	</div>
{:else}
	<div class="h-96 w-full min-w-sm max-w-lg rounded-control border">
		<MessageScrollerProvider defaultScrollPosition="start">
			<div class="flex size-full min-h-0 flex-col overflow-hidden">
				<div class="shrink-0 border-t p-2">
					<Button size="sm" onclick={loadHistory}>Load History</Button>
				</div>
				<div class="min-h-0 flex-1 overflow-hidden">
					<div class="size-full min-h-0 overflow-hidden">
						{@render transcriptBody(historyMessages)}
						<StoryRestorePosition messageId={restoreMessageId} onrestored={() => (restoreMessageId = null)} />
					</div>
				</div>
			</div>
		</MessageScrollerProvider>
	</div>
{/if}
