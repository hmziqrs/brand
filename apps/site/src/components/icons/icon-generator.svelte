<script lang="ts">
  import Archive from "@lucide/svelte/icons/archive";
  import Check from "@lucide/svelte/icons/check";
  import Copy from "@lucide/svelte/icons/copy";
  import Download from "@lucide/svelte/icons/download";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import Upload from "@lucide/svelte/icons/upload";
  import { siDiscord, siGithub, siX } from "@hmziqrs/brand-core/brand-icons";
  import { hmziqSites } from "@hmziqrs/brand-core/presets/hmziq";
  import BrandIcon from "@hmziqrs/brand-svelte/components/brand-icon.svelte";
  import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";
  import { Button } from "@hmziqrs/brand-svelte/ui/button";
  import { Input } from "@hmziqrs/brand-svelte/ui/input";
  import { Label } from "@hmziqrs/brand-svelte/ui/label";
  import { Slider } from "@hmziqrs/brand-svelte/ui/slider";
  import { Textarea } from "@hmziqrs/brand-svelte/ui/textarea";
  import IconPreview from "#src/components/icons/icon-preview.svelte";
  import { downloadIconPack, downloadPng, downloadSvg, slugifyName } from "#src/lib/icon-generator/export.ts";
  import type { IconGeneratorLabels } from "#src/lib/icon-generator/labels.ts";
  import { buildStandaloneSvg } from "#src/lib/icon-generator/raster.ts";
  import { parseSvgArtwork } from "#src/lib/icon-generator/svg.ts";
  import {
    defaultIconConfig,
    type IconConfig,
    type IconPngSize,
    type IconShape,
    type IconSource,
    type IconSurface,
  } from "#src/lib/icon-generator/types.ts";

  interface Props {
    labels: IconGeneratorLabels;
  }

  let { labels }: Props = $props();

  const uid = $props.id();
  const previewSizes = [16, 24, 32, 48, 64] as const;
  const pngSizes: readonly IconPngSize[] = [128, 256, 512, 1024];
  const presetSites = hmziqSites;

  let config = $state<IconConfig>({ ...defaultIconConfig });
  let ground = $state<"dark" | "light" | "grid">("dark");
  let pngSize = $state<IconPngSize>(512);
  let copied = $state(false);
  let busyPack = $state(false);
  let busyPng = $state(false);
  let busySvg = $state(false);
  let exportFailed = $state(false);
  let fileInput: HTMLInputElement | undefined = $state();

  const svgValid = $derived(config.svgRaw.trim() === "" || parseSvgArtwork(config.svgRaw) !== null);
  const handleSlug = $derived(slugifyName(config.projectName || config.symbol));

  const sourceItems = $derived([
    { value: "monogram", label: labels.sourceMonogram },
    { value: "svg", label: labels.sourceSvg },
  ]);

  const shapeItems = $derived([
    { value: "circle", label: labels.shapeCircle },
    { value: "rounded", label: labels.shapeRounded },
    { value: "square", label: labels.shapeSquare },
  ]);

  const groundItems = $derived([
    { value: "dark", label: labels.groundDark },
    { value: "light", label: labels.groundLight },
    { value: "grid", label: labels.groundGrid },
  ]);

  const pngSizeItems = pngSizes.map((s) => ({ value: String(s), label: `${s} px` }));

  const surfaceOptions = $derived<{ value: IconSurface; label: string }[]>([
    { value: "light-tile", label: labels.surfaceLight },
    { value: "dark-tile", label: labels.surfaceDark },
    { value: "brand", label: labels.surfaceBrand },
    { value: "copper-sweep", label: labels.surfaceCopper },
    { value: "brushed-alloy", label: labels.surfaceAlloy },
    { value: "oxide-bloom", label: labels.surfaceOxide },
    { value: "carbon-twill", label: labels.surfaceCarbon },
  ]);

  const socialPlatforms = [
    { id: "github", name: "GitHub", icon: siGithub, prefix: "/" },
    { id: "x", name: "X", icon: siX, prefix: "@" },
    { id: "discord", name: "Discord", icon: siDiscord, prefix: "@" },
  ] as const;

  const isMaterialId = (value: string | null | undefined): value is IconSurface =>
    value === "copper-sweep" ||
    value === "brushed-alloy" ||
    value === "oxide-bloom" ||
    value === "carbon-twill";

  function applyPreset(site: (typeof presetSites)[number]): void {
    config = {
      ...config,
      source: "monogram",
      symbol: site.symbol,
      projectName: site.name,
      surface: isMaterialId(site.material) ? site.material : "light-tile",
    };
  }

  function resetAll(): void {
    config = { ...defaultIconConfig };
    ground = "dark";
    pngSize = 512;
  }

  async function onFileSelected(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const text = await file.text();
    config = { ...config, source: "svg", svgRaw: text };
    input.value = "";
  }

  async function runExport(work: () => Promise<void>): Promise<void> {
    exportFailed = false;
    try {
      await work();
    } catch {
      exportFailed = true;
    }
  }

  async function onDownloadSvg(): Promise<void> {
    busySvg = true;
    await runExport(() => downloadSvg(config));
    busySvg = false;
  }

  async function onDownloadPng(): Promise<void> {
    busyPng = true;
    await runExport(() => downloadPng(config, pngSize));
    busyPng = false;
  }

  function onCopySvg(): Promise<void> {
    return runExport(async () => {
      const svg = await buildStandaloneSvg(config, { size: 512 });
      await navigator.clipboard.writeText(svg);
      copied = true;
      setTimeout(() => {
        copied = false;
      }, 1800);
    });
  }

  async function onDownloadPack(): Promise<void> {
    busyPack = true;
    await runExport(() => downloadIconPack(config));
    busyPack = false;
  }
