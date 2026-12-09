<script lang="ts">
	import { Checkbox } from "$brand/ui/checkbox/index.js";
	import { cn } from "$brand/utils.js";
	import type { SelectAllCheckboxProps } from "@hmziqrs/brand-core/props";
	import type { ComponentProps } from "svelte";

	let {
		checked = false,
		indeterminate = false,
		onCheckedChange,
		label = "Select all rows on this page",
		class: className,
		...rest
	}: SelectAllCheckboxProps & Omit<ComponentProps<typeof Checkbox>, keyof SelectAllCheckboxProps | "onCheckedChange" | "class"> & {
		onCheckedChange: (checked: boolean) => void;
		class?: string;
	} = $props();
</script>

<span class="relative inline-flex align-middle">
	<Checkbox
		data-slot="select-all-checkbox"
		{checked}
		{indeterminate}
		onCheckedChange={(next) => onCheckedChange(next)}
		aria-label={label}
		class={cn("bg-background dark:bg-background transition-colors data-indeterminate:border-primary data-indeterminate:bg-primary", className)}
		{...rest}
	/>
</span>
