import {
  Bed,
  Briefcase,
  Building2,
  Car,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Plane,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Store,
  Utensils,
  Wrench,
} from "lucide-react";

const ICON_MAP = {
  utensils: Utensils,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  bed: Bed,
  "shopping-basket": ShoppingBasket,
  shirt: Shirt,
  store: Store,
  car: Car,
  wrench: Wrench,
  "building-2": Building2,
  laptop: Laptop,
  home: Home,
  plane: Plane,
  sparkles: Sparkles,
  briefcase: Briefcase,
};

export function CategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = ICON_MAP[(name || "store") as keyof typeof ICON_MAP] || Store;
  return <Icon className={className} aria-hidden="true" />;
}
