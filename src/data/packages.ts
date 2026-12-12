import type { IconName } from "../components/LuxuryIcon";

export interface CorePackage {
  id: "regular" | "special" | "premium";
  name: string;
  price: number;
  duration: number;
  icon: IconName;
  description: string;
  note?: string;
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
  desc?: string;
  icon: IconName;
}

export const CORE_PACKAGES: CorePackage[] = [
  {
    id: "regular",
    name: "Regular Cut",
    price: 3000,
    duration: 30,
    icon: "scissors",
    description: "Clean everyday haircut with dye lining — finished with a sharp razor lineup and hot towel.",
    includes: ["Clean haircut with dye lining", "Sharp razor lineup", "Hot towel", "Simple styling"],
    popular: false,
  },
  {
    id: "special",
    name: "Special Cut",
    price: 5000,
    duration: 45,
    icon: "sparkle",
    description: "Styled haircut with full hair dyeing, sharp razor lineup, and edge finishing.",
    includes: ["Styled haircut", "Full hair dyeing", "Sharp razor lineup", "Scalp check"],
    popular: true,
  },
  {
    id: "premium",
    name: "Premium Cut",
    price: 7000,
    duration: 60,
    icon: "crown",
    description: "Haircut with complete hair dye, clean fade, facial masking, hot towel, and full styling.",
    includes: ["Full haircut & fade", "Full-head hair dye", "Facial masking", "Hot towel & full styling"],
    popular: false,
  },
];

export const EXTRA_SERVICES: ExtraService[] = [
  {
    id: "barbing-texturising",
    name: "Barbing & Texturising",
    price: 12000,
    priceLabel: "₦12,000",
    duration: 75,
    durationLabel: "75 min",
    desc: "Full haircut plus hair texturising to soften your hair and bring out clean curls.",
    icon: "texturising",
  },
  {
    id: "pedicure-manicure",
    name: "Pedicure & Manicure",
    price: 10000,
    priceLabel: "₦10,000",
    duration: 75,
    durationLabel: "75 min",
    desc: "Full hand and foot care package together.",
    icon: "pedicure-manicure",
  },
  {
    id: "pedicure",
    name: "Pedicure",
    price: 7000,
    priceLabel: "₦7,000",
    duration: 45,
    durationLabel: "45 min",
    desc: "Warm foot soak, dead skin removal, nail care, and relaxing foot massage.",
    icon: "pedicure",
  },
  {
    id: "manicure",
    name: "Manicure",
    price: 3000,
    priceLabel: "₦3,000",
    duration: 30,
    durationLabel: "30 min",
    desc: "Clean nail shaping, hand scrub, and moisturizing finish.",
    icon: "manicure",
  },
  {
    id: "nail-cut",
    name: "Nail Cut",
    price: 2000,
    priceLabel: "₦2,000",
    duration: 15,
    durationLabel: "15 min",
    desc: "Quick, clean nail trimming and shaping.",
    icon: "nail-cut",
  },
  {
    id: "beard-grooming",
    name: "Beard Grooming",
    price: 5000,
    priceLabel: "₦5,000",
    duration: 30,
    durationLabel: "30 min",
    desc: "Full beard shaping, hot steam towel, beard butter & oil.",
    icon: "beard-grooming",
  },
  {
    id: "scalp-treatment",
    name: "Hair Wash & Scalp Treatment",
    price: 3000,
    priceLabel: "₦3,000",
    duration: 25,
    durationLabel: "25 min",
    desc: "Deep hair wash, scalp massage, and anti-dandruff oil treatment.",
    icon: "scalp-wash",
  },
  {
    id: "hair-tinting",
    name: "Hair Tinting",
    price: 12000,
    priceLabel: "₦12,000",
    duration: 45,
    durationLabel: "45 min",
    desc: "Rich, vibrant custom hair coloring applied evenly for a clean, standout finish.",
    icon: "hair-tinting",
  },
  {
    id: "kids-cut",
    name: "Kids' Cut",
    price: 2000,
    priceLabel: "₦2,000",
    duration: 25,
    durationLabel: "25 min",
    desc: "Gentle, neat haircut for kids under 12.",
    icon: "kids-cut",
  },
  {
    id: "dreadlocks",
    name: "Locs & Dreadlock Care",
    price: 15000,
    priceLabel: "From ₦15,000",
    duration: 60,
    durationLabel: "60+ min",
    desc: "Neat parting, gentle root retwist, palm roll, and clean styling for healthy locs.",
    icon: "dreadlock-care",
  },
];
