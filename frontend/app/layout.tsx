import { Roboto_Mono } from "next/font/google";
import localFont from "next/font/local";
import { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/DashboardLayout";
import { SiteAnalytics } from "@/components/site-analytics";
import { Toaster } from "@/components/ui/sonner";
import { QueryProvider } from "@/providers/QueryProvider";

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin"],
});

const rebelGrotesk = localFont({
  src: "./fonts/Rebels-Fett.woff2",
  variable: "--font-rebels",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://maville.rayyanoumlil.com"),
  title: "MaVille",
  description:
    "Signalez un problème routier et suivez sa réparation. Projet étudiant, non affilié à la Ville de Montréal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark">
      <body className={`${rebelGrotesk.variable} ${robotoMono.variable} antialiased`}>
        <QueryProvider>
          <AuthProvider>
            <DashboardLayout>{children}</DashboardLayout>
            <Toaster />
          </AuthProvider>
        </QueryProvider>
        {process.env.VERCEL && <SiteAnalytics />}
      </body>
    </html>
  );
}
