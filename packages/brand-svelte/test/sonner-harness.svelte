<script lang="ts">
	import { toast } from "svelte-sonner";
	import { Button } from "$brand/ui/button/index.js";
	import { Toaster } from "$brand/ui/sonner/index.js";

	const showToast = () => {
		toast("Event has been created", {
			description: new Date().toLocaleString(),
			action: { label: "Undo", onClick: () => {} },
		});
	};
</script>

<div class="flex min-h-96 items-center justify-center space-x-2">
	<Button onclick={showToast}>Show Toast</Button>
	<Toaster position="bottom-right" />
</div>
