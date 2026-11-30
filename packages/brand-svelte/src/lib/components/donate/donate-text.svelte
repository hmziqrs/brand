<!--
  Text that decodes into its new value: on a change, letters cycle through
  random characters and settle left to right. Screen readers get the real
  text at once. Instant for reduced motion.
-->
<script lang="ts">
	let { text, class: className }: { text: string; class?: string } = $props();

	const POOL = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
	// svelte-ignore state_referenced_locally
	let shown = $state(text);
	// svelte-ignore state_referenced_locally
	let last = text;

	$effect(() => {
		const to = text;
		if (to === last) return;
		const from = last;
		last = to;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			shown = to;
			return;
		}
		const length = Math.max(from.length, to.length);
		const span = Math.min(650, 260 + length * 9);
		const start = performance.now();
		let frame = requestAnimationFrame(function tick(now) {
			const p = Math.min(1, (now - start) / span);
			let out = "";
			for (let i = 0; i < length; i++) {
				const settle = i / length;
				const ch = to[i];
				if (p >= settle * 0.75 + 0.25) out += ch ?? "";
				else if (ch === " " || (ch === undefined && p > settle)) out += ch ?? "";
				else out += POOL[(Math.random() * POOL.length) | 0];
			}
			shown = out;
			if (p < 1) frame = requestAnimationFrame(tick);
			else shown = to;
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<span class={className}><span class="sr-only">{text}</span><span aria-hidden="true">{shown}</span></span>
