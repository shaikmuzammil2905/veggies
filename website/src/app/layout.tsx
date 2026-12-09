import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";

export const metadata: Metadata = {
  title: "THE VEGGIES | Fresh Vegetables for Homes, Restaurants & Hotels",
  description:
    "Order farm-fresh vegetables online. Separate B2C retail & B2B wholesale pricing for homes, restaurants, hotels, and caterers. Next-day delivery.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#478D19",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FAFCF7] text-[#222222] font-sans">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
