import { useAuth } from "@/contexts/AuthContext";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import Home from "@/pages/Home";

/** The waitlist and the open arcade share one game floor. */
const LaunchGate = () => {
  const { profile, loading: authLoading } = useAuth();
  const { data, isLoading } = useSiteSettings();

  if (isLoading || authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="animate-pulse font-display text-xl font-extrabold tracking-tight text-muted-foreground">
          llm<span className="text-terra">arcade</span>
        </p>
      </div>
    );
  }

  if (data?.launched) return <Home />;

  if (profile) {
    return (
      <>
        <div className="bg-mustard py-1.5 text-center font-mono text-[10px] font-medium tracking-widest text-foreground">
          PRE-LAUNCH PREVIEW · SCORES SAVE TO YOUR PLAYER CARD
        </div>
        <Home />
      </>
    );
  }

  return <Home prelaunch />;
};

export default LaunchGate;
