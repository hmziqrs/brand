import { logoDefaults } from "@hmziqrs/brand-core/logo";

import { fonts } from "./fonts";
import { paint } from "./theme";

type Props = {
  name: string;
  size: number;
  color?: string;
  square?: string;
};

export function Wordmark({ name, size, color = paint.foreground, square = paint.primary }: Props) {
  const look = logoDefaults;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        fontFamily: fonts.sans,
        fontWeight: look.weight,
        letterSpacing: `${look.tracking}em`,
        fontSize: size,
        lineHeight: 1,
        whiteSpace: "nowrap",
        color,
      }}
    >
      {name}
      <i
        aria-hidden="true"
        style={{
          display: "inline-block",
          marginLeft: `${look.gap}em`,
          width: `${look.size}em`,
          height: `${look.size}em`,
          background: square,
        }}
      />
    </span>
  );
}

export function Address({ text, size, color = paint.muted }: { text: string; size: number; color?: string }) {
  return <span style={{ fontFamily: fonts.mono, fontWeight: 400, fontSize: size, lineHeight: 1, color }}>{text}</span>;
}
