import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

import {
  digest,
  faststarted,
  fileEntry,
  flag,
  inputs,
  rendererVersions,
  root,
  sha256,
  writeManifest,
} from "./manifest.ts";
import { rspackOverride } from "./rspack.ts";

const entryPoint = join(root, "assets/video/source/src/index.ts");
const exportsDir = join(root, "assets/video/exports");
const fps = 30;
const settings = {
  fps,
  width: 1920,
  height: 1080,
  codec: "h264",
  crf: 16,
  x264Preset: "slow",
  colorSpace: "bt709",
  compositions: {} as Record<string, { durationInFrames: number; fps: number; width: number; height: number }>,
};

const serveUrl = await bundle({ entryPoint, rspack: true, rspackOverride, onProgress: () => {} });
const files = [];

if (flag("still")) {
  const out = flag("out");
  if (typeof out !== "string" || !out.trim()) {
    throw new Error(
      "--still needs --out <file>: a thumbnail is filled in per video and goes where you send it — exports/ holds only what the manifest records",
    );
  }
  const composition = await selectComposition({ serveUrl, id: "thumbnail", inputProps: {} });
  const inputProps = {
    ...composition.defaultProps,
    ...(flag("title") ? { title: flag("title") } : {}),
  };
  const { buffer, contentType } = await renderStill({ composition, serveUrl, imageFormat: "png", inputProps });
  if (!buffer) throw new Error(`renderStill produced no buffer for ${out}`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buffer);
  console.log(`rendered ${out} (${buffer.length} bytes, ${contentType})`);
} else {
  const compositions = ["intro", "outro"];
  const wanted = (flag("only") ? [flag("only")] : compositions) as string[];
  for (const id of wanted) {
    if (!compositions.includes(id)) throw new Error(`No composition ${id}. Known: ${compositions.join(", ")}`);
  }
  mkdirSync(exportsDir, { recursive: true });
  let last;
  try {
    last = JSON.parse(readFileSync(join(exportsDir, "manifest.json"), "utf8"));
  } catch {
    last = undefined;
  }
  const keepUnchanged = (id: string, out: string) => {
    const entry = last?.files?.find((file: { path: string }) => file.path === `${id}.mp4`);
    const recorded = last?.settings?.compositions?.[id];
    if (!entry || !recorded || !existsSync(out) || sha256(readFileSync(out)) !== entry.sha256) {
      throw new Error(
        `${id}.mp4 was neither rendered this run nor unchanged since the last manifest — run a full bun run render:video`,
      );
    }
    settings.compositions[id] = recorded;
    files.push(entry);
    console.log(`kept ${id}.mp4 from the last manifest (${entry.bytes} bytes)`);
  };
  for (const id of compositions) {
    const out = join(exportsDir, `${id}.mp4`);
    if (!wanted.includes(id)) {
      keepUnchanged(id, out);
      continue;
    }
    const composition = await selectComposition({ serveUrl, id });
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      crf: 16,
      x264Preset: "slow",
      colorSpace: "bt709",
      outputLocation: out,
    });
    const bytes = readFileSync(out);
    if (!faststarted(bytes))
      throw new Error(`${id}.mp4 is not faststart (moov after mdat) — not fit for YouTube upload`);
    settings.compositions[id] = {
      durationInFrames: composition.durationInFrames,
      fps: composition.fps,
      width: composition.width,
      height: composition.height,
    };
    files.push(
      fileEntry(`${id}.mp4`, bytes, {
        width: composition.width,
        height: composition.height,
        duration: composition.durationInFrames / composition.fps,
        fps: composition.fps,
        codec: "h264 / MP4",
      }),
    );
    console.log(
      `rendered ${id}.mp4 (${bytes.length} bytes, ${(composition.durationInFrames / composition.fps).toFixed(2)}s)`,
    );
  }

  const inputList = inputs();
  writeManifest(exportsDir, {
    target: "video",
    command: "bun run render:video",
    digest: digest(inputList, settings),
    renderers: rendererVersions,
    settings,
    inputs: inputList,
    files,
  });
  console.log(`wrote ${join(exportsDir, "manifest.json")}`);
}
