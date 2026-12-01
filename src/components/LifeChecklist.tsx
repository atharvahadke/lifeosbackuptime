import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Check, Plus, Target, Globe, Heart, Book, Zap, Star, Trash2, 
  Github, Gamepad2, Tv, Copy, Download, Upload, Edit2, X, 
  Sparkles, FileCode, Search, CheckCircle2, Trophy, Compass,
  Flame, Award, Calendar, ChevronRight, Filter, LayoutGrid,
  ListFilter, ShieldCheck, CheckCheck, BookmarkCheck, ArrowUpRight,
  RefreshCw, AlertCircle
} from 'lucide-react';
import defaultChecklistData from '../../data/life-checklist.json';
import { queueFileForSync, pushAllPendingFiles, subscribeToSync, SyncState, getGitHubConfig } from '../services/githubSync';

export type Category = 
  | 'Travel' 
  | 'Career' 
  | 'Health' 
  | 'Skills' 
  | 'Experiences' 
  | 'Milestone'
  | 'Lifestyle'
  | 'Hobby'
  | 'Entertainment';

export interface ChecklistItem {
  id: string;
  title: string;
  category: Category;
  completed: boolean;
  notes?: string;
  targetDate?: string;
}

export const CATEGORY_THEMES: Record<Category, {
  color: string;
  badge: string;
  borderHover: string;
  glow: string;
  accentBg: string;
  progressGradient: string;
}> = {
  Travel: {
    color: 'text-sky-400',
    badge: 'text-sky-300 bg-sky-500/10 border-sky-500/25',
    borderHover: 'hover:border-sky-500/40',
    glow: 'rgba(56, 189, 248, 0.25)',
    accentBg: 'bg-sky-500/10',
    progressGradient: 'from-sky-500 to-blue-600'
  },
  Career: {
    color: 'text-purple-400',
    badge: 'text-purple-300 bg-purple-500/10 border-purple-500/25',
    borderHover: 'hover:border-purple-500/40',
    glow: 'rgba(192, 132, 252, 0.25)',
    accentBg: 'bg-purple-500/10',
    progressGradient: 'from-purple-500 to-indigo-600'
  },
  Health: {
    color: 'text-emerald-400',
    badge: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
    borderHover: 'hover:border-emerald-500/40',
    glow: 'rgba(52, 211, 153, 0.25)',
    accentBg: 'bg-emerald-500/10',
    progressGradient: 'from-emerald-500 to-teal-600'
  },
  Skills: {
    color: 'text-amber-400',
    badge: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    borderHover: 'hover:border-amber-500/40',
    glow: 'rgba(251, 191, 36, 0.25)',
    accentBg: 'bg-amber-500/10',
    progressGradient: 'from-amber-500 to-orange-600'
  },
  Experiences: {
    color: 'text-rose-400',
    badge: 'text-rose-300 bg-rose-500/10 border-rose-500/25',
    borderHover: 'hover:border-rose-500/40',
    glow: 'rgba(251, 113, 133, 0.25)',
    accentBg: 'bg-rose-500/10',
    progressGradient: 'from-rose-500 to-pink-600'
  },
  Milestone: {
    color: 'text-cyan-400',
    badge: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
    borderHover: 'hover:border-cyan-500/40',
    glow: 'rgba(34, 211, 238, 0.25)',
    accentBg: 'bg-cyan-500/10',
    progressGradient: 'from-cyan-500 to-blue-600'
  },
  Lifestyle: {
    color: 'text-pink-400',
    badge: 'text-pink-300 bg-pink-500/10 border-pink-500/25',
    borderHover: 'hover:border-pink-500/40',
    glow: 'rgba(244, 114, 182, 0.25)',
    accentBg: 'bg-pink-500/10',
    progressGradient: 'from-pink-500 to-rose-600'
  },
  Hobby: {
    color: 'text-yellow-400',
    badge: 'text-yellow-300 bg-yellow-500/10 border-yellow-500/25',
    borderHover: 'hover:border-yellow-500/40',
    glow: 'rgba(250, 204, 21, 0.25)',
    accentBg: 'bg-yellow-500/10',
    progressGradient: 'from-yellow-500 to-amber-600'
  },
  Entertainment: {
    color: 'text-indigo-400',
    badge: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/25',
    borderHover: 'hover:border-indigo-500/40',
    glow: 'rgba(129, 140, 248, 0.25)',
    accentBg: 'bg-indigo-500/10',
    progressGradient: 'from-indigo-500 to-purple-600'
  },
};

