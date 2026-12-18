<script lang="ts">
	import { Input } from "@hmziqrs/brand-svelte/ui/input";
	import { Label } from "@hmziqrs/brand-svelte/ui/label";
</script>

<div class="flex w-full max-w-sm min-w-0 flex-col gap-2">
	<Label for="input-svelte">Project name</Label>
	<Input id="input-svelte" placeholder="Untitled project" />
</div>
