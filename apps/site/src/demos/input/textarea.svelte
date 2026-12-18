<script lang="ts">
	import { Label } from "@hmziqrs/brand-svelte/ui/label";
	import { Textarea } from "@hmziqrs/brand-svelte/ui/textarea";
</script>

<div class="flex w-full max-w-sm min-w-0 flex-col gap-2">
	<Label for="textarea-svelte">Description</Label>
	<Textarea id="textarea-svelte" placeholder="What is this project for?" />
</div>
