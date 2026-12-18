<script lang="ts">
	import { ToggleGroup, ToggleGroupItem } from "@hmziqrs/brand-svelte/ui/toggle-group";

	let align = $state("left");
	let styles = $state<string[]>(["bold"]);
</script>

<div class="flex flex-col items-start gap-4">
	<ToggleGroup type="single" bind:value={align} aria-label="Text alignment">
		<ToggleGroupItem value="left">Left</ToggleGroupItem>
		<ToggleGroupItem value="center">Center</ToggleGroupItem>
		<ToggleGroupItem value="right">Right</ToggleGroupItem>
	</ToggleGroup>
	<ToggleGroup type="multiple" bind:value={styles} aria-label="Text style">
		<ToggleGroupItem value="bold">Bold</ToggleGroupItem>
		<ToggleGroupItem value="italic">Italic</ToggleGroupItem>
		<ToggleGroupItem value="underline">Underline</ToggleGroupItem>
	</ToggleGroup>
</div>
