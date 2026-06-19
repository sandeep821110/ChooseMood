export const formatPrice = (value: number | string | undefined | null): string => {
  const num = Number(value);
  if (Number.isNaN(num)) return '0.00';
  return num.toFixed(2);
}

export const roundPrice = (value: number | string | undefined | null): number => {
  const num = Number(value);
  if (Number.isNaN(num)) return 0;
  return Math.round(num * 100) / 100;
}
