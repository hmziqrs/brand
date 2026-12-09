<script lang="ts">
	import { changeSegments, type ChangeSegment } from '@hmziqrs/brand-core/changelog';
	import { cn } from '$brand/utils.js';

	let { text }: { text: string } = $props();
</script>

{#snippet words(list: ChangeSegment[])}{#each list as s, i (i)}{#if s.kind === 'code'}<code class={cn('rounded-control bg-muted px-2 py-1 font-mono text-[0.88em] text-foreground [font-variant-ligatures:none]', s.value.length <= 28 ? 'whitespace-nowrap' : 'break-words')}>{s.value}</code>{:else if s.kind === 'bold'}<strong class="font-medium text-foreground">{@render words(s.inner ?? [])}</strong>{:else if s.kind === 'link'}<a href={s.href} target={s.href?.startsWith('#') ? undefined : '_blank'} rel={s.href?.startsWith('#') ? undefined : 'noreferrer'} class="text-brand-ink underline decoration-brand-ink/45 underline-offset-3 hover:decoration-brand-ink">{@render words(changeSegments(s.value))}</a>{:else}{s.value}{/if}{/each}{/snippet}

{@render words(changeSegments(text))}
