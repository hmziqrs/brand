<script lang="ts" module>
	import { tv, type VariantProps } from "tailwind-variants";

	export const progressIndicatorVariants = tv({
		base: "h-full transition-all",
		variants: {
			variant: {
				default: "bg-primary",
				primary: "bg-primary",
				secondary: "bg-secondary",
				info: "bg-info",
				success: "bg-success",
				warning: "bg-warning",
				error: "bg-destructive",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	});

	export type ProgressVariant = VariantProps<typeof progressIndicatorVariants>["variant"];
</script>

<script lang="ts">
	import { Progress as ProgressPrimitive } from "bits-ui";
	import { setContext } from "svelte";
	import { cn } from "$brand/brand-utils.js";
	import type { Snippet } from "svelte";

	let {
		ref = $bindable(null),
		class: className,
		max = 100,
		value,
		variant = "default",
		children,
		...restProps
	}: ProgressPrimitive.RootProps & { children?: Snippet; variant?: ProgressVariant } = $props();

	let labelId = $state<string>();
	setContext("progress-root", { setLabelId: (id: string) => (labelId = id) });
</script>

<ProgressPrimitive.Root
	bind:ref
	data-slot="progress"
	data-variant={variant}
	class={cn("flex flex-wrap gap-3", className)}
	{value}
	{max}
	aria-labelledby={labelId}
	{...restProps}
>
	{@render children?.()}
	<div data-slot="progress-track" class="relative flex h-2 w-full items-center overflow-x-hidden rounded-full bg-muted">
		<div data-slot="progress-indicator" class={progressIndicatorVariants({ variant })} style="width: {(100 * (value ?? 0)) / (max ?? 1)}%"></div>
	</div>
</ProgressPrimitive.Root>
