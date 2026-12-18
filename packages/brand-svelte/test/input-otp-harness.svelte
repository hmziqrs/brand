<script lang="ts">
	import { InputOTP, InputOTPGroup, InputOTPSlot } from "$brand/ui/input-otp/index.js";

	let { pattern, onValueChange, onComplete }: { pattern: string; onValueChange: () => void; onComplete: () => void } = $props();
</script>

<InputOTP maxlength={6} {pattern} aria-label="One-time password" {onValueChange} {onComplete}>
	{#snippet children({ cells })}
		<InputOTPGroup>
			{#each cells as cell, index (index)}
				<InputOTPSlot {cell} />
			{/each}
		</InputOTPGroup>
	{/snippet}
</InputOTP>
