<script lang="ts">
	import { monotonePath, niceTicks } from "@hmziqrs/brand-core/charts";

	const months = [
		{ month: "January", desktop: 186, mobile: 80 },
		{ month: "February", desktop: 305, mobile: 200 },
		{ month: "March", desktop: 237, mobile: 120 },
		{ month: "April", desktop: 73, mobile: 190 },
		{ month: "May", desktop: 209, mobile: 130 },
		{ month: "June", desktop: 214, mobile: 140 },
	];

	type Pt = { x: number; y: number };
	type Hover = { i: number; x: number; y: number; w: number };

	const W = 640;
	const H = 360;
	const mX = 12;
	const mTop = 12;
	const plotW = W - mX * 2;
	const plotH = H - mTop - 30;
	const baseY = mTop + plotH;
	const band = W / months.length;
	const barGap = 4;
	const barW = (band * 0.8 - barGap) / 2;
	const xAt = (i: number) => mX + i * (plotW / (months.length - 1));

	const stackTicks = niceTicks(0, 505, 5);
	const valueTicks = niceTicks(0, 305, 5);
	const yStack = (v: number) => mTop + plotH * (1 - v / stackTicks[stackTicks.length - 1]);
	const yValue = (v: number) => mTop + plotH * (1 - v / valueTicks[valueTicks.length - 1]);

	const toPts = (vals: number[], yAt: (v: number) => number): Pt[] => vals.map((v, i) => ({ x: xAt(i), y: yAt(v) }));
	const areaOf = (pts: Pt[]) => `${monotonePath(pts)}L${pts[pts.length - 1].x},${baseY}L${pts[0].x},${baseY}Z`;

	const mobileStack = toPts(months.map((m) => m.mobile), yStack);
	const desktopStack = toPts(months.map((m) => m.desktop + m.mobile), yStack);
	const desktopValue = toPts(months.map((m) => m.desktop), yValue);
	const mobileValue = toPts(months.map((m) => m.mobile), yValue);

	const areaMobile = areaOf(mobileStack);
	const areaDesktop = areaOf(desktopStack);
	const strokeMobile = monotonePath(mobileStack);
	const strokeDesktop = monotonePath(desktopStack);
	const lineDesktop = monotonePath(desktopValue);
	const lineMobile = monotonePath(mobileValue);

	function barPath(x: number, y: number, w: number, h: number, r: number) {
		const rr = Math.min(r, w / 2, h);
		return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
	}

	function at(e: PointerEvent, banded: boolean): Hover {
		const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const x = e.clientX - rect.left;
		const vx = (x * W) / rect.width;
		const raw = banded
			? Math.floor((vx / W) * months.length)
			: Math.round(((vx - mX) / plotW) * (months.length - 1));
		return { i: Math.min(months.length - 1, Math.max(0, raw)), x, y: e.clientY - rect.top, w: rect.width };
	}

	let hover = $state<{ area: Hover | null; bar: Hover | null; line: Hover | null }>({ area: null, bar: null, line: null });
</script>

