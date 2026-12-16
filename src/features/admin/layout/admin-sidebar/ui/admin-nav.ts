import { BarChart3, Dumbbell, LayoutDashboard, Settings, Users } from "lucide-react";

export const ADMIN_NAVIGATION = [
  { name: "Tablou de bord", href: "/admin/dashboard", icon: LayoutDashboard, description: "Cifrele principale" },
  { name: "Utilizatori", href: "/admin/users", icon: Users, description: "Conturi și istoricul lor" },
  { name: "Programe", href: "/admin/programs", icon: BarChart3, description: "Creează și publică" },
  { name: "Exerciții", href: "/admin/exercises", icon: Dumbbell, description: "Baza de exerciții" },
  { name: "Setări", href: "/admin/settings", icon: Settings, description: "Configurația site-ului" },
];

export const isActivePath = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/");
