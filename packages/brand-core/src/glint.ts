import { ingotTone } from "./logo.ts";

export const glintSparks: readonly Record<string, string>[] = [
  { left: "4%", top: "-22%", "--spark-size": "0.3em", "--spark-wait": "0s" },
  { left: "27%", top: "88%", "--spark-size": "0.2em", "--spark-wait": "0.5s" },
  { left: "43%", top: "-30%", "--spark-size": "0.24em", "--spark-wait": "0.9s" },
  { left: "64%", top: "92%", "--spark-size": "0.28em", "--spark-wait": "0.25s" },
  { left: "79%", top: "-14%", "--spark-size": "0.2em", "--spark-wait": "1.2s" },
  { left: "99%", top: "-26%", "--spark-size": "0.34em", "--spark-wait": "0.7s" },
];

export function glintStyle(material: string | undefined, src: string | undefined): Record<string, string> {
  if (!material) return {};
  return {
    "--glint-tone": ingotTone(material),
    ...(src ? { "--glint-image": `url(${JSON.stringify(src)})` } : {}),
  };
}
