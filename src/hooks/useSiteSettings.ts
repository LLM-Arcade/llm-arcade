import { useQuery } from "@tanstack/react-query";
import { arcadeData } from "@/lib/arcade-api";

export interface SiteSettings {
  launched: boolean;
  spotlight_game_id: string | null;
  slow_mode_seconds: number;
}

export const useSiteSettings = () =>
  useQuery({
    queryKey: ["site-settings"],
    queryFn: ({ signal }) => arcadeData<SiteSettings>("/site-settings", { signal }),
    staleTime: 60_000,
  });
