<script lang="ts">
	import { PinInput as InputOTPPrimitive } from "bits-ui";
	import { cn } from "$brand/brand-utils.js";

	let {
		ref = $bindable(null),
		cell,
		class: className,
		...restProps
	}: InputOTPPrimitive.CellProps = $props();
</script>

<InputOTPPrimitive.Cell
	{cell}
	bind:ref
	data-slot="input-otp-slot"
	class={cn(
		"dark:bg-input/30 border-input data-[active=true]:border-ring data-[active=true]:ring-ring/50 data-[active=true]:aria-invalid:ring-destructive/20 dark:data-[active=true]:aria-invalid:ring-destructive/40 aria-invalid:border-destructive data-[active=true]:aria-invalid:border-destructive group-has-[[data-slot=input-otp][data-size=sm]]/input-otp:size-8 group-has-[[data-slot=input-otp][data-size=sm]]/input-otp:text-xs group-has-[[data-slot=input-otp][data-size=default]]/input-otp:size-9 group-has-[[data-slot=input-otp][data-size=default]]/input-otp:text-sm group-has-[[data-slot=input-otp][data-size=lg]]/input-otp:size-11 group-has-[[data-slot=input-otp][data-size=lg]]/input-otp:text-base border-y border-e shadow-raised transition-all outline-none first:rounded-s-control first:border-s last:rounded-e-control data-[active=true]:ring-3 relative flex items-center justify-center data-[active=true]:z-10",
		className
	)}
	{...restProps}
>
	{cell.char}
	{#if cell.hasFakeCaret}
		<div
			class="pointer-events-none absolute inset-0 flex items-center justify-center"
		>
			<div class="animate-caret-blink bg-foreground h-4 w-px duration-1000"></div>
		</div>
	{/if}
</InputOTPPrimitive.Cell>
