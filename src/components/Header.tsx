import { Menu, Bell } from 'lucide-react';
import { GitHubSyncIndicator } from './GitHubSyncIndicator';

interface HeaderProps {
  toggleMobile: () => void;
  activeTabName: string;
  activeColorClass?: string;
  onOpenSettings?: () => void;
  onOpenNotifications?: () => void;
}

export function Header({ 
  toggleMobile, 
  activeTabName, 
  activeColorClass = 'text-[var(--text-primary)]',
  onOpenSettings,
  onOpenNotifications
}: HeaderProps) {
  return (
    <header className="h-16 border-b border-[var(--border-color)] flex items-center justify-between px-4 sm:px-6 shrink-0 bg-[var(--bg-main)]/50 backdrop-blur-md sticky top-0 z-10 transition-colors duration-300">
      <div className="flex items-center gap-2">
        <button 
          onClick={toggleMobile}
          className="md:hidden p-2 -ml-2 mr-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors rounded-md hover:bg-zinc-500/10 cursor-pointer"
        >
          <Menu size={20} />
        </button>
        
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[var(--text-secondary)] font-mono text-xs uppercase tracking-wider opacity-60">Archive</span>
          <span className="opacity-20">/</span>
          <span className={`font-medium ${activeColorClass}`}>{activeTabName}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {onOpenNotifications && (
          <button
            type="button"
            onClick={onOpenNotifications}
            title="Custom Notifications & Reminders"
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors rounded-xl hover:bg-zinc-500/10 cursor-pointer relative"
          >
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-black" />
          </button>
        )}
        <GitHubSyncIndicator onOpenSettings={onOpenSettings} />
      </div>
    </header>
  );
}
