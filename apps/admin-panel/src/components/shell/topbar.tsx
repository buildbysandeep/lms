import { Bell, Search, LogOut, ChevronDown } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

export function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-outline-variant/40 bg-surface-container-lowest/90 px-6 backdrop-blur">
      <div className="flex max-w-lg flex-1 items-center gap-2 rounded-lg bg-surface-container-low px-3">
        <Search className="h-4 w-4 text-on-surface-variant" />
        <input
          className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-on-surface-variant/60"
          placeholder="Search students, teachers, courses..."
        />
        <kbd className="kbd hidden sm:inline-flex">⌘K</kbd>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-tertiary" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-surface-container-low">
              <Avatar>
                {user?.avatarUrl ? <AvatarImage src={user.avatarUrl} /> : null}
                <AvatarFallback>{initials(user?.name ?? "A")}</AvatarFallback>
              </Avatar>
              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold text-on-surface">{user?.name}</p>
                <p className="text-xs text-on-surface-variant">
                  {user?.role?.name ?? "Administrator"}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 text-on-surface-variant" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator className="mx-1 my-1 h-px bg-outline-variant/40" />
            <DropdownMenuItem onSelect={() => navigate("/settings")}>
              Platform Settings
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/audit")}>
              View Audit Logs
            </DropdownMenuItem>
            <DropdownMenuSeparator className="mx-1 my-1 h-px bg-outline-variant/40" />
            <DropdownMenuItem
              onSelect={() => {
                void logout().then(() => navigate("/login"));
              }}
              className="text-error"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
