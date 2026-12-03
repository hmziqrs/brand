<script lang="ts">
	import { cn } from "$lib/utils.js";
	let { kicker, active }: { kicker: string; active?: boolean } = $props();
	const caps = "text-[11px] tracking-[0.08em] uppercase";
</script>

<p class="font-mono text-[11px] tracking-[0.14em] text-primary uppercase">{kicker}</p>
<span
	class={cn(
		"text-xs text-muted-foreground uppercase",
		active && "tracking-wide",
	)}
>
	Status
</span>
<small class={caps}>Caps</small>
