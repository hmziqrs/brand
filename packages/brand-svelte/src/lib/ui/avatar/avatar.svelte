<script lang="ts" module>
	export type AvatarVariant = "default" | "primary" | "secondary" | "info" | "success" | "warning" | "error";

	const variantClass: Record<AvatarVariant, string> = {
		default: "",
		primary: "after:border-primary",
		secondary: "after:border-secondary",
		info: "after:border-info",
		success: "after:border-success",
		warning: "after:border-warning",
		error: "after:border-error",
	};
</script>

<script lang="ts">
	import { Avatar as AvatarPrimitive } from "bits-ui";
	import { cn } from "$brand/brand-utils.js";

	let {
		ref = $bindable(null),
		loadingStatus = $bindable("loading"),
		size = "default",
		variant = "default",
		class: className,
		...restProps
	}: AvatarPrimitive.RootProps & {
		size?: "default" | "sm" | "lg";
		variant?: AvatarVariant;
	} = $props();
</script>

<AvatarPrimitive.Root
	bind:ref
	bind:loadingStatus
	data-slot="avatar"
	data-size={size}
	class={cn(
		"size-8 rounded-full after:rounded-full data-[size=lg]:size-10 data-[size=sm]:size-6 group/avatar relative flex shrink-0 select-none after:absolute after:inset-0 after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten",
		variantClass[variant],
		className
	)}
	{...restProps}
/>
