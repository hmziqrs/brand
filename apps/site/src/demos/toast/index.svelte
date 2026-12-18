<script lang="ts">
	import Toaster from "@hmziqrs/brand-svelte/blocks/app/actions/toaster.svelte";
	import { notify } from "@hmziqrs/brand-svelte/blocks/app/actions/notify.js";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";

	const deleteFile = () =>
		notify.info("File moved to trash.", {
			action: { label: "Undo", onClick: () => notify.success("File restored.") },
		});
</script>

<div class="flex min-w-0 flex-col items-start gap-4">
	<Button variant="outline" onclick={deleteFile}>Delete file</Button>
	<Toaster />
</div>
