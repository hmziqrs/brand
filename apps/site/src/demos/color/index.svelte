<script lang="ts">
	import paletteCss from "@hmziqrs/brand-core/palette.css?raw";
	import systemCss from "@hmziqrs/brand-core/system.css?raw";
	import { measure, type Pair } from "@hmziqrs/brand-core/color";

	const pairs: Pair[] = [
		{ group: "Colors", label: "Text on background", fg: "foreground", bg: "background", min: 4.5 },
		{ group: "Colors", label: "Text on primary", fg: "primary-foreground", bg: "primary", min: 4.5 },
		{ group: "Colors", label: "Text on secondary", fg: "secondary-foreground", bg: "secondary", min: 4.5 },
		{ group: "Colors", label: "Text on accent", fg: "accent-foreground", bg: "accent", min: 4.5 },
		{ group: "Colors", label: "Muted text on muted", fg: "muted-foreground", bg: "muted", min: 4.5 },
		{ group: "Colors", label: "Text on destructive", fg: "background", bg: "destructive", min: 4.5 },
	];
	const results = measure(`${paletteCss}\n${systemCss}`, pairs);
</script>

<div class="grid min-w-0 gap-3 sm:grid-cols-2">
	{#each results as result (result.label)}
		<div class="flex min-w-0 overflow-clip rounded-control border">
			<div
				class="flex w-20 shrink-0 items-center justify-center font-semibold"
				style:background-color={`var(--${result.bg})`}
				style:color={`var(--${result.fg})`}
			>
				Text
			</div>
			<div class="flex min-w-0 flex-col gap-1 p-3 text-sm">
				<p class="font-medium">{result.label}</p>
				<p class="text-muted-foreground tabular-nums">
					Light mode {result.ratio.light.toFixed(1)}:1, dark mode {result.ratio.dark.toFixed(1)}:1
				</p>
			</div>
		</div>
	{/each}
</div>
