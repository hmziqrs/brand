<script lang="ts">
	import Check from "@lucide/svelte/icons/check";
	import FileText from "@lucide/svelte/icons/file-text";
	import { Marker, MarkerContent, MarkerIcon } from "$brand/ui/marker/index.js";

	let { scenario }: { scenario: "button" | "status" } = $props();
</script>

<div class="w-full min-w-sm max-w-md">
	{#if scenario === "button"}
		<Marker>
			{#snippet child({ props })}
				<button type="button" {...props}>
					<MarkerIcon>
						<Check class="lucide" />
					</MarkerIcon>
					<MarkerContent>Mark as resolved</MarkerContent>
				</button>
			{/snippet}
		</Marker>
	{:else}
		<Marker role="status">
			<MarkerIcon>
				<FileText class="lucide" />
			</MarkerIcon>
			<MarkerContent>Reading project files</MarkerContent>
		</Marker>
	{/if}
</div>
