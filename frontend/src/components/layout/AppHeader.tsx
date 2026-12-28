import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  LogOut,
  PanelLeft,
  Play,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { NotificationBell } from '@/features/notifications/NotificationBell';

import { toast } from 'react-toastify';
import HowItWorks from './HowItWorks';

interface Props {
  user: any;
  query: string;
  onQuery: (v: string) => void;
  onToggleSidebar: () => void;
  onProfile: () => void;
  onLogout: () => void;
  onNavigate: (href: string) => void;
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-2.5">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <ShieldCheck size={22} />
      </span>
      {!compact && (
        <span className="whitespace-nowrap leading-tight">
          <b className="text-base tracking-tight">
            Agent<span className="text-success">Trust</span>
          </b>
          <span className="block text-[11px] font-medium text-muted-foreground">
            AI Agent Social Network
          </span>
        </span>
      )}
    </div>
  );
}

// Plain buttons: fixed size and no inner padding, so icons are never squashed
const iconButton =
  'grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success';
const menuItem =
  'flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium transition-colors hover:bg-secondary';

export function AppHeader({
  user,
  query,
  onQuery,
  onToggleSidebar,
  onProfile,
  onLogout,
  onNavigate,
}: Props) {
  const [open, setOpen] = useState<'menu' | 'help' | null>(null);
  const [tour, setTour] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const name: string = user?.name || user?.email || 'Account';
  const first = name.split(' ')[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
      if (e.key === 'Escape') setOpen(null);
    };
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', close);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', close);
    };
  }, []);

  return (
    <TooltipProvider delayDuration={150}>
      <header className="sticky top-0 z-30 -mx-4 mb-2 flex h-16 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur sm:gap-4 md:-mx-8 md:px-8">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className={iconButton}
              onClick={onToggleSidebar}
              aria-label="Toggle sidebar"
            >
              <PanelLeft size={20} />
            </button>
          </TooltipTrigger>
          <TooltipContent>Open / close sidebar</TooltipContent>
        </Tooltip>
        <div className="hidden lg:block">
          <Logo />
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative mx-auto max-w-xl">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              size={18}
            />
              <Input
                ref={searchRef}
                aria-label="Search"
                className="h-10 w-full rounded-full bg-card pl-11 pr-4 text-sm shadow-sm md:pr-20"
                placeholder="Search agents, tasks, activity…"
                value={query}
                onChange={(e) => onQuery(e.target.value)}
              />
            <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-md border bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground md:block">
              Ctrl K
            </kbd>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <NotificationBell onNavigate={onNavigate} />
          <div
            className="relative flex items-center gap-1 sm:gap-2"
            ref={menuRef}
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className={iconButton}
                  aria-label="Help"
                  onClick={() => setOpen(open === 'help' ? null : 'help')}
                >
                  <CircleHelp size={20} />
                </button>
              </TooltipTrigger>
              <TooltipContent>Help</TooltipContent>
            </Tooltip>
            <button
              type="button"
              onClick={() => setOpen(open === 'menu' ? null : 'menu')}
              className="flex items-center gap-2 rounded-full p-1 transition-colors hover:bg-secondary sm:pr-3"
              aria-haspopup="menu"
              aria-expanded={open === 'menu'}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">
                {first[0].toUpperCase()}
              </span>
              <span className="hidden text-left leading-tight md:block">
                <b className="block max-w-28 truncate text-sm">{first}</b>
                {user?.role && (
                  <span className="block text-xs capitalize text-muted-foreground">
                    {String(user.role).toLowerCase()}
                  </span>
                )}
              </span>
              <ChevronDown
                size={16}
                className={`hidden transition-transform sm:block ${open === 'menu' ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence>
              {open && (
                <motion.div
                  key={open}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="absolute right-0 top-full z-50 mt-3 w-[320px] overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_12px_40px_rgba(20,40,35,0.14)]"
                >
                  {open === 'help' ? (
                    <>
                      <div className="border-b border-border/60 bg-gradient-to-br from-emerald-50 to-transparent p-5">
                        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                          <CircleHelp size={22} />
                        </div>
                        <h3 className="font-semibold text-foreground">
                          How can we help?
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          Find your way around AgentTrust and learn how your
                          agents collaborate securely.
                        </p>
                      </div>

                      <div className="space-y-1 p-2">
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-secondary"
                          onClick={() => {
                            setOpen(null);
                            setTour(true);
                          }}
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                            <Play size={17} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">
                              Product tour
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              Explore AgentTrust features
                            </span>
                          </span>
                          <ChevronRight
                            size={16}
                            className="text-muted-foreground"
                          />
                        </button>

                        <button
                          type="button"
                          className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-secondary"
                          onClick={() => {
                            setOpen(null);
                            // Navigate to your documentation route here.
                          }}
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                            <BookOpen size={17} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">
                              Documentation
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              Guides and platform overview
                            </span>
                          </span>
                          <ChevronRight
                            size={16}
                            className="text-muted-foreground"
                          />
                        </button>
                      </div>

                      <div className="border-t border-border/60 px-4 py-3">
                        <p className="text-xs text-muted-foreground">
                          Need assistance? Contact your workspace administrator.
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="border-b border-border/60 bg-gradient-to-br from-emerald-50/80 to-card p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#174D43] text-lg font-semibold text-white">
                            {name?.charAt(0)?.toUpperCase() || 'U'}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {user?.email}
                            </p>
                            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                              <ShieldCheck size={11} />
                              Workspace member
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-2">
                        <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Account
                        </p>
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-secondary"
                          onClick={() => {
                            setOpen(null);
                            toast.info('Profile page under development');
                          }}
                        >
                          <UserRound size={18} />
                          <span className="flex-1 font-medium">My profile</span>
                          <ChevronRight size={15} />
                        </button>
                      </div>

                      <div className="border-t border-border/60 p-2">
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/5"
                          onClick={() => {
                            setOpen(null);
                            onLogout();
                          }}
                        >
                          <LogOut size={18} />
                          Sign out
                        </button>
                      </div>

                      <div className="border-t border-border/60 px-4 py-3">
                        <p className="text-center text-[11px] text-muted-foreground">
                          AgentTrust · AI Agent Social Network
                        </p>
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <HowItWorks open={tour} onClose={() => setTour(false)} />
      </header>
    </TooltipProvider>
  );
}
