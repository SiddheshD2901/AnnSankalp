import type { Metadata } from "next";
import Landing from "./landing";

export const metadata: Metadata = {
  title: "AnnSankalp | A commitment against hunger",
  description: "A food rescue and redistribution platform by Purva Joshi and Siddhesh.",
};

export default function Home() {
  return <Landing />;
}
