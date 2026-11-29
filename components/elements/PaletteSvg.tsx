import { layoutPalette } from "@/lib/palettes";
import { fontCss } from "@/lib/textFonts";
import type { PaletteElement } from "@/lib/types";

type Input = Parameters<typeof layoutPalette>[0];

/** SVG rendering of a palette layout — used for the live style previews. */
export function PaletteSvg({ palette, className }: { palette: Input | PaletteElement; className?: string }) {
  const { width, height, prims } = layoutPalette(palette);
  const pad = palette.swatchSize * 0.05;
  return (
    <svg
      viewBox={`${-pad} ${-pad} ${width + pad * 2} ${height + pad * 2}`}
      className={className}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
    >
      {prims.map((p, i) => {
        if (p.kind === "rect")
          return (
            <rect
              key={i}
              x={p.x}
              y={p.y}
              width={p.w}
              height={p.h}
              rx={p.radius}
              fill={p.fill === "transparent" ? "none" : p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.dash?.join(" ")}
            />
          );
        if (p.kind === "circle")
          return <circle key={i} cx={p.cx} cy={p.cy} r={p.r} fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />;
        return (
          <text
            key={i}
            x={p.align === "center" ? p.x + p.w / 2 : p.x}
            y={p.y}
            fontSize={p.size}
            fontFamily={fontCss(p.fontKey)}
            fontWeight={p.weight ?? 400}
            fill={p.color}
            textAnchor={p.align === "center" ? "middle" : "start"}
            dominantBaseline="hanging"
          >
            {p.text}
          </text>
        );
      })}
    </svg>
  );
}
