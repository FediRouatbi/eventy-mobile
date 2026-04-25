export function formatEventDate(isoDate?: string) {
  if (!isoDate) {
    return "Date TBA";
  }

  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(isoDate));
}

export function formatPrice(priceFrom: number, currency: string) {
  const rounded = Number.isInteger(priceFrom) ? priceFrom.toFixed(0) : priceFrom.toFixed(2);
  return `${rounded} ${currency}`;
}
