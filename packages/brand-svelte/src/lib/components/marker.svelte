<script lang="ts">
	import { cn, styleText } from "$brand/utils.js";

	let {
		/** Fill the ring for on, open, done or selected. */
		filled = false,
		class: className,
		style,
		...rest
	}: { filled?: boolean; class?: string; style?: Record<string, string> } & Record<string, unknown> = $props();
</script>

<i data-slot="marker" aria-hidden="true" class={cn("inline-block size-2.25 shrink-0 rounded-full border-[1.75px] border-current", filled && "bg-current", className)} style={styleText(style)} {...rest} ></i>