export const CATEGORY_ICONS: Record<Category, any> = {
  Travel: Globe,
  Career: Target,
  Health: Heart,
  Skills: Book,
  Experiences: Zap,
  Milestone: Star,
  Lifestyle: Sparkles,
  Hobby: Gamepad2,
  Entertainment: Tv,
};

const ALL_CATEGORIES: Category[] = [
  'Travel',
  'Career',
  'Health',
  'Skills',
  'Experiences',
  'Milestone',
  'Lifestyle',
  'Hobby',
  'Entertainment'
];

const STORAGE_KEY = 'lifeos_checklist_master';

export function LifeChecklist() {
  // Load checklist items from localStorage or fallback to default json
  const [items, setItems] = useState<ChecklistItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.items) && parsed.items.length > 0) {
          return parsed.items;
        } else if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (defaultChecklistData.items || []) as ChecklistItem[];
  });

  const [filter, setFilter] = useState<'All' | 'Active' | 'Completed'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [celebratingId, setCelebratingId] = useState<string | null>(null);

  // Modals state
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    lastSyncedAt: null,
    lastCommitSha: null,
    lastSyncMessage: null,
    pendingFiles: [],
    errorMessage: null,
    isExampleToken: true,
  });
  const [isPushing, setIsPushing] = useState(false);
  const [pushNotice, setPushNotice] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToSync(setSyncState);
  }, []);

  // Form state for creating/editing item
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<Category>('Experiences');
  const [formNotes, setFormNotes] = useState('');

  // Persistence helper
  const saveChecklistItems = (newItems: ChecklistItem[]) => {
    setItems(newItems);
    try {
      const payload = { items: newItems };
      const serialized = JSON.stringify(payload, null, 2);
      localStorage.setItem(STORAGE_KEY, serialized);
      localStorage.setItem('life_checklist_items', serialized);
      queueFileForSync('data/life-checklist.json');
    } catch (e) {
      console.error(e);
    }
  };

  const handlePushToGitHub = async () => {
    setIsPushing(true);
    setPushNotice(null);
    try {
      queueFileForSync('data/life-checklist.json');
      const success = await pushAllPendingFiles();
      const cfg = getGitHubConfig();
      if (success) {
        setPushNotice(cfg.token && !cfg.token.includes('example') 
          ? 'Successfully committed and pushed to GitHub!' 
          : 'Verified changes! (Note: Replace example token in Settings to push live to GitHub)');
      } else {
        setPushNotice('Push failed: Please verify your GitHub token and repository access.');
      }
    } catch (err: any) {
      setPushNotice(`Error: ${err?.message || 'Sync failed'}`);
    } finally {
      setIsPushing(false);
    }
  };

  const completedCount = items.filter(i => i.completed).length;
  const totalCount = items.length;
  const progress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  // Category breakdown stats
  const categoryStats = useMemo(() => {
    return ALL_CATEGORIES.map(cat => {
      const catItems = items.filter(i => i.category === cat);
      const done = catItems.filter(i => i.completed).length;
      return {
        category: cat,
        total: catItems.length,
        completed: done,
        pct: catItems.length > 0 ? Math.round((done / catItems.length) * 100) : 0,
      };
    }).filter(s => s.total > 0);
  }, [items]);

  // Filtered items based on tab status, category selection, and search query
  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return items.filter(item => {
      if (filter === 'Active' && item.completed) return false;
      if (filter === 'Completed' && !item.completed) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (q) {
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesCat = item.category.toLowerCase().includes(q);
        const matchesNotes = item.notes ? item.notes.toLowerCase().includes(q) : false;
        return matchesTitle || matchesCat || matchesNotes;
      }
      return true;
    });
  }, [items, filter, categoryFilter, searchQuery]);

  const toggleItem = (id: string) => {
    const item = items.find(i => i.id === id);
    const willBeCompleted = item ? !item.completed : false;

    if (willBeCompleted) {
      setCelebratingId(id);
      setTimeout(() => setCelebratingId(null), 1800);
    }

    const updated = items.map(i => 
      i.id === id ? { ...i, completed: !i.completed } : i
    );
    saveChecklistItems(updated);
  };

  const deleteItem = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (confirm('Delete this goal from your life checklist?')) {
      const updated = items.filter(item => item.id !== id);
      saveChecklistItems(updated);
    }
  };

  const handleOpenCreateModal = (preselectedCat?: Category) => {
    setEditingItemId(null);
    setFormTitle('');
    setFormNotes('');
    setFormCategory(preselectedCat || (categoryFilter !== 'All' ? (categoryFilter as Category) : 'Experiences'));
    setIsItemModalOpen(true);
  };

  const handleOpenEditModal = (item: ChecklistItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingItemId(item.id);
    setFormTitle(item.title);
    setFormCategory(item.category);
    setFormNotes(item.notes || '');
    setIsItemModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingItemId) {
      const updated = items.map(item => {
        if (item.id === editingItemId) {
          return {
            ...item,
            title: formTitle.trim(),
            category: formCategory,
            notes: formNotes.trim() ? formNotes.trim() : undefined,
          };
        }
        return item;
      });
      saveChecklistItems(updated);
    } else {
      const numericIds = items.map(i => Number(i.id)).filter(n => !isNaN(n));
      const nextId = numericIds.length > 0 ? String(Math.max(...numericIds) + 1) : String(Date.now());

      const newItem: ChecklistItem = {
        id: nextId,
        title: formTitle.trim(),
        category: formCategory,
        completed: false,
        notes: formNotes.trim() ? formNotes.trim() : undefined,
      };
      saveChecklistItems([newItem, ...items]);
    }

    setIsItemModalOpen(false);
  };

  const generateJson = () => {
    return JSON.stringify({ items }, null, 2);
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(generateJson()).then(() => {
      setQuickCopied(true);
      setIsCopied(true);
      setTimeout(() => {
        setQuickCopied(false);
        setIsCopied(false);
      }, 2000);
    });
  };

  const downloadJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(generateJson());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `life-checklist.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && Array.isArray(parsed.items)) {
          saveChecklistItems(parsed.items);
          setIsJsonModalOpen(false);
        } else if (Array.isArray(parsed)) {
          saveChecklistItems(parsed);
          setIsJsonModalOpen(false);
        } else {
          alert('Invalid format: JSON must contain an "items" array.');
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-8 max-w-6xl mx-auto w-full pb-20"
    >
      {/* HERO SECTION: MIND-BLOWING BUCKET LIST CONTROL DECK */}
      <div className="relative rounded-3xl overflow-hidden border border-white/12 bg-gradient-to-br from-[#121320] via-[#0e0f17] to-[#0a0a0f] p-6 sm:p-8 md:p-10 shadow-2xl">
        {/* Dynamic Glowing Aurora Orbs */}
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-cyan-500/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute top-1/2 right-0 w-96 h-96 bg-purple-500/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-64 h-64 bg-emerald-500/10 rounded-full blur-[90px] pointer-events-none" />

        {/* Top Header Row */}
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500/20 via-indigo-500/20 to-purple-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shadow-lg shadow-cyan-500/20">
                <Target size={28} className="animate-pulse" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-cyan-500 border-2 border-black"></span>
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight">
                  Life Checklist
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-[11px] font-semibold tracking-wider uppercase">
                  Bucket List
                </span>
              </div>
              <p className="text-zinc-300 text-xs sm:text-sm mt-1 flex items-center gap-2">
                <span>The grand architecture of your aspirations, milestones & dreams.</span>
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
            {/* GitHub sync */}
            <a 
              href="https://github.com/atharvahadke/LifeOS-atharva/blob/main/data/life-checklist.json" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/12 hover:border-white/20 rounded-2xl text-zinc-200 hover:text-white transition-all shadow-sm flex items-center justify-center group" 
              title="Open source data on GitHub"
            >
              <Github size={18} className="group-hover:scale-110 transition-transform" />
            </a>

            {/* Quick Copy JSON */}
            <button
              onClick={handleCopyJson}
              className="px-3.5 py-2.5 bg-white/5 hover:bg-cyan-500/15 border border-white/12 hover:border-cyan-500/40 rounded-2xl text-zinc-200 hover:text-cyan-300 transition-all shadow-sm flex items-center gap-2 text-xs font-semibold"
              title="Copy checklist JSON"
            >
              {quickCopied ? (
                <>
                  <Check size={16} className="text-emerald-400" />
                  <span className="text-emerald-400 font-mono">Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={16} />
                  <span className="font-mono">JSON</span>
                </>
              )}
            </button>

            {/* Data Sync / Import */}
            <button
              onClick={() => setIsJsonModalOpen(true)}
              className="px-3.5 py-2.5 bg-white/5 hover:bg-purple-500/15 border border-white/12 hover:border-purple-500/40 rounded-2xl text-zinc-200 hover:text-purple-300 transition-all shadow-sm flex items-center gap-2 text-xs font-semibold"
              title="Sync & Backup"
            >
              <FileCode size={16} />
              <span className="font-mono">Sync</span>
            </button>

            {/* Add Goal Button */}
            <button
              onClick={() => handleOpenCreateModal()}
              className="flex items-center gap-2 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 active:scale-95 text-black px-4 py-2.5 rounded-2xl transition-all font-bold text-xs sm:text-sm shadow-lg shadow-cyan-500/25 ml-auto md:ml-0"
            >
              <Plus size={18} strokeWidth={2.8} />
              <span>Add Goal</span>
            </button>
          </div>
        </div>

        {/* Hero Metrics & Master Progress Bar */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-2">
          {/* Master Progress Radial / Metric */}
          <div className="sm:col-span-2 bg-[#121320]/80 backdrop-blur-md border border-white/10 rounded-2xl p-5 flex flex-col justify-between shadow-inner">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                  <Trophy size={18} />
                </div>
                <div>
                  <h4 className="text-xs uppercase font-mono tracking-widest text-zinc-400">Total Completion</h4>
                  <span className="text-xs text-zinc-300">Conquered life milestones</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-3xl sm:text-4xl font-mono font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-300 to-indigo-300">
                  {progress}%
                </span>
              </div>
            </div>

            {/* Multi-layered progress track */}
            <div className="w-full">
              <div className="h-3 w-full bg-zinc-900/90 rounded-full overflow-hidden p-0.5 border border-white/10 relative">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 rounded-full shadow-[0_0_12px_rgba(34,211,238,0.5)]"
                />
              </div>
              <div className="flex justify-between items-center text-[11px] font-mono text-zinc-400 mt-2">
                <span>{completedCount} Dreams Manifested</span>
                <span>{totalCount - completedCount} Left to Chase</span>
              </div>
            </div>
          </div>

          {/* Quick Snapshot Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#121320]/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-center shadow-inner">
              <div className="flex items-center gap-2 text-emerald-400 mb-1">
                <CheckCircle2 size={16} />
                <span className="text-[10px] uppercase font-mono tracking-wider font-semibold">Done</span>
              </div>
              <span className="text-2xl sm:text-3xl font-bold font-mono text-white">{completedCount}</span>
              <span className="text-[11px] text-zinc-400 mt-0.5">Checked off</span>
            </div>

            <div className="bg-[#121320]/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-center shadow-inner">
              <div className="flex items-center gap-2 text-cyan-400 mb-1">
                <Flame size={16} />
                <span className="text-[10px] uppercase font-mono tracking-wider font-semibold">In Scope</span>
              </div>
              <span className="text-2xl sm:text-3xl font-bold font-mono text-white">{totalCount}</span>
              <span className="text-[11px] text-zinc-400 mt-0.5">Total quests</span>
            </div>
          </div>
        </div>

        {/* Mini Category Chips Bar (Quick category overview) */}
        <div className="relative z-10 flex items-center gap-2 overflow-x-auto pt-5 mt-2 border-t border-white/5 pb-1 scrollbar-none">
          <span className="text-[11px] font-mono uppercase text-zinc-400 tracking-wider shrink-0 flex items-center gap-1.5 mr-1">
            <Compass size={14} className="text-cyan-400" /> Realms:
          </span>
          {categoryStats.map(stat => {
            const theme = CATEGORY_THEMES[stat.category as Category];
            const Icon = CATEGORY_ICONS[stat.category as Category] || Target;
            const isCurrent = categoryFilter === stat.category;

            return (
              <button
                key={stat.category}
                onClick={() => setCategoryFilter(isCurrent ? 'All' : stat.category)}
                className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                  isCurrent 
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-white shadow-sm shadow-cyan-500/20' 
                    : 'bg-white/5 border-white/10 text-zinc-300 hover:text-white hover:border-white/20'
                }`}
              >
                <Icon size={13} className={theme.color} />
                <span>{stat.category}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/10 text-zinc-300 font-bold">
                  {stat.completed}/{stat.total}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* FILTER & INTERACTION CONTROL DECK */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-[#101018] border border-white/10 rounded-2xl p-4 shadow-sm">
        {/* Search Bar */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={17} />
          <input 
            type="text"
            placeholder="Search bucket list aspirations, notes, keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-900/90 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-400 transition-all shadow-inner"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-1"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1.5 rounded-xl border border-white/5 shrink-0 overflow-x-auto">
          {(['All', 'Active', 'Completed'] as const).map(f => {
            const count = f === 'All' ? items.length : f === 'Active' ? (items.length - completedCount) : completedCount;
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  filter === f 
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-black font-bold shadow-md shadow-cyan-500/20' 
                    : 'text-zinc-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <span>{f}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${filter === f ? 'bg-black/20 text-black' : 'bg-white/10 text-zinc-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Category Dropdown */}
        <div className="shrink-0 flex items-center gap-2">
          <select 
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full md:w-auto bg-zinc-900 border border-white/10 text-zinc-200 text-xs font-semibold rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-cyan-400 cursor-pointer shadow-inner"
          >
            <option value="All">All Categories ({items.length})</option>
            {ALL_CATEGORIES.map(cat => {
              const count = items.filter(i => i.category === cat).length;
              return (
                <option key={cat} value={cat}>{cat} ({count})</option>
              );
            })}
          </select>
        </div>
      </div>

      {/* DYNAMIC CHECKLIST CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5">
        <AnimatePresence mode="popLayout">
          {filteredItems.map((item) => {
            const theme = CATEGORY_THEMES[item.category] || CATEGORY_THEMES.Experiences;
            const Icon = CATEGORY_ICONS[item.category] || Target;
            const isCelebrating = celebratingId === item.id;

            return (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                key={item.id}
                className={`
                  group relative flex flex-col p-5 sm:p-6 rounded-3xl border transition-all duration-300 overflow-hidden
                  ${item.completed 
                    ? 'bg-[#0d0d14]/90 border-white/10 opacity-80 hover:opacity-100 hover:border-emerald-500/30' 
                    : 'bg-[#10111a] border-white/12 hover:border-cyan-400/40 hover:shadow-xl hover:shadow-cyan-500/10'}
                `}
              >
                {/* Glow accent in top right */}
                <div 
                  className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-2xl pointer-events-none transition-opacity duration-300"
                  style={{
                    backgroundColor: item.completed ? 'rgba(16, 185, 129, 0.12)' : theme.glow
                  }}
                />

                {/* Celebration confetti particle effect when clicked */}
                {isCelebrating && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-emerald-500/15 backdrop-blur-[1px] flex items-center justify-center z-20 pointer-events-none"
                  >
                    <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-black font-bold font-mono text-xs shadow-lg shadow-emerald-500/40 flex items-center gap-2">
                      <Sparkles size={16} />
                      <span>GOAL ACCOMPLISHED!</span>
                    </div>
                  </motion.div>
                )}

                <div className="relative z-10 flex items-start gap-4">
                  {/* Custom Checkbox Button */}
                  <button
                    onClick={() => toggleItem(item.id)}
                    aria-label={`Mark ${item.title} as ${item.completed ? 'incomplete' : 'complete'}`}
                    className={`
                      mt-0.5 w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 border-2
                      ${item.completed 
                        ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 border-emerald-400 text-black shadow-md shadow-emerald-500/30 scale-105' 
                        : 'border-zinc-500 hover:border-cyan-400 bg-zinc-900/80 text-transparent hover:scale-105 hover:bg-zinc-800'}
                    `}
                  >
                    <Check 
                      size={16} 
                      strokeWidth={3.8} 
                      className={item.completed ? 'opacity-100 scale-100' : 'opacity-0 scale-50 transition-all'} 
                    />
                  </button>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={`text-base sm:text-lg font-semibold transition-all duration-200 leading-snug ${item.completed ? 'text-zinc-400 line-through' : 'text-zinc-100 group-hover:text-white'}`}>
                        {item.title}
                      </h3>
                    </div>

                    {/* Optional Note / Details */}
                    {item.notes && (
                      <p className="text-xs text-zinc-400 mt-2 bg-white/5 p-2.5 rounded-xl border border-white/5 font-sans leading-relaxed">
                        {item.notes}
                      </p>
                    )}
                    
                    {/* Card Footer: Category Pill & Actions */}
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5">
                      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono uppercase tracking-wider font-semibold ${theme.badge}`}>
                        <Icon size={13} />
                        <span>{item.category}</span>
                      </div>
                      
                      {/* Action Controls */}
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={(e) => handleOpenEditModal(item, e)}
                          className="p-2 text-zinc-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded-xl transition-all"
                          title="Edit aspiration"
                        >
                          <Edit2 size={15} />
                        </button>

                        <button 
                          onClick={(e) => deleteItem(item.id, e)}
                          className="p-2 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
                          title="Delete aspiration"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Empty State */}
        {filteredItems.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-zinc-400 bg-[#101018] border border-dashed border-white/12 rounded-3xl p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-4 shadow-lg shadow-cyan-500/10">
              <Compass size={32} />
            </div>
            <h3 className="text-zinc-100 font-bold text-lg mb-1">No aspirations match your filter</h3>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-md mb-6">
              Dream bigger or adjust your search keywords. Every great journey starts with a single written goal.
            </p>
            <button
              onClick={() => handleOpenCreateModal()}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-400 to-blue-500 text-black rounded-xl text-xs font-bold hover:brightness-110 active:scale-95 transition-all shadow-md shadow-cyan-500/25"
            >
              <Plus size={16} strokeWidth={2.8} />
              <span>Create New Quest</span>
            </button>
          </div>
        )}
      </div>

      {/* CREATE / EDIT ITEM MODAL */}
      <AnimatePresence>
        {isItemModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[#121320] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl relative overflow-hidden"
            >
              {/* Modal Glow Accent */}
              <div className="absolute -top-24 -right-24 w-52 h-52 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 flex items-center justify-center font-bold shadow-md shadow-cyan-500/15">
                    <Sparkles size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {editingItemId ? 'Edit Life Goal' : 'Forge New Aspiration'}
                    </h3>
                    <p className="text-xs text-zinc-400 font-mono">
                      Target: data/life-checklist.json
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsItemModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveItem} className="flex flex-col gap-4.5 mt-5">
                {/* Category Select */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
                    Category / Realm
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {ALL_CATEGORIES.map(cat => {
                      const Icon = CATEGORY_ICONS[cat];
                      const isSelected = formCategory === cat;
                      const theme = CATEGORY_THEMES[cat];
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFormCategory(cat)}
                          className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs font-medium transition-all ${
                            isSelected 
                              ? `${theme.badge} border-cyan-400 font-bold shadow-sm` 
                              : 'bg-zinc-900/90 border-white/10 text-zinc-400 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <Icon size={14} className={theme.color} />
                          <span className="truncate">{cat}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                    Aspiration / Milestone Goal
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Scuba dive in the Great Barrier Reef, Skydiving in Dubai..."
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/12 rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-400 shadow-inner"
                  />
                </div>

                {/* Optional Note / Vision */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                    Vision Note / Details (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Add motivation, equipment needed, destination, or milestone criteria..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/12 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-400 shadow-inner resize-none"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsItemModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:bg-white/5 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 active:scale-95 text-black rounded-xl text-xs font-bold transition-all shadow-md shadow-cyan-500/25 flex items-center gap-1.5"
                  >
                    <Check size={15} strokeWidth={2.8} />
                    <span>{editingItemId ? 'Save Changes' : 'Save Aspiration'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FULL JSON SYNC MODAL */}
      <AnimatePresence>
        {isJsonModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[#121320] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300 flex items-center justify-center">
                    <FileCode size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Life Checklist Sync & Export</h3>
                    <p className="text-xs text-zinc-400 font-mono mt-0.5">
                      Target: data/life-checklist.json
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsJsonModalOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <button 
                  onClick={handlePushToGitHub}
                  disabled={isPushing}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 disabled:opacity-50 text-black rounded-xl text-xs font-bold shadow-md shadow-cyan-500/20 transition-all cursor-pointer"
                  title="Push data/life-checklist.json directly to GitHub repository"
                >
                  {isPushing ? (
                    <RefreshCw size={14} className="animate-spin text-black" />
                  ) : (
                    <Github size={14} className="text-black" />
                  )}
                  <span>{isPushing ? 'PUSHING TO GITHUB...' : 'PUSH TO GITHUB'}</span>
                </button>

                <button 
                  onClick={handleCopyJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-semibold border border-white/10 transition-all"
                >
                  {isCopied ? <Check size={14} strokeWidth={2.8} className="text-emerald-400" /> : <Copy size={14} />}
                  <span>{isCopied ? 'COPIED TO CLIPBOARD' : 'COPY JSON'}</span>
                </button>

                <button 
                  onClick={downloadJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10"
                >
                  <Download size={14} />
                  DOWNLOAD FILE
                </button>

                <label className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10 cursor-pointer">
                  <Upload size={14} />
                  <span>IMPORT JSON</span>
                  <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>

              {pushNotice && (
                <div className={`p-3 rounded-xl mb-4 text-xs flex items-center gap-2.5 border ${
                  pushNotice.includes('Success') 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}>
                  {pushNotice.includes('Success') ? (
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle size={16} className="text-amber-400 shrink-0" />
                  )}
                  <span>{pushNotice}</span>
                </div>
              )}
              
              <div className="relative group">
                <pre className="w-full bg-zinc-950/90 text-cyan-300 font-mono text-xs rounded-2xl p-5 overflow-x-auto max-h-[340px] border border-white/10 leading-relaxed shadow-inner">
                  {generateJson()}
                </pre>
              </div>
              
              <p className="text-zinc-400 text-xs mt-4">
                Changes persist automatically in local storage. Use the copy button to commit updates to your repository on GitHub.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