</script>

<div class="grid items-start gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
  <div class="flex min-w-0 flex-col gap-6 lg:sticky lg:top-24">
    <div class="overflow-hidden rounded-card bg-card ring-1 ring-foreground/10">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-foreground/10 p-4">
        <TabStrip
          variant="segmented"
          driver="pressed"
          label={labels.groundLabel}
          value={ground}
          items={groundItems}
          onValueChange={(v) => {
            if (v === "dark" || v === "light" || v === "grid") ground = v;
          }}
        />
        <Button type="button" variant="ghost" size="sm" onclick={resetAll}>
          <RotateCcw class="size-4" aria-hidden="true" />
          {labels.resetLabel}
        </Button>
      </div>

      <div
        class={`grid min-h-72 place-items-center p-8 ${
          ground === "dark"
            ? "dark bg-background"
            : ground === "light"
              ? "light bg-background"
              : "icon-grid-ground bg-background"
        }`}
      >
        <IconPreview {config} size={184} uid={`${uid}-hero`} />
      </div>

      <div class="border-t border-foreground/10 p-4">
        <p class="mb-3 text-xs font-medium text-muted-foreground">{labels.sizesLabel}</p>
        <div class="flex flex-wrap items-end justify-between gap-4">
          {#each previewSizes as px (px)}
            <div class="flex flex-col items-center gap-2">
              <IconPreview {config} size={px} uid={`${uid}-sz-${px}`} />
              <span class="font-mono text-xs text-muted-foreground">{px}</span>
            </div>
          {/each}
        </div>
      </div>
    </div>

    <div class="rounded-card bg-card p-6 ring-1 ring-foreground/10">
      <h2 class="text-sm font-medium text-foreground">{labels.socialPreviewTitle}</h2>
      <div class="mt-4 grid gap-3 sm:grid-cols-3">
        {#each socialPlatforms as platform (platform.id)}
          <div class="flex items-center gap-3 rounded-control border border-border p-3">
            <IconPreview {config} size={44} shapeOverride="circle" uid={`${uid}-soc-${platform.id}`} />
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1 text-sm font-medium text-foreground">
                <BrandIcon icon={platform.icon} size={14} class="shrink-0 text-muted-foreground" />
                <span class="truncate">{platform.name}</span>
              </div>
              <p class="truncate text-xs text-muted-foreground"><span dir="ltr">{platform.prefix}{handleSlug}</span></p>
            </div>
          </div>
        {/each}
      </div>

      <div class="mt-6 border-t border-foreground/10 pt-6">
        <h3 class="text-xs font-medium text-muted-foreground">{labels.shapesCompareTitle}</h3>
        <div class="mt-4 grid grid-cols-3 gap-4">
          {#each shapeItems as item (item.value)}
            <button
              type="button"
              aria-pressed={config.shape === item.value}
              onclick={() => {
                config = { ...config, shape: item.value as IconShape };
              }}
              class="flex flex-col items-center gap-3 rounded-control border border-border p-4 text-center transition-colors hover:border-foreground/30 aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"
            >
              <IconPreview
                {config}
                size={56}
                shapeOverride={item.value as IconShape}
                uid={`${uid}-cmp-${item.value}`}
              />
              <span class="text-xs font-medium text-foreground">{item.label}</span>
            </button>
          {/each}
        </div>
      </div>
    </div>
  </div>

  <div class="flex min-w-0 flex-col gap-6">
    <div class="flex flex-col gap-6 rounded-card bg-card p-6 ring-1 ring-foreground/10">
      <div>
        <p class="mb-3 text-xs font-medium text-muted-foreground">{labels.presetsLabel}</p>
        <div class="flex flex-wrap gap-2">
          {#each presetSites as preset (preset.id)}
            <Button
              type="button"
              size="sm"
              variant={config.source === "monogram" && config.symbol === preset.symbol ? "default" : "outline"}
              onclick={() => applyPreset(preset)}
            >
              <span dir="ltr">{preset.symbol}</span>
              <span class="text-xs opacity-75">{preset.name}</span>
            </Button>
          {/each}
        </div>
      </div>

      <div class="border-t border-foreground/10 pt-6">
        <p class="mb-3 text-xs font-medium text-muted-foreground">{labels.sourceLabel}</p>
        <TabStrip
          variant="segmented"
          driver="pressed"
          label={labels.sourceLabel}
          value={config.source}
          items={sourceItems}
          onValueChange={(v) => {
            if (v === "monogram" || v === "svg") config = { ...config, source: v as IconSource };
          }}
        />

        {#if config.source === "monogram"}
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div class="flex flex-col gap-2">
              <Label for={`${uid}-symbol`}>{labels.symbolLabel}</Label>
              <Input
                id={`${uid}-symbol`}
                value={config.symbol}
                maxlength={3}
                dir="ltr"
                oninput={(e) => {
                  const target = e.currentTarget as HTMLInputElement;
                  config = { ...config, symbol: target.value.slice(0, 3) };
                }}
              />
            </div>
            <div class="flex flex-col gap-2">
              <Label for={`${uid}-project`}>{labels.projectLabel}</Label>
              <Input
                id={`${uid}-project`}
                value={config.projectName}
                maxlength={32}
                oninput={(e) => {
                  const target = e.currentTarget as HTMLInputElement;
                  config = { ...config, projectName: target.value };
                }}
              />
            </div>
          </div>
        {:else}
          <div class="mt-4 flex flex-col gap-3">
            <div class="flex flex-wrap gap-2">
              <input
                bind:this={fileInput}
                type="file"
                accept=".svg,image/svg+xml"
                class="sr-only"
                onchange={onFileSelected}
              />
              <Button type="button" variant="outline" size="sm" onclick={() => fileInput?.click()}>
                <Upload class="size-4" aria-hidden="true" />
                {labels.svgUploadLabel}
              </Button>
              {#if config.svgRaw.trim() !== ""}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onclick={() => {
                    config = { ...config, svgRaw: "" };
                  }}
                >
                  {labels.svgClearLabel}
                </Button>
              {/if}
            </div>
            <Textarea
              rows={4}
              dir="ltr"
              class="font-mono text-xs"
              placeholder={labels.svgPastePlaceholder}
              value={config.svgRaw}
              oninput={(e) => {
                const target = e.currentTarget as HTMLTextAreaElement;
                config = { ...config, svgRaw: target.value };
              }}
            />
            {#if !svgValid}
              <p class="text-xs text-destructive">{labels.svgInvalidError}</p>
            {/if}
            <div class="flex flex-col gap-2">
              <div class="flex items-center justify-between text-xs text-muted-foreground">
                <span>{labels.svgScaleLabel}</span>
                <span class="font-mono">{Math.round(config.svgScale * 100)}%</span>
              </div>
              <Slider
                type="single"
                aria-label={labels.svgScaleLabel}
                min={35}
                max={85}
                step={1}
                value={Math.round(config.svgScale * 100)}
                onValueChange={(v) => {
                  const next = Array.isArray(v) ? (v[0] ?? 66) : v;
                  config = { ...config, svgScale: next / 100 };
                }}
              />
            </div>
          </div>
        {/if}
      </div>

      <div class="border-t border-foreground/10 pt-6">
        <p class="mb-3 text-xs font-medium text-muted-foreground">{labels.shapeLabel}</p>
        <TabStrip
          variant="segmented"
          driver="pressed"
          label={labels.shapeLabel}
          value={config.shape}
          items={shapeItems}
          onValueChange={(v) => {
            if (v === "circle" || v === "rounded" || v === "square") config = { ...config, shape: v };
          }}
        />
      </div>

      <div class="border-t border-foreground/10 pt-6">
        <p class="mb-3 text-xs font-medium text-muted-foreground">{labels.surfaceLabel}</p>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {#each surfaceOptions as opt (opt.value)}
            <button
              type="button"
              aria-pressed={config.surface === opt.value}
              onclick={() => {
                config = { ...config, surface: opt.value };
              }}
              class="flex items-center gap-3 rounded-control border border-border p-2 text-start text-xs font-medium text-foreground transition-colors hover:border-foreground/30 aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"
            >
              <IconPreview {config} size={28} surfaceOverride={opt.value} uid={`${uid}-surf-${opt.value}`} />
              <span class="truncate">{opt.label}</span>
            </button>
          {/each}
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-4 rounded-card bg-card p-6 ring-1 ring-foreground/10">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-sm font-medium text-foreground">{labels.exportTitle}</h2>
        <TabStrip
          variant="segmented"
          driver="pressed"
          label={labels.pngSizeLabel}
          value={String(pngSize)}
          items={pngSizeItems}
          onValueChange={(v) => {
            const parsed = Number(v);
            if (parsed === 128 || parsed === 256 || parsed === 512 || parsed === 1024) pngSize = parsed;
          }}
        />
      </div>

      <div class="flex flex-wrap gap-2">
        <Button type="button" variant="primary" disabled={busyPng} onclick={onDownloadPng}>
          <Download class="size-4" aria-hidden="true" />
          {labels.downloadPng} ({pngSize} px)
        </Button>
        <Button type="button" variant="outline" disabled={busySvg} onclick={onDownloadSvg}>
          <Download class="size-4" aria-hidden="true" />
          {labels.downloadSvg}
        </Button>
        <Button type="button" variant="outline" onclick={onCopySvg}>
          {#if copied}
            <Check class="size-4" aria-hidden="true" />
            {labels.copiedSvg}
          {:else}
            <Copy class="size-4" aria-hidden="true" />
            {labels.copySvg}
          {/if}
        </Button>
      </div>

      <div class="flex flex-col gap-2 border-t border-foreground/10 pt-4">
        <Button type="button" variant="outline" class="self-start" disabled={busyPack} onclick={onDownloadPack}>
          <Archive class="size-4" aria-hidden="true" />
          {busyPack ? labels.packBuilding : labels.downloadPack}
        </Button>
        <p class="text-xs text-muted-foreground">{labels.packContents}</p>
      </div>
      {#if exportFailed}<p role="alert" class="text-sm text-destructive">{labels.exportError}</p>{/if}
    </div>
  </div>
</div>

<style>
  .icon-grid-ground {
    background-image:
      linear-gradient(45deg, var(--border) 25%, transparent 25%),
      linear-gradient(-45deg, var(--border) 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, var(--border) 75%),
      linear-gradient(-45deg, transparent 75%, var(--border) 75%);
    background-size: 16px 16px;
    background-position:
      0 0,
      0 8px,
      8px -8px,
      -8px 0;
  }
</style>
