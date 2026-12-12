import { Monitor, Moon, Sun } from "lucide-react";

// Theme choices shared by the header toggle and the Settings page.
export const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;
