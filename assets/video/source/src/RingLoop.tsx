import type { RingMotion } from "@hmziqrs/brand-core/motion/rings";
import { AbsoluteFill } from "remotion";

import { RingsFrame } from "./RingsFrame";
import { useFonts } from "./fonts";
import { ringsStyle } from "./layout";
import { paint } from "./theme";

export function RingLoop({ motion, seed }: { motion: RingMotion; seed: string }) {
  useFonts();
  return (
    <AbsoluteFill style={{ background: paint.background }}>
      <RingsFrame seed={seed} motion={motion} style={ringsStyle} />
    </AbsoluteFill>
  );
}
