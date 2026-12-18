<script lang="ts" module>
	import { type VariantProps, tv } from "tailwind-variants";

	export const labelVariants = tv({
		base: "gap-2 leading-none font-medium group-data-[disabled=true]:opacity-50 peer-disabled:opacity-50 flex items-center select-none group-data-[disabled=true]:pointer-events-none peer-disabled:cursor-not-allowed",
		variants: {
			size: {
				sm: "text-xs",
				default: "text-sm",
				lg: "text-base",
			},
		},
		defaultVariants: {
			size: "default",
		},
	});

	export type LabelSize = VariantProps<typeof labelVariants>["size"];
</script>

<script lang="ts">
	import { Label as LabelPrimitive } from "bits-ui";
	import { cn } from "$brand/brand-utils.js";

	let {
		ref = $bindable(null),
		size = "default",
		class: className,
		...restProps
	}: LabelPrimitive.RootProps & { size?: LabelSize } = $props();
</script>

<LabelPrimitive.Root
	bind:ref
	data-slot="label"
	data-size={size}
	class={cn(labelVariants({ size }), className)}
	{...restProps}
/>
