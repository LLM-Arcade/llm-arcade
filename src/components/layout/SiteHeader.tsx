import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { authCta } from "@/lib/known-player";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, LogOut, Search, Settings, ShieldCheck, UploadCloud, UserRound } from "lucide-react";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `border-b-[3px] pb-0.5 flex items-center text-sm font-semibold transition-colors ${
    isActive
      ? "border-terra text-terra"
      : "border-transparent text-muted-foreground hover:text-foreground"
  }`;

const SiteHeader = () => {
  const { user, profile, signOut, isGuest } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const cta = authCta(location.pathname + location.search);

  return (
    <header className="sticky top-0 z-20 border-b border-foreground/10 bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:h-[76px] sm:gap-6 sm:px-6 lg:gap-12 lg:px-10">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <img src="/assets/brand/stick.svg" alt="" className="w-10 -rotate-6 sm:w-12" />
          <span className="font-display text-[23px] font-extrabold tracking-[-.06em] sm:text-[28px]">
            LLM<span className="text-terra"> Arcade</span>
          </span>
        </Link>
        <nav className="hidden h-full shrink-0 gap-5 whitespace-nowrap pt-1 md:flex lg:gap-7" aria-label="Main">
          <NavLink to="/" className={navLinkClass}>Discover</NavLink>
          <NavLink to="/games" className={navLinkClass}>All games</NavLink>
          <NavLink to="/guides" className={navLinkClass}>Guides</NavLink>
          <NavLink to="/faq" className={state => `max-lg:hidden ${navLinkClass(state)}`}>FAQ</NavLink>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3 sm:gap-5">
          <form role="search" className="hidden min-w-0 items-center gap-2.5 rounded-full bg-card px-4 ring-1 ring-foreground/15 focus-within:ring-2 focus-within:ring-terra sm:flex"
            // Keep typing out of window-level cabinet shortcuts. Keyup still releases held controls.
            onKeyDown={event => event.stopPropagation()}
            onSubmit={event => {
              event.preventDefault();
              const term = String(new FormData(event.currentTarget).get("q") ?? "").trim();
              navigate(term ? `/games?q=${encodeURIComponent(term)}` : "/games");
            }}>
            <Search size={17} className="shrink-0 text-muted-foreground" />
            <input key={location.search} defaultValue={new URLSearchParams(location.search).get("q") ?? ""} name="q" type="search" aria-label="Search games"
              placeholder="Search games" className="h-10 w-44 min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          </form>
          <Link to="/games" className="grid size-9 place-items-center sm:hidden" aria-label="Find games"><Search size={20} /></Link>
          {user && profile ? (
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="Player menu" className="flex items-center gap-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={profile.avatar_url ?? undefined} alt="" />
                  <AvatarFallback className="bg-[#e9daba] font-display font-bold text-foreground">
                    {isGuest ? <UserRound size={18} /> : profile.username[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-28 truncate text-sm font-semibold lg:block">{isGuest ? "Guest" : profile.username}</span>
                <ChevronDown size={15} />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 rounded-2xl border-border bg-card p-1.5 shadow-lg"
              >
                <div className="px-3 py-2">
                  <p className="truncate text-sm font-semibold">
                    {profile.display_name || profile.username}
                  </p>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    @{profile.username} · LV {profile.level}
                  </p>
                </div>
                <DropdownMenuSeparator className="bg-border" />
                {isGuest && <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2.5 font-medium">
                  <Link to={cta.to}>Keep my player card</Link>
                </DropdownMenuItem>}
                <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2.5 font-medium">
                  <Link to={`/creator/${profile.username}`}>
                    <UserRound className="h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2.5 font-medium">
                  <Link to="/uploads">
                    <UploadCloud className="h-4 w-4" />
                    My uploads
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2.5 font-medium">
                  <Link to="/settings">
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                {profile.role === "admin" && (
                  <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2.5 font-medium">
                    <Link to="/admin">
                      <ShieldCheck className="h-4 w-4" />
                      Admin
                    </Link>
                  </DropdownMenuItem>
                )}
                {!isGuest && <DropdownMenuItem
                  onClick={() => void signOut()}
                  className="cursor-pointer rounded-xl py-2.5 font-medium"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              asChild
              className="ml-1.5 rounded-full bg-primary font-semibold hover:bg-primary/90"
            >
              <Link to={cta.to}>{cta.verb}</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default SiteHeader;