{#snippet legend()}
	<span class="flex gap-3 text-muted-foreground">
		<span class="inline-flex items-center gap-2"><i aria-hidden="true" class="h-2 w-2 rounded-full" style="background: var(--color-desktop)"></i>Desktop</span>
		<span class="inline-flex items-center gap-2"><i aria-hidden="true" class="h-2 w-2 rounded-full" style="background: var(--color-mobile)"></i>Mobile</span>
	</span>
{/snippet}

{#snippet row(color: string, label: string, value: number, dashed = false)}
	<div class="flex w-full gap-2 {dashed ? 'items-stretch' : 'items-center'}">
		{#if dashed}
			<div class="my-1 w-0 shrink-0 border-[1.5px] border-dashed bg-transparent" style="border-color: {color}"></div>
		{:else}
			<div class="h-3 w-3 shrink-0 rounded-[20%]" style="background: {color}"></div>
		{/if}
		<div class="flex flex-1 items-center justify-between leading-none">
			<span class="text-muted-foreground">{label}</span>
			<span class="font-mono font-medium text-foreground tabular-nums">{value.toLocaleString()}</span>
		</div>
	</div>
{/snippet}

{#snippet tooltip(pt: Hover, label: string | null, rows: import("svelte").Snippet)}
	<div
		class="pointer-events-none absolute grid min-w-32 items-start gap-2 rounded-overlay border border-border/50 bg-background px-3 py-2 text-xs shadow-overlay"
		style="left: {Math.min(Math.max(pt.x + 14, 4), Math.max(4, pt.w - 168))}px; top: {Math.min(Math.max(pt.y - 28, 4), 120)}px;"
	>
		{#if label}<div class="font-medium">{label}</div>{/if}
		<div class="grid gap-2">{@render rows()}</div>
	</div>
{/snippet}

<div class="flex min-w-0 flex-col gap-12">
	<figure class="flex min-w-0 flex-col gap-3" style="--color-desktop: var(--chart-1); --color-mobile: var(--chart-2)">
		<figcaption class="flex flex-wrap items-center justify-between gap-2 text-xs">
			<span class="font-medium">Stacked area</span>
			{@render legend()}
		</figcaption>
		<div
			class="relative flex aspect-video w-full justify-center text-xs"
			role="img"
			aria-label="Desktop and mobile visitors, January through June, stacked"
			onpointermove={(e) => (hover.area = at(e, false))}
			onpointerleave={() => (hover.area = null)}
		>
			<svg viewBox="0 0 {W} {H}" class="h-full w-full" aria-hidden="true">
				{#each stackTicks as t (t)}<line x1={mX} x2={W - mX} y1={yStack(t)} y2={yStack(t)} stroke="var(--border)" stroke-opacity="0.5"></line>{/each}
				{#each months as m, i (m.month)}<text x={xAt(i)} y={baseY + 22} text-anchor="middle" font-size="12" fill="var(--muted-foreground)">{m.month.slice(0, 3)}</text>{/each}
				<path d={areaMobile} fill="var(--color-mobile)" fill-opacity="0.4"></path>
				<path d={areaDesktop} fill="var(--color-desktop)" fill-opacity="0.4"></path>
				<path d={strokeMobile} fill="none" stroke="var(--color-mobile)"></path>
				<path d={strokeDesktop} fill="none" stroke="var(--color-desktop)"></path>
			</svg>
			{#if hover.area}
				{const point = $derived(months[hover.area.i])}
				{#snippet rows()}
					{@render row("var(--color-mobile)", "Mobile", point.mobile)}
					{@render row("var(--color-desktop)", "Desktop", point.desktop)}
				{/snippet}
				{@render tooltip(hover.area, point.month, rows)}
			{/if}
		</div>
	</figure>

	<figure class="flex min-w-0 flex-col gap-3" style="--color-desktop: var(--chart-1); --color-mobile: var(--chart-2)">
		<figcaption class="flex flex-wrap items-center justify-between gap-2 text-xs">
			<span class="font-medium">Stacked bar</span>
			{@render legend()}
		</figcaption>
		<div
			class="relative flex aspect-video w-full justify-center text-xs"
			role="img"
			aria-label="Desktop and mobile visitors, January through June"
			onpointermove={(e) => (hover.bar = at(e, true))}
			onpointerleave={() => (hover.bar = null)}
		>
			<svg viewBox="0 0 {W} {H}" class="h-full w-full" aria-hidden="true">
				{#each valueTicks as t (t)}<line x1={0} x2={W} y1={yValue(t)} y2={yValue(t)} stroke="var(--border)" stroke-opacity="0.5"></line>{/each}
				{#each months as m, i (m.month)}<text x={(i + 0.5) * band} y={baseY + 24} text-anchor="middle" font-size="12" fill="var(--muted-foreground)">{m.month.slice(0, 3)}</text>{/each}
				{#each months as m, i (m.month)}
					<path d={barPath(i * band + band * 0.1, yValue(m.desktop), barW, baseY - yValue(m.desktop), 4)} fill="var(--color-desktop)"></path>
					<path d={barPath(i * band + band * 0.9 - barW, yValue(m.mobile), barW, baseY - yValue(m.mobile), 4)} fill="var(--color-mobile)"></path>
				{/each}
			</svg>
			{#if hover.bar}
				{const point = $derived(months[hover.bar.i])}
				{#snippet rows()}
					{@render row("var(--color-desktop)", "Desktop", point.desktop, true)}
					{@render row("var(--color-mobile)", "Mobile", point.mobile, true)}
				{/snippet}
				{@render tooltip(hover.bar, point.month, rows)}
			{/if}
		</div>
	</figure>

	<figure class="flex min-w-0 flex-col gap-3" style="--color-desktop: var(--chart-1); --color-mobile: var(--chart-2)">
		<figcaption class="flex flex-wrap items-center justify-between gap-2 text-xs">
			<span class="font-medium">Line</span>
			{@render legend()}
		</figcaption>
		<div
			class="relative flex aspect-video w-full justify-center text-xs"
			role="img"
			aria-label="Desktop and mobile visitors, January through June"
			onpointermove={(e) => (hover.line = at(e, false))}
			onpointerleave={() => (hover.line = null)}
		>
			<svg viewBox="0 0 {W} {H}" class="h-full w-full" aria-hidden="true">
				{#each valueTicks as t (t)}<line x1={mX} x2={W - mX} y1={yValue(t)} y2={yValue(t)} stroke="var(--border)" stroke-opacity="0.5"></line>{/each}
				{#each months as m, i (m.month)}<text x={xAt(i)} y={baseY + 22} text-anchor="middle" font-size="12" fill="var(--muted-foreground)">{m.month.slice(0, 3)}</text>{/each}
				<path d={lineDesktop} fill="none" stroke="var(--color-desktop)" stroke-width="2"></path>
				<path d={lineMobile} fill="none" stroke="var(--color-mobile)" stroke-width="2"></path>
			</svg>
			{#if hover.line}
				{const point = $derived(months[hover.line.i])}
				{#snippet rows()}
					{@render row("var(--color-desktop)", "Desktop", point.desktop)}
					{@render row("var(--color-mobile)", "Mobile", point.mobile)}
				{/snippet}
				{@render tooltip(hover.line, null, rows)}
			{/if}
		</div>
	</figure>
</div>
