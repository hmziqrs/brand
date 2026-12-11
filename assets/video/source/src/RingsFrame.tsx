import type { CSSProperties } from "react";
import { toHex } from "@hmziqrs/brand-core/color";
import { heroPicture, ringFrames, type RingPalette } from "@hmziqrs/brand-core/motion/frame";
import { ringPresets, type Arc, type RingMotion, type RingPreset } from "@hmziqrs/brand-core/motion/rings";
import { useCurrentFrame, useVideoConfig } from "remotion";

import { palette } from "./theme";

const around = ([x, y]: [number, number], cx: number, cy: number, degrees: number): [number, number] => {
  const a = (degrees * Math.PI) / 180;
  return [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
};

type Props = {
  seed: string;
  motion: RingPreset | RingMotion;
  paints?: RingPalette;
  className?: string;
  style?: CSSProperties;
};

export function RingsFrame({ seed, motion, paints = palette, className, style }: Props) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const picture = heroPicture(seed);
  const frames = ringFrames(
    picture.list,
    typeof motion === "string" ? ringPresets[motion] : motion,
    seed,
    paints,
    frame / fps,
  );

  return (
    <svg
      viewBox={picture.viewBox}
      className={className}
      style={style}
      role="img"
      aria-label="Rings like layers of oxide, one of them orange"
    >
      {frames.map((state, i) => {
        const arc: Arc | undefined = picture.list[i];
        if (!arc) return null;
        const dot = arc.end && around(arc.end, picture.cx, picture.cy, state.ringRotate + state.dotRotate);
        return (
          <g key={arc.r}>
            <circle
              cx={picture.cx}
              cy={picture.cy}
              r={arc.r}
              fill="none"
              stroke={toHex(state.stroke.rgb)}
              strokeOpacity={state.stroke.alpha}
              strokeWidth={arc.accent ? picture.width[1] : picture.width[0]}
              strokeLinecap="round"
              strokeDasharray={state.dash}
              transform={`rotate(${arc.rotate + state.ringRotate} ${picture.cx} ${picture.cy})`}
            />
            {dot && <circle cx={dot[0]} cy={dot[1]} r={picture.dot} fill={toHex(paints.primary.rgb)} />}
          </g>
        );
      })}
    </svg>
  );
}
