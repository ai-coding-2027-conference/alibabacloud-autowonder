export interface Resolution {
  width: number;
  height: number;
}

export const INCH_TO_CM = 2.54;

/** 最大公约数，用于把分辨率简化为长宽比。 */
export function gcd(a: number, b: number): number {
  let x = Math.round(Math.abs(a));
  let y = Math.round(Math.abs(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function formatRatio(width: number, height: number): string {
  const divisor = gcd(width, height);
  return `${Math.round(width) / divisor}:${Math.round(height) / divisor}`;
}

/** PPI = √(宽² + 高²) ÷ 对角线英寸 */
export function calcPpi(resolution: Resolution, diagonalInches: number): number {
  const diagonalPixels = Math.hypot(resolution.width, resolution.height);
  return diagonalPixels / diagonalInches;
}

/** 由长宽比与对角线像素数分配宽高像素（四舍五入到整数像素）。 */
export function calcResolution(
  ppi: number,
  ratioWidth: number,
  ratioHeight: number,
  diagonalInches: number,
): Resolution {
  const diagonalPixels = ppi * diagonalInches;
  const k = Math.hypot(ratioWidth, ratioHeight);
  return {
    width: Math.round((diagonalPixels * ratioWidth) / k),
    height: Math.round((diagonalPixels * ratioHeight) / k),
  };
}

/** 对角线尺寸（英寸）= √(宽² + 高²) ÷ PPI */
export function calcDiagonalInches(ppi: number, resolution: Resolution): number {
  return Math.hypot(resolution.width, resolution.height) / ppi;
}

export function megapixels(resolution: Resolution): number {
  return (resolution.width * resolution.height) / 1_000_000;
}
