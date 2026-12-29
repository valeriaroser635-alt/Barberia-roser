import React, { useMemo } from 'react';

interface QRCodeSVGProps {
  value: string;
  size?: number;
}

/**
 * Deterministic inline SVG matrix for visual VIP Pass verification without external image hosts.
 */
export const QRCodeSVG: React.FC<QRCodeSVGProps> = ({ value, size = 112 }) => {
  const grid = useMemo(() => {
    const n = 21;
    const cells: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          cells[r0 + r][c0 + c] = border || center;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
        if (inFinder) continue;
        hash ^= r * 31 + c * 17;
        hash = Math.imul(hash, 16777619);
        cells[r][c] = (Math.abs(hash) % 10) < 5;
      }
    }
    return cells;
  }, [value]);

  const n = grid.length;
  const cellSize = 1;

  return (
    <div className="inline-flex rounded-xl bg-[#F5F2EB] p-2.5 shadow-inner">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${n} ${n}`}
        shapeRendering="crispEdges"
        aria-label={`Código visual del pase ${value}`}
      >
        <rect width={n} height={n} fill="#F5F2EB" />
        {grid.map((row, r) =>
          row.map((on, c) =>
            on ? (
              <rect
                key={`${r}-${c}`}
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize}
                height={cellSize}
                fill="#0A0A0A"
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
};
