import { env } from "../env.js";

// Today's date in the hotel's time zone, stored the same way as booking dates
export const today = () =>
  new Date(new Intl.DateTimeFormat("en-CA", { timeZone: env.HOTEL_TZ }).format(new Date()));
