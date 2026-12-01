import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  CheckCircle, 
  ListTodo, 
  Book, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  LayoutDashboard, 
  Compass, 
  Wallet, 
  Camera,
  Brain,
  Trophy
} from 'lucide-react';

export const navItems = [
  { name: 'Dashboard', icon: LayoutDashboard, id: 'dashboard', color: 'text-blue-400', bg: 'bg-blue-400/10', indicator: 'bg-blue-400' },
  { name: 'Daily Log', icon: BookOpen, id: 'daily-log', color: 'text-green-400', bg: 'bg-green-400/10', indicator: 'bg-green-400' },
  { name: 'Habit Tracker', icon: CheckCircle, id: 'habit-tracker', color: 'text-emerald-400', bg: 'bg-emerald-400/10', indicator: 'bg-emerald-400' },
  { name: 'Challenges', icon: Trophy, id: 'challenges', color: 'text-yellow-400', bg: 'bg-yellow-400/10', indicator: 'bg-yellow-400' },
  { name: 'Planning', icon: Compass, id: 'planning', color: 'text-indigo-400', bg: 'bg-indigo-400/10', indicator: 'bg-indigo-400' },
  { name: 'Wealth', icon: Wallet, id: 'wealth', color: 'text-amber-400', bg: 'bg-amber-400/10', indicator: 'bg-amber-400' },
  { name: 'Memories', icon: Camera, id: 'memories', color: 'text-purple-400', bg: 'bg-purple-400/10', indicator: 'bg-purple-400' },
  { name: 'Life Checklist', icon: ListTodo, id: 'life-checklist', color: 'text-cyan-400', bg: 'bg-cyan-400/10', indicator: 'bg-cyan-400' },
  { name: 'Rulebook', icon: Book, id: 'rulebook', color: 'text-orange-400', bg: 'bg-orange-400/10', indicator: 'bg-orange-400' },
  { name: 'Knowledge Vault', icon: Brain, id: 'knowledge-vault', color: 'text-rose-400', bg: 'bg-rose-400/10', indicator: 'bg-rose-400' },
];

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (val: boolean) => void;
  activeTab: string;
  setActiveTab: (val: string) => void;
  onSettingsClick?: () => void;
}

export function Sidebar({ 
  isCollapsed, 
  setIsCollapsed, 
  isMobileOpen, 
  setIsMobileOpen,
  activeTab,
  setActiveTab,
  onSettingsClick
}: SidebarProps) {
  
  const SidebarContent = () => (
    <div className="flex flex-col h-full transition-colors duration-300 bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] text-[var(--text-primary)]">
      {/* Header / Logo Area */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--border-color)] shrink-0">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-orange-500/10 flex items-center justify-center shrink-0">
            <div className="w-3 h-3 rounded-full bg-orange-500" />
          </div>
          {(!isCollapsed || isMobileOpen) && (
            <motion.span 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="font-medium whitespace-nowrap tracking-wide text-sm uppercase"
            >
              Life-OS
            </motion.span>
          )}
        </div>
        
        {/* Mobile Close Button */}
        {isMobileOpen && (
          <button 
            onClick={() => setIsMobileOpen(false)}
            className="md:hidden p-2 hover:bg-white/5 rounded-md transition-colors"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto py-6 px-3 flex flex-col gap-1">
        {(!isCollapsed || isMobileOpen) && (
          <div className="px-3 mb-2 text-[10px] font-mono uppercase tracking-widest opacity-50">
            Modules
          </div>
        )}
        
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                if (isMobileOpen) setIsMobileOpen(false);
              }}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative
                ${isActive ? `${item.bg} ${item.color}` : 'hover:bg-zinc-500/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}
              `}
              title={isCollapsed && !isMobileOpen ? item.name : undefined}
            >
              {isActive && (
                <motion.div 
                  layoutId="active-pill"
                  className={`absolute left-0 top-1/4 bottom-1/4 w-1 rounded-r-full ${item.indicator}`}
                />
              )}
              <item.icon size={18} className={`shrink-0 transition-colors ${isActive ? item.color : `opacity-60 group-hover:opacity-100 group-hover:${item.color}`}`} />
              
              {(!isCollapsed || isMobileOpen) && (
                <span className={`text-sm font-medium whitespace-nowrap transition-colors ${isActive ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'}`}>
                  {item.name}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer / Settings */}
      <div className="p-3 border-t border-[var(--border-color)] shrink-0">
        <button 
          onClick={onSettingsClick}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-zinc-500/10 transition-colors w-full group text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Settings size={18} className="shrink-0 opacity-60 group-hover:opacity-100 transition-opacity" />
          {(!isCollapsed || isMobileOpen) && (
            <span className="text-sm font-medium whitespace-nowrap">Settings</span>
          )}
        </button>
      </div>
      
      {/* Desktop Collapse Toggle */}
      <div className="hidden md:flex absolute -right-3 top-20">
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-6 h-6 bg-zinc-900 border border-white/10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors shadow-lg"
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isCollapsed ? 72 : 240 }}
        className="hidden md:block h-screen shrink-0 relative z-20"
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <SidebarContent />
      </motion.aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileOpen(false)}
              className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="md:hidden fixed inset-y-0 left-0 w-64 z-50"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
