import type { IconName } from "../components/LuxuryIcon";

export interface CorePackage {
  id: "regular" | "special" | "premium";
  name: string;
  price: number;
  duration: number;
  icon: IconName;
  description: string;
  includes: string[];
  popular: boolean;
}

export interface ExtraService {
  id: string;
  name: string;
  price: number;
  priceLabel: string;
  duration: number;
  durationLabel: string;
  desc: string;
  icon: IconName;
}

export const CORE_PACKAGES: CorePackage[] = [
  {
    id: "regular",
    name: "Regular Cut",
    price: 3000,
    duration: 30,
    icon: "scissors",
    description: "Clean everyday shape-up with razor edge finish and hot towel refresh. Perfect for maintenance and walk-ins.",
    includes: ["Precision haircut", "Razor edge finish", "Hot towel refresh", "Styling"],
    popular: false,
  },
  {
    id: "special",
    name: "Special Cut",
    price: 5000,
    duration: 45,
    icon: "sparkle",
    description: "Styled cut with precision lineup, detail work, and scalp consultation. The most popular choice.",
    includes: ["Custom styled cut", "Precision lineup", "Detail razor work", "Scalp consultation", "Styling finish"],
    popular: true,
  },
  {
    id: "premium",
    name: "Premium Cut",
    price: 8000,
    duration: 60,
    icon: "crown",
    description: "Full luxury experience — fade, signature design, hot towel ceremony, botanical scalp treatment & premium finish.",
    includes: ["Luxury fade & design", "Signature scissor work", "Hot towel ceremony", "Botanical scalp treatment", "Beard lineup", "Premium styling"],
    popular: false,
  },
];

export const EXTRA_SERVICES: ExtraService[] = [
  {
    id: "beard-grooming",
    name: "Beard Grooming",
    price: 5000,
    priceLabel: "₦5,000",
    duration: 30,
    durationLabel: "30 min",
    desc: "Full beard shaping, hot steam towel, beard butter & oil treatment.",
    icon: "scissors",
  },
  {
    id: "scalp-treatment",
    name: "Hair Wash & Scalp Treatment",
    price: 3000,
    priceLabel: "₦3,000",
    duration: 25,
    durationLabel: "25 min",
    desc: "Tea tree shampoo, deep scalp massage, anti-dandruff oil infusion.",
    icon: "sparkle",
  },
  {
    id: "kids-cut",
    name: "Kids' Cut",
    price: 2000,
    priceLabel: "₦2,000",
    duration: 25,
    durationLabel: "25 min",
    desc: "Patient, gentle precision haircut for boys under 12.",
    icon: "star",
  },
  {
    id: "dreadlocks",
    name: "Dreadlock Maintenance",
    price: 15000,
    priceLabel: "From ₦15,000",
    duration: 60,
    durationLabel: "60+ min",
    desc: "Retwist, root maintenance, palm roll & setting.",
    icon: "crown",
  },
  {
    id: "pedicure-manicure",
    name: "Pedicure & Manicure",
    price: 7000,
    priceLabel: "₦7,000+",
    duration: 45,
    durationLabel: "45–75 min",
    desc: "Executive hand and foot grooming package.",
    icon: "diamond",
  },
  {
    id: "piercing",
    name: "Ear / Nose Piercing",
    price: 3000,
    priceLabel: "₦3,000",
    duration: 15,
    durationLabel: "15 min",
    desc: "Sterile single-use medical grade titanium.",
    icon: "shield",
  },
];
