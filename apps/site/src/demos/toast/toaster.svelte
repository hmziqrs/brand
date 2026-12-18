<script lang="ts">
	import { Toaster, notify } from "@hmziqrs/brand-svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<div class="flex min-w-0 flex-col items-start gap-4">
	<Button onclick={() => notify.success("Changes saved.")}>Save changes</Button>
	<Toaster />
</div>
