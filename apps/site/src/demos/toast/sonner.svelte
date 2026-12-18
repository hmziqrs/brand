<script lang="ts">
	import { notify } from "@hmziqrs/brand-svelte";
	import { Toaster } from "@hmziqrs/brand-svelte/ui/sonner";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";

	const show = () => {
		notify.info("Upload started.");
		notify.success("Upload finished.");
		notify.success("Invite sent.");
	};
</script>

<div class="flex min-w-0 flex-col items-start gap-4">
	<Button onclick={show}>Show three messages</Button>
	<Toaster />
</div>
