<script lang="ts">
	import { cn } from "$brand/utils.js";
	import Search from "@lucide/svelte/icons/search";
	import * as InputGroup from "$brand/ui/input-group/index.js";
	import type { SearchBoxProps } from "@hmziqrs/brand-core/props";

	let {
		label,
		value = $bindable(""),
		name,
		onChange,
		class: className,
	}: SearchBoxProps & { onChange: (value: string) => void; class?: string } = $props();
</script>

<InputGroup.Root class={cn("h-10 w-full max-w-[26rem] shadow-none dark:bg-transparent", className)}>
	<InputGroup.Addon>
		<Search class="lucide" />
	</InputGroup.Addon>
	<InputGroup.Input type="search" aria-label={label} placeholder={label} {name} {value} oninput={(e: Event) => onChange((e.currentTarget as HTMLInputElement).value)} />
</InputGroup.Root>
