import type { ActivityCatalog, ShopStockState } from "./contracts";

export const DEFAULT_STARTING_ENERGY = 85;
export const DEFAULT_PARCEL_DELIVERY_MINUTES = 90;
export const DEFAULT_PARCEL_PRICE_CENTS = 550;

export const INITIAL_ACTIVITY_CATALOG: ActivityCatalog = {
  shops: [
    {
      shopId: "shop_corner_mart",
      displayName: "Cedar Corner Market",
      placeId: "place_neighborhood",
      openingHours: [
        {
          days: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
          openMinuteOfDay: 420,
          closeMinuteOfDay: 1320,
        },
      ],
      stock: [
        {
          definitionId: "item_def_granola_bar",
          priceCents: 250,
          initialStock: 6,
        },
        {
          definitionId: "item_def_spiral_notebook",
          priceCents: 450,
          initialStock: 4,
        },
        {
          definitionId: "item_def_cd_player",
          priceCents: 1800,
          initialStock: 1,
        },
      ],
    },
    {
      shopId: "shop_starlight_cafe",
      displayName: "Lantern & Steam Café",
      placeId: "place_starlight_cafe",
      openingHours: [
        {
          days: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
          openMinuteOfDay: 420,
          closeMinuteOfDay: 1410,
        },
      ],
      stock: [
        {
          definitionId: "item_def_pour_over_coffee",
          priceCents: 350,
          initialStock: 8,
        },
        {
          definitionId: "item_def_cafe_cookie",
          priceCents: 250,
          initialStock: 6,
        },
        {
          definitionId: "item_def_herbal_tea",
          priceCents: 300,
          initialStock: 8,
        },
      ],
    },
  ],
  jobs: [
    {
      jobId: "job_corner_mart_clerk",
      displayName: "Cedar Market Shift",
      placeId: "place_neighborhood",
      days: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ],
      earliestStartMinute: 900,
      latestStartMinute: 1140,
      durationMinutes: 120,
      payCents: 1600,
      energyCost: 22,
    },
    {
      jobId: "job_starlight_cafe_evening",
      displayName: "Lantern & Steam Evening Shift",
      placeId: "place_starlight_cafe",
      days: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      earliestStartMinute: 960,
      latestStartMinute: 1320,
      durationMinutes: 120,
      payCents: 2400,
      energyCost: 20,
    },
    {
      jobId: "job_school_library_aide",
      displayName: "Library Aide Shift",
      placeId: "place_school",
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      earliestStartMinute: 780,
      latestStartMinute: 900,
      durationMinutes: 90,
      payCents: 1200,
      energyCost: 16,
    },
  ],
  activities: [
    {
      activityId: "activity_study_home",
      displayName: "Study at Motel Desk",
      placeId: "place_home",
      durationMinutes: 45,
      energyDelta: -12,
      studyProgressDelta: 10,
      description: "Review senior-year class notes under the warm motel lamp.",
    },
    {
      activityId: "activity_boil_kettle_home",
      displayName: "Make Hot Kettle Tea",
      placeId: "place_home",
      durationMinutes: 15,
      energyDelta: 16,
      studyProgressDelta: 0,
      description: "Boil the steel kettle in Room 206 for a quiet mug of tea.",
    },
    {
      activityId: "activity_rest_home",
      displayName: "Rest on Motel Bed",
      placeId: "place_home",
      durationMinutes: 60,
      energyDelta: 30,
      studyProgressDelta: 0,
      description: "Pull up the patchwork quilt and recover energy.",
    },
    {
      activityId: "activity_attend_class",
      displayName: "Attend Senior Class",
      placeId: "place_school",
      durationMinutes: 60,
      energyDelta: -15,
      studyProgressDelta: 15,
      description: "Sit through a senior-year lecture and take notes.",
    },
  ],
};

export function createInitialShopStock(
  catalog: ActivityCatalog = INITIAL_ACTIVITY_CATALOG,
): ShopStockState {
  const result: Record<string, Record<string, number>> = {};

  for (const shop of catalog.shops) {
    const stockMap: Record<string, number> = {};
    for (const entry of shop.stock) {
      stockMap[entry.definitionId] = entry.initialStock;
    }
    result[shop.shopId] = stockMap;
  }

  return result;
}
