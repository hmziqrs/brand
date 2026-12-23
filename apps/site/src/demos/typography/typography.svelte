<script lang="ts">
	const families = [
		{
			name: "Sans",
			className: "font-sans",
			sample: "The quick brown fox jumps over the lazy dog.",
			sizes: ["text-title", "text-section", "text-lg", "text-body", "text-sm"],
		},
		{
			name: "Heading",
			className: "font-heading font-medium",
			sample: "Clear headings for every page.",
			sizes: ["text-title", "text-section", "text-lg"],
		},
		{
			name: "Mono",
			className: "font-mono",
			sample: "npm create astro@latest blog",
			sizes: ["text-body", "text-code", "text-xs"],
		},
	];
</script>

<div class="flex min-w-0 flex-col gap-8">
	{#each families as family (family.name)}
		<div class="flex min-w-0 flex-col">
			<p class="pb-2 text-sm font-medium">{family.name}</p>
			{#each family.sizes as size (size)}
				<div class="flex min-w-0 items-baseline gap-4 border-b py-3 last:border-b-0">
					<span class="w-20 shrink-0 font-mono text-xs text-muted-foreground">{size}</span>
					<p dir={family.name === "Mono" ? "ltr" : undefined} class="min-w-0 break-words {family.className} {size}">{family.sample}</p>
				</div>
			{/each}
		</div>
	{/each}
</div>
