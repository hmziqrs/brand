<script lang="ts">
	import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@hmziqrs/brand-svelte/ui/input-otp";
</script>

<div class="flex min-w-0 flex-col gap-2">
	<p class="text-sm font-medium">Verification code</p>
	<InputOTP maxlength={6} size="sm" pattern="^[0-9]+$" aria-label="Verification code">
		{#snippet children({ cells })}
			<InputOTPGroup>
				{#each cells.slice(0, 3) as cell, index (index)}
					<InputOTPSlot {cell} />
				{/each}
			</InputOTPGroup>
			<InputOTPSeparator />
			<InputOTPGroup>
				{#each cells.slice(3) as cell, index (index)}
					<InputOTPSlot {cell} />
				{/each}
			</InputOTPGroup>
		{/snippet}
	</InputOTP>
</div>
