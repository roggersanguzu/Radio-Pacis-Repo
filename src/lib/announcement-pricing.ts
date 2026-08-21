import type { announcementCategories } from "@/models/Announcement";
const categoryBaseUgx: Record<(typeof announcementCategories)[number], number> =
  {
    funeral_condolence: 25000,
    birthday_celebration: 20000,
    farmer_product_sale: 30000,
    greeting_comfort: 18000,
    job_business_notice: 45000,
  };
export function announcementPrice(
  category: (typeof announcementCategories)[number],
  stationCount: number,
) {
  const base = categoryBaseUgx[category];
  const multiplier = 1 + Math.max(0, stationCount - 1) * 0.65;
  return Math.round((base * multiplier) / 1000) * 1000;
}
export { categoryBaseUgx };
