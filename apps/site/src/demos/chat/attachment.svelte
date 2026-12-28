<script lang="ts">
	import {
		Attachment,
		AttachmentAction,
		AttachmentActions,
		AttachmentContent,
		AttachmentDescription,
		AttachmentMedia,
		AttachmentTitle,
		type AttachmentState,
	} from "@hmziqrs/brand-svelte/ui/attachment";
	import X from "@lucide/svelte/icons/x";

	let files = $state<{ id: string; kind: string; name: string; description: string; state: AttachmentState }[]>([
		{ id: "report", kind: "PDF", name: "sales-report.pdf", description: "PDF · 2.4 MB", state: "done" },
		{ id: "screenshot", kind: "PNG", name: "checkout-error.png", description: "Upload failed. Try again.", state: "error" },
	]);
</script>

<div class="flex w-full max-w-md min-w-0 flex-col gap-3">
	{#each files as file (file.id)}
		<Attachment state={file.state}>
			<AttachmentMedia>{file.kind}</AttachmentMedia>
			<AttachmentContent>
				<AttachmentTitle>{file.name}</AttachmentTitle>
				<AttachmentDescription>{file.description}</AttachmentDescription>
			</AttachmentContent>
			<AttachmentActions>
				<AttachmentAction
					aria-label={`Remove ${file.name}`}
					onclick={() => (files = files.filter((item) => item.id !== file.id))}
				>
					<X />
				</AttachmentAction>
			</AttachmentActions>
		</Attachment>
	{/each}
</div>
