"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { useAuth } from "@/contexts/AuthContext";
import { useInbox } from "@/hooks/use-inbox";
import { DEMO_ACCOUNTS, HOME, type Role } from "@/lib/roles";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Bullet } from "@/components/ui/bullet";
import { cn } from "@/lib/utils";
import AtomIcon from "@/components/icons/atom";
import BracketsIcon from "@/components/icons/brackets";
import ProcessorIcon from "@/components/icons/proccesor";
import CuteRobotIcon from "@/components/icons/cute-robot";
import EmailIcon from "@/components/icons/email";
import MonkeyIcon from "@/components/icons/monkey";
import DotsVerticalIcon from "@/components/icons/dots-vertical";
import LockIcon from "@/components/icons/lock";
import PlusIcon from "@/components/icons/plus";

const NOTIFICATIONS = { title: "Notifications", url: "/notifications", icon: EmailIcon };

const MENU: Record<Role, { title: string; url: string; icon: React.ElementType }[]> = {
  RESIDENT: [
    { title: "Mes signalements", url: "/residents/signalements", icon: AtomIcon },
    { title: "Signaler", url: "/residents/signaler", icon: PlusIcon },
    { title: "Travaux", url: "/residents", icon: BracketsIcon },
    NOTIFICATIONS,
  ],
  PRESTATAIRE: [
    { title: "À réparer", url: "/prestataires", icon: ProcessorIcon },
    { title: "Candidatures", url: "/prestataires/candidatures", icon: CuteRobotIcon },
    { title: "Mes projets", url: "/prestataires/projets", icon: BracketsIcon },
    NOTIFICATIONS,
  ],
  STPM: [
    { title: "Candidatures", url: "/stpm/candidatures", icon: CuteRobotIcon },
    { title: "Problèmes", url: "/stpm", icon: BracketsIcon },
    { title: "Tableau de bord", url: "/stpm/tableau", icon: ProcessorIcon },
    NOTIFICATIONS,
  ],
};

const AVATARS: Record<Role, string> = {
  RESIDENT: "/avatars/user_mati.png",
  PRESTATAIRE: "/avatars/user_krimson.png",
  STPM: "/avatars/user_joyboy.png",
};

export function DashboardSidebar({ className, ...props }: React.ComponentProps<typeof Sidebar>) {
  const { userType, user } = useAuth();
  const { unreadCount } = useInbox();
  const { setOpenMobile } = useSidebar();
  const pathname = usePathname();

  React.useEffect(() => setOpenMobile(false), [pathname, setOpenMobile]);

  return (
    <Sidebar {...props} className={cn("py-sides", className)}>
      <SidebarHeader className="rounded-t-lg flex gap-3 flex-row rounded-b-none">
        <div className="flex overflow-clip size-12 shrink-0 items-center justify-center rounded bg-sidebar-primary-foreground/10 transition-colors group-hover:bg-sidebar-primary text-sidebar-primary-foreground">
          <MonkeyIcon className="size-10 group-hover:scale-[1.7] origin-top-left transition-transform" />
        </div>
        <div className="grid flex-1 text-left text-sm leading-tight">
          <span className="text-2xl font-display">MAVILLE</span>
          <span className="text-xs uppercase">Gestion des Travaux Publics</span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {userType && (
          <SidebarGroup className="rounded-t-none">
            <SidebarGroupLabel>
              <Bullet className="mr-2" />
              Outils
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {MENU[userType].map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={pathname === item.url}>
                      <Link
                        href={item.url}
                        aria-current={pathname === item.url ? "page" : undefined}
                        onClick={() => setOpenMobile(false)}
                        className="flex items-center gap-3 w-full"
                      >
                        <item.icon className="size-5" />
                        <span>{item.title}</span>
                        {item === NOTIFICATIONS && unreadCount > 0 && <Badge className="ml-auto">{unreadCount}</Badge>}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      {userType && user && (
        <SidebarFooter className="p-0">
          <SidebarGroup>
            <SidebarGroupLabel>
              <Bullet className="mr-2" />
              Utilisateur
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <AccountMenu role={userType} name={user.nom} detail={user.email ?? user.neq ?? "Ville (démo)"} />
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}

function AccountMenu({ role, name, detail }: { role: Role; name: string; detail: string }) {
  const { login, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);

  const switchTo = async (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setSwitching(true);
    try {
      const { type } = await login(account.identifier, account.password);
      setOpen(false);
      router.push(HOME[type]);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSwitching(false);
    }
  };

  const itemClass = "flex min-h-11 w-full items-center px-4 py-2 text-left text-sm hover:bg-sidebar-accent disabled:opacity-50";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label={`Compte : ${name}. Changer de rôle ou se déconnecter`} className="flex gap-0.5 w-full group cursor-pointer">
        <div className="shrink-0 flex size-14 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground overflow-clip">
          <Image src={AVATARS[role]} alt="" width={120} height={120} className="w-full h-full object-cover" />
        </div>
        <div className="group/item pl-3 pr-1.5 pt-2 pb-1.5 flex-1 min-w-0 flex bg-sidebar-accent hover:bg-sidebar-accent-active/75 items-center rounded group-data-[state=open]:bg-sidebar-accent-active group-data-[state=open]:hover:bg-sidebar-accent-active group-data-[state=open]:text-sidebar-accent-foreground">
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="text-sm leading-tight line-clamp-2 font-display">{name}</span>
            <span className="truncate text-xs uppercase opacity-70 group-hover/item:opacity-100">{detail}</span>
          </div>
          <DotsVerticalIcon className="ml-auto size-4 shrink-0" />
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" side="top" align="end">
        <p className="border-b px-4 py-2 text-xs text-muted-foreground">Voir la démo d&apos;un autre côté</p>
        {DEMO_ACCOUNTS.filter((account) => account.role !== role).map((account) => (
          <button key={account.role} type="button" className={itemClass} disabled={switching} onClick={() => switchTo(account)}>
            Continuer comme {account.name}
          </button>
        ))}
        <button
          type="button"
          className={cn(itemClass, "border-t text-red-500")}
          onClick={() => {
            logout();
            router.push("/login");
          }}
        >
          <LockIcon className="mr-2 h-4 w-4" />
          Déconnexion
        </button>
      </PopoverContent>
    </Popover>
  );
}
