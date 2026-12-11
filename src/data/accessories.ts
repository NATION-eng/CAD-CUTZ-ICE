export type AccessoryCategory =
  | "Audio & Earbuds"
  | "Power Banks"
  | "Chargers & Cables"
  | "Smart Watches & Tablets"
  | "Car & Lifestyle Tech";

export interface AccessoryItem {
  id: number;
  name: string;
  category: AccessoryCategory;
  price?: number;
  image?: string;
  stock?: number;
}

export const ACCESSORY_CATEGORIES: ("All" | AccessoryCategory)[] = [
  "All",
  "Audio & Earbuds",
  "Power Banks",
  "Chargers & Cables",
  "Smart Watches & Tablets",
  "Car & Lifestyle Tech",
];

export const PHONE_ACCESSORIES: AccessoryItem[] = [
  // Audio & Earbuds
  { id: 1, name: "JBL HD100 MP3", category: "Audio & Earbuds" },
  { id: 2, name: "JBL E6 MP3", category: "Audio & Earbuds" },
  { id: 3, name: "JBL S883 MP3", category: "Audio & Earbuds" },
  { id: 9, name: "JBL Headphone", category: "Audio & Earbuds" },
  { id: 10, name: "Sony Headphone", category: "Audio & Earbuds" },
  { id: 11, name: "UPL Earphone (Type-C)", category: "Audio & Earbuds" },
  { id: 13, name: "Bluetooth Galaxy Buds3", category: "Audio & Earbuds" },
  { id: 14, name: "Sony AirB Bluetooth", category: "Audio & Earbuds" },
  { id: 15, name: "Bose K10 Bluetooth", category: "Audio & Earbuds" },
  { id: 16, name: "JBL Bluetooth", category: "Audio & Earbuds" },
  { id: 17, name: "H04 Bluetooth", category: "Audio & Earbuds" },
  { id: 35, name: "Neck-Hung Bluetooth", category: "Audio & Earbuds" },

  // Power Banks
  { id: 4, name: "UPL 10000mAh D3-K5 Power Bank", category: "Power Banks" },
  { id: 5, name: "UPL 20000mAh D3-K2 Power Bank", category: "Power Banks" },
  { id: 6, name: "UPL 20000mAh D2-K3 Power Bank", category: "Power Banks" },
  { id: 7, name: "Wireless Charger UPL 3C-06B Power Bank", category: "Power Banks" },
  { id: 8, name: "Wireless Charger UPL 3C-06A Power Bank", category: "Power Banks" },

  // Chargers & Cables
  { id: 12, name: "Apple PD Cable", category: "Chargers & Cables" },
  { id: 18, name: "Apple Round Pin PD Charger", category: "Chargers & Cables" },
  { id: 19, name: "Apple Round Pin Type-C to Type-C Charger", category: "Chargers & Cables" },
  { id: 20, name: "Charger Round Pin W45 (USB)", category: "Chargers & Cables" },
  { id: 21, name: "Charger W65 (Type-C to Type-C)", category: "Chargers & Cables" },
  { id: 22, name: "Samsung Round Pin Charger (Set)", category: "Chargers & Cables" },
  { id: 23, name: "Apple 3-Pin Charger", category: "Chargers & Cables" },
  { id: 24, name: "Samsung 3-Pin Charger", category: "Chargers & Cables" },
  { id: 28, name: "Apple PD Fast Cable", category: "Chargers & Cables" },
  { id: 29, name: "Apple Type-C to Type-C Cable", category: "Chargers & Cables" },
  { id: 30, name: "Packaged PD Cable", category: "Chargers & Cables" },
  { id: 31, name: "Type-C to Type-C Packaged Cable", category: "Chargers & Cables" },
  { id: 32, name: "3-in-1 Charging Cable", category: "Chargers & Cables" },
  { id: 56, name: "UPL USB 3-in-1 Cable", category: "Chargers & Cables" },

  // Smart Watches & Tablets
  { id: 33, name: "Children's Tablet (Large)", category: "Smart Watches & Tablets" },
  { id: 34, name: "Children's Tablet (Small)", category: "Smart Watches & Tablets" },
  { id: 36, name: "Men's Watch H4", category: "Smart Watches & Tablets" },
  { id: 37, name: "Men's Watch G7", category: "Smart Watches & Tablets" },
  { id: 38, name: "Men's Watch SK41", category: "Smart Watches & Tablets" },
  { id: 39, name: "Men's Watch 16 73Pro", category: "Smart Watches & Tablets" },
  { id: 40, name: "Women's Watch GW11", category: "Smart Watches & Tablets" },
  { id: 41, name: "Women's Watch X90", category: "Smart Watches & Tablets" },
  { id: 42, name: "Children's Watch Y2", category: "Smart Watches & Tablets" },
  { id: 43, name: "Children's Watch Q86", category: "Smart Watches & Tablets" },

  // Car & Lifestyle Tech
  { id: 25, name: "Car Phone Mount (Phone Holder)", category: "Car & Lifestyle Tech" },
  { id: 27, name: "Fascia Massage Gun", category: "Car & Lifestyle Tech" },
  { id: 44, name: "Bluetooth Selfie Stick", category: "Car & Lifestyle Tech" },
  { id: 45, name: "Hair Clipper 933", category: "Car & Lifestyle Tech" },
  { id: 46, name: "Hair Clipper 660", category: "Car & Lifestyle Tech" },
  { id: 47, name: "Hair Clipper 290", category: "Car & Lifestyle Tech" },
  { id: 48, name: "AI Glasses", category: "Car & Lifestyle Tech" },
  { id: 49, name: "Apple AirTags Original (4pcs)", category: "Car & Lifestyle Tech" },
  { id: 50, name: "Apple AirTags (Copy)", category: "Car & Lifestyle Tech" },
  { id: 51, name: "Car Charger (With Cord)", category: "Car & Lifestyle Tech" },
  { id: 52, name: "Car Charger (Without Cord)", category: "Car & Lifestyle Tech" },
  { id: 53, name: "Car Charger (USB Only)", category: "Car & Lifestyle Tech" },
  { id: 54, name: "Cooling Fan", category: "Car & Lifestyle Tech" },
  { id: 55, name: "Normal Fan", category: "Car & Lifestyle Tech" },
];
