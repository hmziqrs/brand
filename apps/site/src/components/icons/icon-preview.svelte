<script lang="ts">
  import { shaderPosters } from "@hmziqrs/brand-core/shaders/posters";
  import { buildIconSvg } from "#src/lib/icon-generator/svg.ts";
  import {
    isMaterialSurface,
    type IconConfig,
    type IconShape,
    type IconSurface,
  } from "#src/lib/icon-generator/types.ts";

  interface Props {
    config: IconConfig;
    size: number;
    shapeOverride?: IconShape;
    surfaceOverride?: IconSurface;
    scaleOverride?: number;
    uid: string;
    class?: string;
  }

  let {
    config,
    size,
    shapeOverride,
    surfaceOverride,
    scaleOverride,
    uid,
    class: className = "",
  }: Props = $props();

  const effectiveSurface = $derived(surfaceOverride ?? config.surface);
  const textureSrc = $derived(
    isMaterialSurface(effectiveSurface)
      ? size <= 128
        ? (shaderPosters[effectiveSurface]?.small ?? shaderPosters[effectiveSurface]?.src)
        : shaderPosters[effectiveSurface]?.src
      : undefined,
  );
  const svgMarkup = $derived(
    buildIconSvg(config, {
      size: Math.max(size, 64),
      textureDataUri: textureSrc,
      shapeOverride,
      surfaceOverride,
      scaleOverride,
      uid,
    }),
  );
</script>

<span
  dir="ltr"
  aria-hidden="true"
  class={`inline-block shrink-0 leading-none [&_svg]:block [&_svg]:size-full ${className}`}
  style={`width:${size}px;height:${size}px;`}
>
  {@html svgMarkup}
</span>
