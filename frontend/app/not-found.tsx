"use client";

import Image from "next/image";
import Link from "next/link";
import DashboardPageLayout from "@/components/dashboard/layout";
import CuteRobotIcon from "@/components/icons/cute-robot";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <DashboardPageLayout header={{ title: "Page introuvable", icon: CuteRobotIcon }}>
      <div className="flex flex-col items-center justify-center gap-6 flex-1 text-center">
        <Image
          src="/assets/bot_greenprint.gif"
          alt=""
          width={280}
          height={280}
          unoptimized
          className="grayscale opacity-50"
        />
        <p className="text-sm text-muted-foreground">Cette adresse ne mène à rien.</p>
        <Button asChild>
          <Link href="/">Revenir à l&apos;accueil</Link>
        </Button>
      </div>
    </DashboardPageLayout>
  );
}
