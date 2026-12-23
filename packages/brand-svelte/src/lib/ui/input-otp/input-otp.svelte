<script lang="ts" module>
	export type InputOtpSize = "sm" | "default" | "lg";
</script>

<script lang="ts">
	import { PinInput as InputOTPPrimitive } from "bits-ui";
	import { cn } from "$brand/brand-utils.js";

	let {
		ref = $bindable(null),
		class: className,
		value = $bindable(""),
		size = "default",
		...restProps
	}: Omit<InputOTPPrimitive.RootProps, "size"> & { size?: InputOtpSize } = $props();
</script>

<InputOTPPrimitive.Root
	bind:ref
	bind:value
	data-slot="input-otp"
	data-size={size}
	dir="ltr"
	spellcheck={false}
	class={cn(
		"cn-input-otp group/input-otp flex items-center has-disabled:opacity-50",
		"disabled:cursor-not-allowed",
		className
	)}
	{...restProps}
/>
