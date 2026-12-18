<script lang="ts" module>
	import { type VariantProps, tv } from "tailwind-variants";

	export const checkboxVariants = tv({
		base: "border-input dark:bg-input/30 aria-invalid:aria-checked:border-primary aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 flex items-center justify-center rounded-[25%] border shadow-raised transition-shadow group-has-disabled/field:opacity-50 focus-visible:ring-3 aria-invalid:ring-3 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input group-has-[:focus-visible]/field-label:data-checked:border-primary peer relative shrink-0 outline-none after:absolute after:-inset-x-3 after:-inset-y-2 disabled:cursor-not-allowed disabled:opacity-50",
		variants: {
			size: {
				sm: "size-3",
				default: "size-4",
				lg: "size-5",
			},
			variant: {
				default: "data-checked:bg-foreground data-checked:border-foreground data-checked:text-background focus-visible:border-ring focus-visible:ring-ring/50",
				primary: "data-checked:bg-primary data-checked:border-primary dark:data-checked:bg-primary data-checked:text-primary-foreground focus-visible:border-ring focus-visible:ring-ring/50",
				secondary: "data-checked:bg-secondary data-checked:border-secondary data-checked:text-secondary-foreground focus-visible:border-secondary focus-visible:ring-secondary/50",
				info: "data-checked:bg-info data-checked:border-info data-checked:text-background focus-visible:border-info focus-visible:ring-info/50",
				success: "data-checked:bg-success data-checked:border-success data-checked:text-background focus-visible:border-success focus-visible:ring-success/50",
				warning: "data-checked:bg-warning data-checked:border-warning data-checked:text-background focus-visible:border-warning focus-visible:ring-warning/50",
				error: "data-checked:bg-destructive data-checked:border-destructive data-checked:text-background focus-visible:border-destructive focus-visible:ring-destructive/50",
			},
		},
		defaultVariants: {
			size: "default",
			variant: "primary",
		},
	});

	export type CheckboxSize = VariantProps<typeof checkboxVariants>["size"];
	export type CheckboxVariant = VariantProps<typeof checkboxVariants>["variant"];
</script>

<script lang="ts">
	import { Checkbox as CheckboxPrimitive } from "bits-ui";
	import CheckIcon from '@lucide/svelte/icons/check';
	import MinusIcon from '@lucide/svelte/icons/minus';
	import { cn, type WithoutChildrenOrChild } from "$brand/brand-utils.js";

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		indeterminate = $bindable(false),
		size = "default",
		variant = "primary",
		class: className,
		...restProps
	}: WithoutChildrenOrChild<CheckboxPrimitive.RootProps> & { size?: CheckboxSize; variant?: CheckboxVariant } = $props();
</script>

<CheckboxPrimitive.Root
	bind:ref
	data-slot="checkbox"
	data-size={size}
	data-variant={variant}
	class={cn(checkboxVariants({ size, variant }), className)}
	bind:checked
	bind:indeterminate
	{...restProps}
>
	{#snippet children({ checked, indeterminate })}
		<div
			data-slot="checkbox-indicator"
			class="[&>svg]:size-4 grid place-content-center text-current transition-none"
		>
			{#if checked}
				<CheckIcon class="lucide" />
			{:else if indeterminate}
				<MinusIcon class="lucide" />
			{/if}
		</div>
	{/snippet}
</CheckboxPrimitive.Root>
