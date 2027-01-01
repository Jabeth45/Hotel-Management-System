// Booking dates have no time, so always read them as UTC
export const shortDate = (value: string) =>
  new Date(value).toLocaleDateString("en", { day: "2-digit", month: "short", timeZone: "UTC" });
