"use client";

import { useId } from "react";
import type { BitcoinPoint } from "@/lib/types";

/**
 * Linha compacta do Bitcoin para o card de mercado. Usa apenas os pontos que
 * o backend já entrega; não busca nem inventa dados.
 */
export function Sparkline({
  points,
  className,
}: {
  points: BitcoinPoint[];
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, "");
  if (points.length < 2) return null;

  const width = 260;
  const height = 64;
  const pad = 3;
  const prices = points.map((point) => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min || 1;

  const coords = points.map((point, index) => {
    const x = pad + (index / (points.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (point.price - min) / span) * (height - pad * 2);
    return [x, y] as const;
  });

  const line = coords
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${(width - pad).toFixed(1)},${height} L${pad},${height} Z`;
  const positive = points[points.length - 1].price >= points[0].price;
  const stroke = positive ? "#34d399" : "#f87171";
  const [lastX, lastY] = coords[coords.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-label={`Variação do Bitcoin nas últimas 24 horas: ${
        positive ? "alta" : "baixa"
      }`}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.24" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="sparkline-path"
      />
      <circle cx={lastX} cy={lastY} r="2.6" fill={stroke} />
    </svg>
  );
}
