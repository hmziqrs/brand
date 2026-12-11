import { useEffect } from "react";
import { continueRender, delayRender } from "remotion";
import onest from "../../../fonts/onest-latin-wght-normal.woff2";
import jetbrains from "../../../fonts/jetbrains-mono-latin-400-normal.ttf";

export const fonts = { sans: "Onest, sans-serif", mono: "'JetBrains Mono', monospace" } as const;

const faces = [
  { family: "Onest", url: onest, format: "woff2", weight: "100 900" },
  { family: "JetBrains Mono", url: jetbrains, format: "truetype", weight: "400" },
];

export function useFonts() {
  useEffect(() => {
    const loaded = faces.map(({ family, url, format, weight }) => {
      const face = new FontFace(family, `url(${url}) format("${format}")`, { weight, style: "normal" });
      const handle = delayRender(`loading ${family}`);
      face.load().then(
        () => {
          document.fonts.add(face);
          continueRender(handle);
        },
        (error) => {
          throw new Error(`Could not load ${family}: ${error}`);
        },
      );
      return face;
    });
    return () => loaded.forEach((face) => document.fonts.delete(face));
  }, []);
}
