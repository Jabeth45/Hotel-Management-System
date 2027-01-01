// Booking dates have no time, so always read them as UTC
export const shortDate = (value: string) =>
  new Date(value).toLocaleDateString("en", { day: "2-digit", month: "short", timeZone: "UTC" });

const birr = new Intl.NumberFormat("en-ET", { style: "currency", currency: "ETB", maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const money = (value: string | number) => birr.format(Number(value));

export const nights = (checkIn: string, checkOut: string) => (Date.parse(checkOut) - Date.parse(checkIn)) / 864e5;
