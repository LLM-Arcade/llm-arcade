import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import GameFloor from "@/components/arcade/GameFloor";

export default function Games() {
  return <div className="flex min-h-screen flex-col">
    <SiteHeader />
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-10">
      <GameFloor />
    </main>
    <SiteFooter />
  </div>;
}
