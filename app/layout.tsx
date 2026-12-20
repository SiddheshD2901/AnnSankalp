import type { Metadata } from "next";
import "./globals.css";
import PortalNav from "./components/PortalNav";

export const metadata: Metadata = {

  title: "AnnSankalp | A Commitment Against Hunger",

  description:
    "A food waste reduction and redistribution platform connecting food donors, NGOs, rescue partners and sponsors.",

};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (

    <html lang="en">

      <body className="antialiased">

        <PortalNav />

        {children}

      </body>

    </html>

  );

}