<script lang="ts">
	import {
		Attachment,
		AttachmentAction,
		AttachmentActions,
		AttachmentContent,
		AttachmentDescription,
		AttachmentMedia,
		AttachmentTitle,
		AttachmentTrigger,
	} from "$brand/ui/attachment/index.js";
	import Check from "@lucide/svelte/icons/check";
	import FileText from "@lucide/svelte/icons/file-text";
	import X from "@lucide/svelte/icons/x";

	let { scene }: { scene: "action" | "trigger" } = $props();
</script>

<div class="w-full min-w-sm max-w-md">
	{#if scene === "action"}
		<Attachment>
			<AttachmentMedia>
				<FileText class="lucide" />
			</AttachmentMedia>
			<AttachmentContent>
				<AttachmentTitle>sales-dashboard.pdf</AttachmentTitle>
				<AttachmentDescription>PDF · 2.4 MB</AttachmentDescription>
			</AttachmentContent>
			<AttachmentActions>
				<AttachmentAction aria-label="Remove sales-dashboard.pdf">
					<X class="lucide" />
				</AttachmentAction>
			</AttachmentActions>
		</Attachment>
	{:else}
		<Attachment>
			<AttachmentMedia>
				<Check class="lucide" />
			</AttachmentMedia>
			<AttachmentContent>
				<AttachmentTitle>handoff.md</AttachmentTitle>
				<AttachmentDescription>Markdown · 8 KB</AttachmentDescription>
			</AttachmentContent>
			<AttachmentActions>
				<AttachmentAction aria-label="Remove handoff.md">
					<X class="lucide" />
				</AttachmentAction>
			</AttachmentActions>
			<AttachmentTrigger aria-label="Open handoff.md" />
		</Attachment>
	{/if}
</div>
