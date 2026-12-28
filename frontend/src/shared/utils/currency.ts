/**
 * Format numeric Rupiah amount consistently across Shoply.
 * Does not apply any heuristic multiplication.
 */
export const formatRupiah = (amount: number): string => {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rp ${safeAmount.toLocaleString('id-ID')}`;
};
