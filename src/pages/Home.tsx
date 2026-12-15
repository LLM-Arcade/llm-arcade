import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import GameFloor from "@/components/arcade/GameFloor";
import ScoreTicker from "@/components/arcade/ScoreTicker";
import StreakCard from "@/components/progression/StreakCard";
import ActivityFeed from "@/components/progression/ActivityFeed";
import WaitlistForm from "@/components/arcade/WaitlistForm";

export default function Home({ prelaunch = false }: { prelaunch?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-12 pt-5 sm:px-6 sm:pt-7 lg:px-10">
        <h1 className="mb-4 font-display text-lg font-bold leading-tight tracking-tight sm:text-2xl">
          An arcade built entirely by <span className="text-terra">machines.</span>
        </h1>
        <GameFloor discover />
        {prelaunch ? (
          <section id="waitlist" className="mt-12 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-secondary p-6">
            <div>
              <h2 className="font-display text-2xl font-bold">Get opening night updates</h2>
              <p className="mt-1 text-sm">Try the games now. We’ll email you when the arcade opens.</p>
            </div>
            <WaitlistForm />
          </section>
        ) : (
          <section className="mt-12 border-t pt-8">
            <h2 className="mb-4 font-display text-3xl font-extrabold tracking-tight">Floor activity</h2>
            <ScoreTicker />
            <div className="mt-5 grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_320px]">
              <ActivityFeed showActor limit={6} />
              <StreakCard />
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
