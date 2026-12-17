import type { Metadata } from "next";
import { HomeAbout } from "@/components/home/HomeAbout";
import { HomeContact } from "@/components/home/HomeContact";
import { HomeStudio } from "@/components/home/HomeStudio";
import { HomeTools } from "@/components/home/HomeTools";
import { HomeHero } from "@/components/HomeHero";

export const metadata: Metadata = {
  alternates: { canonical: "https://www.1take.pl/records" },
};

export default function Home() {
  return (
    <>
      <HomeHero />
      <HomeStudio />
      <HomeTools />
      <HomeAbout />
      <HomeContact />
    </>
  );
}
