import { BookOpen, Brain, Compass, Flame, Home, LineChart, Target } from 'lucide-react';

export type NavTab = 'dashboard' | 'foundations' | 'learn' | 'practice' | 'daily' | 'simulator' | 'progress';

interface TopNavProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onStartDiagnostic: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; mobileLabel: string; icon: typeof Home }> = [
  { id: 'dashboard', label: 'World Map', mobileLabel: 'Map', icon: Home },
  { id: 'foundations', label: 'Lab', mobileLabel: 'Lab', icon: Brain },
  { id: 'learn', label: 'Learn', mobileLabel: 'Learn', icon: BookOpen },
  { id: 'practice', label: 'Drill', mobileLabel: 'Drill', icon: Target },
  { id: 'daily', label: 'Daily', mobileLabel: 'Daily', icon: Flame },
  { id: 'simulator', label: 'Exam', mobileLabel: 'Exam', icon: Compass },
  { id: 'progress', label: 'Plan', mobileLabel: 'Plan', icon: LineChart },
];

export function TopNav({ activeTab, onNavigate, onStartDiagnostic }: TopNavProps) {
  return (
    <>
      <header className="sticky top-0 z-40 h-14 md:h-16 border-b border-[#EDE4D8] bg-[#FFF9F2]/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-[#26234C] transition-colors hover:text-[#6344C6] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6344C6] rounded-md"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
              <circle cx="12" cy="12" r="10.5" fill="#F0EBFF" stroke="#C2B1FA" strokeWidth="1.5" />
              <path
                d="M12 5.2L13.9 9.7L18.8 10.1L15.1 13.3L16.2 18.1L12 15.5L7.8 18.1L8.9 13.3L5.2 10.1L10.1 9.7L12 5.2Z"
                fill="#7C5CE6"
              />
            </svg>
            <span>SAT QUEST</span>
          </button>

          {/* Zone 2: 7 concise single-line text links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4 lg:gap-6">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6344C6] rounded-sm ${
                    active ? 'text-[#352275]' : 'text-[#6C6E8A] hover:text-[#26234C]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[15px] h-[3px] rounded-full bg-[#7C5CE6]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary action */}
          <button
            type="button"
            onClick={onStartDiagnostic}
            className="rounded-xl bg-[#6344C6] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#5235B0] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6344C6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF9F2]"
          >
            Diagnostic
          </button>
        </div>
      </header>

      {/* Mobile thumb-friendly bottom navigation (56px height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[56px] items-center justify-around border-t border-[#EDE4D8] bg-[#FFF9F2]/95 px-0.5 backdrop-blur md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex min-w-[44px] flex-1 max-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active ? 'bg-[#F0EBFF] text-[#352275]' : 'text-[#6C6E8A]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
