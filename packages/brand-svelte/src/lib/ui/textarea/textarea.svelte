<script lang="ts" module>
	import { type VariantProps, tv } from "tailwind-variants";

	export const textareaVariants = tv({
		base: "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-control border bg-transparent shadow-raised transition-[color,box-shadow] focus-visible:ring-3 aria-invalid:ring-3 flex field-sizing-content w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
		variants: {
			size: {
				sm: "min-h-12 px-2 py-1 text-sm",
				default: "min-h-16 px-3 py-2 text-base md:text-sm",
				lg: "min-h-20 px-4 py-3 text-lg md:text-base",
			},
		},
		defaultVariants: {
			size: "default",
		},
	});

	export type TextareaSize = VariantProps<typeof textareaVariants>["size"];
</script>

<script lang="ts">
	import { cn, type WithElementRef, type WithoutChildren } from "$brand/brand-utils.js";
	import type { HTMLTextareaAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		value = $bindable(),
		size = "default",
		class: className,
		"data-slot": dataSlot = "textarea",
		...restProps
	}: WithoutChildren<WithElementRef<HTMLTextareaAttributes>> & { size?: TextareaSize } = $props();
</script>

<textarea
	bind:this={ref}
	data-slot={dataSlot}
	data-size={size}
	class={cn(textareaVariants({ size }), className)}
	bind:value
	{...restProps}></textarea>
