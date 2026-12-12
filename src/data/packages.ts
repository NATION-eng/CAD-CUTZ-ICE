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
    description: "Simple, clean everyday haircut without dye — finished with a sharp razor lineup and hot towel.",
    includes: ["Clean haircut (no dye)", "Sharp razor lineup", "Hot towel", "Simple styling"],
    popular: false,
  },
  {
    id: "special",
    name: "Special Cut",
    price: 5000,
    duration: 45,
    icon: "sparkle",
    description: "Styled haircut using dye to line and sharpen the edges of your hair.",
    note: "Note: This does not include complete/full-head hair dye.",
    includes: ["Styled haircut", "Edge-lining dye", "Sharp razor lineup", "Scalp check"],
    popular: true,
  },
  {
    id: "premium",
    name: "Premium Cut",
    price: 7000,
    duration: 60,
    icon: "crown",
    description: "Haircut with complete hair dye, clean fade, hot towel, and full styling.",
    note: "Note: Mask is not included.",
    includes: ["Full haircut & fade", "Full-head hair dye", "Hot towel", "Full styling finish"],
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
    icon: "diamond",
  },
  {
    id: "pedicure-manicure",
    name: "Pedicure & Manicure",
    price: 10000,
    priceLabel: "₦10,000",
    duration: 75,
    durationLabel: "75 min",
    desc: "Full hand and foot care package together.",
    icon: "diamond",
  },
  {
    id: "pedicure",
    name: "Pedicure",
    price: 7000,
    priceLabel: "₦7,000",
    duration: 45,
    durationLabel: "45 min",
    desc: "Warm foot soak, dead skin removal, nail care, and relaxing foot massage.",
    icon: "sparkle",
  },
  {
    id: "manicure",
    name: "Manicure",
    price: 3000,
    priceLabel: "₦3,000",
    duration: 30,
    durationLabel: "30 min",
    desc: "Clean nail shaping, hand scrub, and moisturizing finish.",
    icon: "star",
  },
  {
    id: "nail-cut",
    name: "Nail Cut",
    price: 2000,
    priceLabel: "₦2,000",
    duration: 15,
    durationLabel: "15 min",
    desc: "Quick, clean nail trimming and shaping.",
    icon: "scissors",
  },
  {
    id: "beard-grooming",
    name: "Beard Grooming",
    price: 5000,
    priceLabel: "₦5,000",
    duration: 30,
    durationLabel: "30 min",
    desc: "Full beard shaping, hot steam towel, beard butter & oil.",
    icon: "scissors",
  },
  {
    id: "scalp-treatment",
    name: "Hair Wash & Scalp Treatment",
    price: 3000,
    priceLabel: "₦3,000",
    duration: 25,
    durationLabel: "25 min",
    desc: "Deep hair wash, scalp massage, and anti-dandruff oil treatment.",
    icon: "sparkle",
  },
  {
    id: "tinting-of-hair",
    name: "Tinting of Hair",
    price: 12000,
    priceLabel: "₦12,000",
    duration: 45,
    durationLabel: "45 min",
    icon: "sparkle",
  },
  {
    id: "kids-cut",
    name: "Kids' Cut",
    price: 2000,
    priceLabel: "₦2,000",
    duration: 25,
    durationLabel: "25 min",
    desc: "Gentle, neat haircut for kids under 12.",
    icon: "star",
  },
  {
    id: "dreadlocks",
    name: "Locs & Dreadlock Care",
    price: 15000,
    priceLabel: "From ₦15,000",
    duration: 60,
    durationLabel: "60+ min",
    desc: "Neat parting, gentle root retwist, palm roll, and clean styling for healthy locs.",
    icon: "crown",
  },
];
