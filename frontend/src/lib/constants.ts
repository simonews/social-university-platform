import { CalendarPlus, Home, User } from "lucide-react";
import type { NavItem } from "@/types/navigation";

/** Primary destinations shown in the bottom navigation bar. */
export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Create", href: "/events/create", icon: CalendarPlus },
  { label: "Profile", href: "/profile", icon: User },
];
