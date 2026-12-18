<script lang="ts" module>
	import { type VariantProps, tv } from "tailwind-variants";

	export const sliderRangeVariants = tv({
		base: "absolute select-none data-horizontal:h-full data-vertical:w-full",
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

	export const sliderThumbVariants = tv({
		base: "block shrink-0 size-4 rounded-full border bg-background shadow-raised transition-[color,box-shadow] hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden select-none disabled:pointer-events-none disabled:opacity-50",
		variants: {
			variant: {
				default: "border-primary ring-ring/50",
				primary: "border-primary ring-primary/50",
				secondary: "border-secondary ring-secondary/50",
				info: "border-info ring-info/50",
				success: "border-success ring-success/50",
				warning: "border-warning ring-warning/50",
				error: "border-destructive ring-destructive/50",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	});

	export type SliderVariant = VariantProps<typeof sliderThumbVariants>["variant"];
</script>

<script lang="ts">
	import { Slider as SliderPrimitive } from "bits-ui";
	import { cn, type WithoutChildrenOrChild } from "$brand/brand-utils.js";
	import { trackDirection } from "$brand/direction.svelte.js";
	import { pageStep } from "@hmziqrs/brand-core/interactive";

	let {
		ref = $bindable(null),
		value = $bindable(),
		orientation = "horizontal",
		variant = "default",
		min = 0,
		max = 100,
		step = 1,
		largeStep = 10,
		dir: dirProp = undefined,
		class: className,
		"aria-label": ariaLabel = undefined,
		"aria-labelledby": ariaLabelledby = undefined,
		...restProps
	}: WithoutChildrenOrChild<SliderPrimitive.RootProps> & { variant?: SliderVariant; largeStep?: number } = $props();

	const direction = trackDirection(() => dirProp, () => ref);

	const onThumbKeydown = (event: KeyboardEvent, index: number) => {
		if (event.key !== "PageUp" && event.key !== "PageDown") return;
		if (restProps.disabled) return;
		event.preventDefault();
		const sign = event.key === "PageUp" ? 1 : -1;
		const range = { min, max, step: typeof step === "number" ? step : 1, largeStep };
		value = Array.isArray(value)
			? value.map((current, i) => (i === index ? pageStep(current, range, sign) : current))
			: pageStep(value ?? min, range, sign);
	};
</script>

<SliderPrimitive.Root
	bind:ref
	bind:value={value as never}
	data-slot="slider"
	data-variant={variant}
	{orientation}
	{min}
	{max}
	{step}
	dir={direction.current}
	class={cn(
		"data-vertical:min-h-40 relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:w-auto data-vertical:flex-col",
		className
	)}
	{...restProps}
>
	{#snippet children({ thumbItems })}
		<span
			data-slot="slider-track"
			data-orientation={orientation}
			class={cn(
				"bg-muted rounded-full data-horizontal:h-2 data-horizontal:w-full data-vertical:h-full data-vertical:w-2 relative grow overflow-hidden data-horizontal:w-full data-vertical:h-full"
			)}
		>
			<SliderPrimitive.Range
				data-slot="slider-range"
				class={sliderRangeVariants({ variant })}
			/>
		</span>
		{#each thumbItems as thumb (thumb.index)}
			<SliderPrimitive.Thumb
				data-slot="slider-thumb"
				index={thumb.index}
				onkeydown={(event: KeyboardEvent) => onThumbKeydown(event, thumb.index)}
				aria-label={ariaLabel}
				aria-labelledby={ariaLabelledby}
				class={sliderThumbVariants({ variant })}
			/>
		{/each}
	{/snippet}
</SliderPrimitive.Root>
