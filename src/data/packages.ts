import type { IconName } from "../components/LuxuryIcon";

export interface CorePackage {
  id: "regular" | "special" | "premium" | "barbing-texturising";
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
    description: "Clean everyday haircut & shape-up without dyeing — crisp razor edge finish and hot towel refresh.",
    includes: ["Precision haircut (no dye)", "Razor edge finish", "Hot towel refresh", "Clean styling"],
    popular: false,
  },
  {
    id: "special",
    name: "Special Cut",
    price: 5000,
    duration: 45,
    icon: "sparkle",
    description: "Styled cut using dye to line the edges of the hair for a razor-sharp, defined contour.",
    includes: ["Custom styled cut", "Edge-lining dye enhancement", "Detail razor lineup", "Scalp consultation"],
    popular: true,
  },
  {
    id: "premium",
    name: "Premium Cut",
    price: 7000,
    duration: 60,
    icon: "crown",
    description: "Full luxury haircut with complete full-head hair dyeing, fade, hot towel ceremony & premium finish.",
    includes: ["Luxury cut & fade", "Full-head hair dyeing", "Hot towel ceremony", "Premium styling finish"],
    popular: false,
  },
  {
    id: "barbing-texturising",
    name: "Barbing & Texturising",
    price: 12000,
    duration: 75,
    icon: "diamond",
    description: "Complete precision barbing paired with professional hair texturising and curl-softening treatment.",
    includes: ["Precision haircut", "Full hair texturising", "Softening & curl definition", "Hot towel finish"],
    popular: false,
  },
];

export const EXTRA_SERVICES: ExtraService[] = [
  {
    id: "pedicure-manicure",
    name: "Pedicure & Manicure",
    price: 10000,
    priceLabel: "₦10,000",
    duration: 75,
    durationLabel: "75 min",
    desc: "Complete executive hand and foot grooming package together.",
    icon: "diamond",
  },
  {
    id: "pedicure",
    name: "Pedicure",
    price: 7000,
    priceLabel: "₦7,000",
    duration: 45,
    durationLabel: "45 min",
    desc: "Hydro-jet soak, dead skin exfoliation, cuticle care and foot massage.",
    icon: "sparkle",
  },
  {
    id: "manicure",
    name: "Manicure",
    price: 3000,
    priceLabel: "₦3,000",
    duration: 30,
    durationLabel: "30 min",
    desc: "Nail shaping, cuticle buffing, hand scrub and moisturizing finish.",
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
