import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  Plus,
  Flame,
  Calendar,
  Gift,
  Check,
  Edit2,
  Trash2,
  X,
  Sparkles,
  Clock,
  CheckCircle2,
  Award,
  Github,
  Copy,
  Download,
  Upload,
  FileCode,
  Search,
  Filter,
  CheckCheck,
  TrendingUp,
  RotateCcw,
  RefreshCw,
  Zap,
  Target,
  Sparkle
} from 'lucide-react';
import initialChallengesData from '../../data/challenges.json';
import { getGitHubConfig, queueFileForSync, pushAllPendingFiles, subscribeToSync, SyncState } from '../services/githubSync';

export interface Challenge {
  id: string;
  title: string;
  description: string;
  category: 'fitness' | 'focus' | 'detox' | 'learning' | 'wealth' | 'life';
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  reward: string;
  rewardClaimed: boolean;
  completedDates: string[]; // Array of YYYY-MM-DD
  createdAt: string;
}

const STORAGE_KEY = 'lifeos_challenges_master';

const CATEGORY_STYLES: Record<
  Challenge['category'],
  { label: string; badge: string; bar: string; dot: string; glow: string; border: string; accentText: string }
> = {
  fitness: {
    label: 'Fitness',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    bar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
    dot: 'bg-emerald-500',
    glow: 'rgba(16, 185, 129, 0.25)',
    border: 'hover:border-emerald-500/40',
    accentText: 'text-emerald-400',
  },
  focus: {
    label: 'Focus',
    badge: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25',
    bar: 'bg-gradient-to-r from-indigo-500 to-blue-400',
    dot: 'bg-indigo-500',
    glow: 'rgba(99, 102, 241, 0.25)',
    border: 'hover:border-indigo-500/40',
    accentText: 'text-indigo-400',
  },
  detox: {
    label: 'Detox',
    badge: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
    bar: 'bg-gradient-to-r from-rose-500 to-pink-400',
    dot: 'bg-rose-500',
    glow: 'rgba(244, 63, 94, 0.25)',
    border: 'hover:border-rose-500/40',
    accentText: 'text-rose-400',
  },
  learning: {
    label: 'Learning',
    badge: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25',
    bar: 'bg-gradient-to-r from-cyan-500 to-sky-400',
    dot: 'bg-cyan-500',
    glow: 'rgba(6, 182, 212, 0.25)',
    border: 'hover:border-cyan-500/40',
    accentText: 'text-cyan-400',
  },
  wealth: {
    label: 'Wealth',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    bar: 'bg-gradient-to-r from-amber-500 to-yellow-400',
    dot: 'bg-amber-500',
    glow: 'rgba(245, 158, 11, 0.25)',
    border: 'hover:border-amber-500/40',
    accentText: 'text-amber-400',
  },
  life: {
    label: 'Life',
    badge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25',
    bar: 'bg-gradient-to-r from-yellow-500 to-orange-400',
    dot: 'bg-yellow-500',
    glow: 'rgba(234, 179, 8, 0.25)',
    border: 'hover:border-yellow-500/40',
    accentText: 'text-yellow-400',
  },
};

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function getDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  if (!startDate || !endDate || startDate > endDate) return dates;
  let curr = startDate;
  let guard = 0;
  while (curr <= endDate && guard < 366) {
    dates.push(curr);
    curr = addDays(curr, 1);
    guard++;
  }
  return dates;
}

function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function calculateStreaks(allDates: string[], completedDates: string[], todayStr: string) {
  const completedSet = new Set(completedDates);
  let bestStreak = 0;
  let running = 0;

  for (const d of allDates) {
    if (completedSet.has(d)) {
      running++;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }

  // Current streak: count backwards from today (or endDate if past)
  let currentStreak = 0;
  const relevantDates = allDates.filter((d) => d <= todayStr);
  for (let i = relevantDates.length - 1; i >= 0; i--) {
    const d = relevantDates[i];
    if (completedSet.has(d)) {
      currentStreak++;
    } else if (i === relevantDates.length - 1 && d === todayStr) {
      // Today not checked in yet — don't break yesterday's streak
      continue;
    } else {
      break;
    }
  }

  return { currentStreak, bestStreak };
}

export function Challenges() {
  const todayStr = getTodayStr();

  const [challenges, setChallenges] = useState<Challenge[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
        if (parsed && Array.isArray(parsed.challenges)) return parsed.challenges;
      }
    } catch (e) {
      console.error('Failed to load challenges from localStorage', e);
    }
    const fallback = (initialChallengesData as any)?.challenges;
    return Array.isArray(fallback) ? fallback : [];
  });

  const [filter, setFilter] = useState<'all' | 'active' | 'upcoming' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);
  const [celebratingId, setCelebratingId] = useState<string | null>(null);

  // GitHub Sync State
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

  const ghConfig = getGitHubConfig();
  const githubUrl = `https://github.com/${ghConfig.owner || 'atharvahadke'}/${ghConfig.repo || 'LifeOS-atharva'}/blob/${ghConfig.branch || 'main'}/data/challenges.json`;

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Challenge['category']>('focus');
  const [durationMode, setDurationMode] = useState<'preset' | 'custom'>('preset');
  const [presetDays, setPresetDays] = useState<number>(7);
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(addDays(todayStr, 6));
  const [reward, setReward] = useState('');

  // Persist to localStorage (auto-triggers GitHub sync via global interceptor)
  const saveChallenges = (newChallenges: Challenge[]) => {
    setChallenges(newChallenges);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ challenges: newChallenges }, null, 2));
    } catch (e) {
      console.error('Failed to save challenges', e);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('focus');
    setDurationMode('preset');
    setPresetDays(7);
    setStartDate(todayStr);
    setEndDate(addDays(todayStr, 6));
    setReward('');
    setIsModalOpen(true);
  };

  const openEditModal = (c: Challenge, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingId(c.id);
    setTitle(c.title);
    setDescription(c.description);
    setCategory(c.category);
    setDurationMode('custom');
    setStartDate(c.startDate);
    setEndDate(c.endDate);
    setReward(c.reward);
    setIsModalOpen(true);
  };

  const handlePresetChange = (days: number) => {
    setPresetDays(days);
    setEndDate(addDays(startDate, days - 1));
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (durationMode === 'preset' && val) {
      setEndDate(addDays(val, presetDays - 1));
    }
  };

  const handleSaveChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate || !endDate || startDate > endDate) return;

    if (editingId) {
      const updated = challenges.map((c) =>
        c.id === editingId
          ? {
              ...c,
              title: title.trim(),
              description: description.trim(),
              category,
              startDate,
              endDate,
              reward: reward.trim(),
            }
          : c
      );
      saveChallenges(updated);
    } else {
      const newChallenge: Challenge = {
        id: `chal_${Date.now()}`,
        title: title.trim(),
        description: description.trim(),
        category,
        startDate,
        endDate,
        reward: reward.trim(),
        rewardClaimed: false,
        completedDates: [],
        createdAt: new Date().toISOString(),
      };
      saveChallenges([newChallenge, ...challenges]);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (confirm('Are you sure you want to delete this challenge?')) {
      saveChallenges(challenges.filter((c) => c.id !== id));
    }
  };

  const toggleDateCheckIn = (challengeId: string, dateStr: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = challenges.map((c) => {
      if (c.id !== challengeId) return c;
      const exists = c.completedDates.includes(dateStr);
      const updatedDates = exists
        ? c.completedDates.filter((d) => d !== dateStr)
        : [...c.completedDates, dateStr].sort();
      return { ...c, completedDates: updatedDates };
    });
    saveChallenges(updated);
  };

  const handleClaimReward = (challengeId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCelebratingId(challengeId);
    setTimeout(() => setCelebratingId(null), 3000);

    const updated = challenges.map((c) =>
      c.id === challengeId ? { ...c, rewardClaimed: true } : c
    );
    saveChallenges(updated);
  };

  const handleManualPush = async () => {
    setIsPushing(true);
    setPushNotice('Pushing data/challenges.json to GitHub...');
    queueFileForSync('data/challenges.json');
    const success = await pushAllPendingFiles();
    setIsPushing(false);
    if (success) {
      setPushNotice('Successfully committed & pushed data/challenges.json!');
    } else {
      setPushNotice('Push failed. Check GitHub settings / PAT in header settings.');
    }
    setTimeout(() => setPushNotice(null), 4500);
  };

  const handleCopyJson = () => {
    const jsonStr = JSON.stringify({ challenges }, null, 2);
    navigator.clipboard.writeText(jsonStr).then(() => {
      setQuickCopied(true);
      setTimeout(() => setQuickCopied(false), 2000);
    });
  };

  const handleDownloadJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ challenges }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'challenges.json');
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
        let importedList: Challenge[] = [];
        if (Array.isArray(parsed)) {
          importedList = parsed;
        } else if (parsed && Array.isArray(parsed.challenges)) {
          importedList = parsed.challenges;
        }
        if (importedList.length > 0) {
          saveChallenges(importedList);
          setIsJsonModalOpen(false);
          setPushNotice(`Imported ${importedList.length} challenges successfully!`);
          setTimeout(() => setPushNotice(null), 4000);
        } else {
          alert('Invalid format: no challenges array found.');
        }
      } catch {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  const enrichedChallenges = useMemo(() => {
    return challenges.map((c) => {
      const allDates = getDateRange(c.startDate, c.endDate);
      const totalDays = allDates.length || 1;
      const validCompleted = c.completedDates.filter((d) => allDates.includes(d));
      const progress = Math.min(100, Math.round((validCompleted.length / totalDays) * 100));
      const { currentStreak, bestStreak } = calculateStreaks(allDates, validCompleted, todayStr);

      let status: 'active' | 'upcoming' | 'completed' = 'active';
      if (progress === 100 || c.endDate < todayStr) {
        status = 'completed';
      } else if (c.startDate > todayStr) {
        status = 'upcoming';
      }

      return {
        ...c,
        allDates,
        totalDays,
        completedCount: validCompleted.length,
        progress,
        currentStreak,
        bestStreak,
        status,
      };
    });
  }, [challenges, todayStr]);

  const filteredChallenges = useMemo(() => {
    return enrichedChallenges.filter((c) => {
      if (filter !== 'all' && c.status !== filter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = c.title.toLowerCase().includes(q);
        const matchDesc = (c.description || '').toLowerCase().includes(q);
        const matchReward = (c.reward || '').toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchReward) return false;
      }
      return true;
    });
  }, [enrichedChallenges, filter, categoryFilter, searchQuery]);

  const stats = useMemo(() => {
    const totalCount = enrichedChallenges.length;
    const activeCount = enrichedChallenges.filter((c) => c.status === 'active').length;
    const completedCount = enrichedChallenges.filter((c) => c.status === 'completed').length;
    const topStreak = enrichedChallenges.reduce((max, c) => Math.max(max, c.bestStreak), 0);
    const totalCheckIns = enrichedChallenges.reduce((sum, c) => sum + c.completedCount, 0);
    const rewardsClaimed = enrichedChallenges.filter((c) => c.rewardClaimed).length;
    const totalRewards = enrichedChallenges.filter((c) => Boolean(c.reward)).length;
    const overallRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return {
      totalCount,
      activeCount,
      completedCount,
      topStreak,
      totalCheckIns,
      rewardsClaimed,
      totalRewards,
      overallRate,
    };
  }, [enrichedChallenges]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-8 max-w-7xl mx-auto w-full pb-20 font-sans"
    >
      {/* 1. HERO SECTION: PREMIUM CONTROL DECK (Matches Wealth & Life Checklist) */}
      <div className="relative rounded-3xl overflow-hidden border border-white/12 bg-gradient-to-br from-[#18150a] via-[#121115] to-[#0a0a0f] p-6 sm:p-8 md:p-10 shadow-2xl">
        {/* Dynamic Glowing Aurora Orbs */}
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-yellow-500/15 rounded-full blur-[110px] pointer-events-none" />
        <div className="absolute top-1/2 right-0 w-96 h-96 bg-amber-500/15 rounded-full blur-[130px] pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-72 h-72 bg-orange-500/10 rounded-full blur-[90px] pointer-events-none" />

        {/* Top Header Row */}
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-yellow-500/25 via-amber-500/20 to-orange-500/20 border border-yellow-400/40 flex items-center justify-center text-yellow-300 shadow-lg shadow-yellow-500/25">
                <Trophy size={28} className="animate-pulse text-yellow-400" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-yellow-500 border-2 border-black"></span>
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight">
                  Challenges
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-yellow-500/15 border border-yellow-500/35 text-yellow-300 font-mono text-[11px] font-semibold tracking-wider uppercase">
                  Sprints & Rewards
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 font-mono text-[10px] hidden sm:inline-flex items-center gap-1">
                  <Flame size={11} className="text-orange-400" />
                  Auto-sync: data/challenges.json
                </span>
              </div>
              <p className="text-zinc-300 text-xs sm:text-sm mt-1 flex items-center gap-2">
                <span>Commit to time-bound sprints, build unstoppable streaks, and unlock earned rewards.</span>
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
            {/* GitHub Repo Button */}
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/12 hover:border-white/25 rounded-2xl text-zinc-200 hover:text-white transition-all shadow-sm flex items-center justify-center group cursor-pointer"
              title="Open data/challenges.json on GitHub"
            >
              <Github size={18} className="group-hover:scale-110 transition-transform" />
            </a>

            {/* Quick Copy JSON */}
            <button
              onClick={handleCopyJson}
              className="px-3.5 py-2.5 bg-white/5 hover:bg-yellow-500/15 border border-white/12 hover:border-yellow-500/40 rounded-2xl text-zinc-200 hover:text-yellow-300 transition-all shadow-sm flex items-center gap-2 text-xs font-semibold cursor-pointer"
              title="Copy challenges JSON to clipboard"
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

            {/* Data Sync / Import Modal Button */}
            <button
              onClick={() => setIsJsonModalOpen(true)}
              className="px-3.5 py-2.5 bg-white/5 hover:bg-amber-500/15 border border-white/12 hover:border-amber-500/40 rounded-2xl text-zinc-200 hover:text-amber-300 transition-all shadow-sm flex items-center gap-2 text-xs font-semibold cursor-pointer"
              title="Sync & Backup data/challenges.json"
            >
              <FileCode size={16} />
              <span className="font-mono">Sync</span>
            </button>

            {/* Manual Push Button */}
            <button
              onClick={handleManualPush}
              disabled={isPushing}
              className="px-3.5 py-2.5 bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/30 hover:border-yellow-500/50 rounded-2xl text-yellow-300 transition-all shadow-sm flex items-center gap-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
              title="Push changes now to GitHub"
            >
              <RefreshCw size={14} className={isPushing ? 'animate-spin text-yellow-400' : 'text-yellow-400'} />
              <span className="hidden sm:inline">Push to Git</span>
            </button>

            {/* Add Challenge Button */}
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 hover:from-yellow-300 hover:to-amber-300 active:scale-95 text-black px-4 sm:px-5 py-2.5 rounded-2xl transition-all font-bold text-xs sm:text-sm shadow-lg shadow-yellow-500/25 ml-auto md:ml-0 cursor-pointer"
            >
              <Plus size={18} strokeWidth={2.8} />
              <span>New Challenge</span>
            </button>
          </div>
        </div>

        {/* Status Push Notice Toast if active */}
        <AnimatePresence>
          {pushNotice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="relative z-10 mt-4 px-4 py-2.5 rounded-xl bg-yellow-500/15 border border-yellow-500/30 text-yellow-300 text-xs flex items-center gap-2"
            >
              <Sparkles size={14} className="text-yellow-400 shrink-0" />
              <span>{pushNotice}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hero Metrics & Master Progress Bar */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-4 gap-4 mt-6 pt-2">
          {/* Master Sprints Completion */}
          <div className="sm:col-span-2 bg-[#18161f]/80 backdrop-blur-md border border-white/10 rounded-2xl p-5 flex flex-col justify-between shadow-inner">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-yellow-500/15 text-yellow-400 flex items-center justify-center">
                  <Trophy size={18} />
                </div>
                <div>
                  <h4 className="text-xs uppercase font-mono tracking-widest text-zinc-400">Challenge Completion</h4>
                  <span className="text-xs text-zinc-300">Total sprints conquered</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-3xl sm:text-4xl font-mono font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-300 to-orange-300">
                  {stats.overallRate}%
                </span>
              </div>
            </div>

            {/* Multi-layered progress track */}
            <div className="w-full">
              <div className="h-3 w-full bg-zinc-900/90 rounded-full overflow-hidden p-0.5 border border-white/10 relative">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.overallRate}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 rounded-full shadow-[0_0_12px_rgba(234,179,8,0.5)]"
                />
              </div>
              <div className="flex justify-between items-center text-[11px] font-mono text-zinc-400 mt-2">
                <span>{stats.completedCount} Completed / {stats.totalCount} Sprints</span>
                <span>{stats.activeCount} Currently Active</span>
              </div>
            </div>
          </div>

          {/* Best Streak Metric */}
          <div className="bg-[#18161f]/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between shadow-inner">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Best Streak</span>
              <div className="w-7 h-7 rounded-lg bg-orange-500/15 text-orange-400 flex items-center justify-center">
                <Flame size={15} />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-white flex items-baseline gap-1">
                {stats.topStreak}
                <span className="text-xs font-normal text-zinc-400">days</span>
              </div>
              <span className="text-[11px] text-zinc-400 font-mono mt-0.5 block">
                {stats.totalCheckIns} Total Check-ins logged
              </span>
            </div>
          </div>

          {/* Rewards Claimed Metric */}
          <div className="bg-[#18161f]/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between shadow-inner">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Trophy Vault</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Gift size={15} />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-white flex items-baseline gap-1">
                {stats.rewardsClaimed}
                <span className="text-xs font-normal text-zinc-400">/ {stats.totalRewards}</span>
              </div>
              <span className="text-[11px] text-zinc-400 font-mono mt-0.5 block">
                {stats.rewardsClaimed === stats.totalRewards && stats.totalRewards > 0
                  ? 'All rewards unlocked!'
                  : `${stats.totalRewards - stats.rewardsClaimed} pending unlock`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CONTROLS, SEARCH & FILTER BAR */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-zinc-500/[0.05] border border-[var(--border-color)] overflow-x-auto">
          {(['all', 'active', 'upcoming', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize transition-all cursor-pointer whitespace-nowrap ${
                filter === tab
                  ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/35 font-semibold shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 border border-transparent'
              }`}
            >
              {tab}
              <span className="ml-1.5 text-[10px] font-mono opacity-70">
                (
                {tab === 'all'
                  ? enrichedChallenges.length
                  : enrichedChallenges.filter((c) => c.status === tab).length}
                )
              </span>
            </button>
          ))}
        </div>

        {/* Search & Category Filter */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          {/* Category Dropdown */}
          <div className="relative">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs font-medium bg-zinc-500/[0.05] border border-[var(--border-color)] text-[var(--text-primary)] focus:outline-none focus:border-yellow-500/40 cursor-pointer capitalize"
            >
              <option value="all">All Categories</option>
              <option value="fitness">Fitness</option>
              <option value="focus">Focus</option>
              <option value="detox">Detox</option>
              <option value="learning">Learning</option>
              <option value="wealth">Wealth</option>
              <option value="life">Life</option>
            </select>
          </div>

          {/* Search Input */}
          <div className="relative flex-1 sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search challenges, rewards..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl text-xs bg-zinc-500/[0.05] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-yellow-500/40"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-white"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. CHALLENGES GRID */}
      {filteredChallenges.length === 0 ? (
        <div className="border border-dashed border-[var(--border-color)] rounded-3xl p-12 text-center bg-zinc-500/[0.01]">
          <div className="w-16 h-16 rounded-2xl bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-yellow-500/10">
            <Trophy size={28} />
          </div>
          <h3 className="text-lg font-semibold mb-1 text-[var(--text-primary)]">No challenges found</h3>
          <p className="text-sm text-[var(--text-secondary)] mb-6 max-w-md mx-auto">
            {searchQuery || categoryFilter !== 'all' || filter !== 'all'
              ? 'Try resetting your search or filter tags.'
              : 'Launch a 7-day sprint, a 30-day habit transformation, or set custom dates to earn rewards.'}
          </p>
          <div className="flex items-center justify-center gap-3">
            {(searchQuery || categoryFilter !== 'all' || filter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                  setFilter('all');
                }}
                className="px-4 py-2 rounded-xl border border-[var(--border-color)] hover:bg-white/5 text-xs font-medium cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition-all cursor-pointer shadow-md shadow-yellow-500/20"
            >
              <Plus size={16} strokeWidth={2.5} />
              Create New Challenge
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredChallenges.map((c) => {
            const cat = CATEGORY_STYLES[c.category] || CATEGORY_STYLES.life;
            const isTodayInRange = c.allDates.includes(todayStr);
            const isTodayChecked = c.completedDates.includes(todayStr);
            const canClaim = c.progress === 100 && Boolean(c.reward) && !c.rewardClaimed;
            const isCelebrating = celebratingId === c.id;

            return (
              <motion.div
                key={c.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className={`relative rounded-3xl border border-[var(--border-color)] bg-gradient-to-b from-white/[0.03] to-white/[0.01] p-6 flex flex-col justify-between gap-5 transition-all shadow-md group ${cat.border}`}
              >
                {/* Subtle Glow Accent Behind Card */}
                <div
                  className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-[80px] pointer-events-none opacity-40 transition-opacity group-hover:opacity-70"
                  style={{ backgroundColor: cat.glow }}
                />

                {/* Top Section */}
                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[11px] font-mono uppercase px-2.5 py-0.5 rounded-lg border font-semibold ${cat.badge}`}>
                        {cat.label}
                      </span>

                      <span className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 font-mono">
                        <Calendar size={13} className="opacity-70" />
                        {formatShortDate(c.startDate)} → {formatShortDate(c.endDate)}
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-500/15">
                          {c.totalDays}d
                        </span>
                      </span>

                      {/* Status Badge */}
                      <span
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-md ${
                          c.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                            : c.status === 'upcoming'
                            ? 'bg-blue-500/15 text-blue-400 border border-blue-500/25'
                            : 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/25'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>

                    {/* Actions Menu */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={(e) => openEditModal(c, e)}
                        className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                        title="Edit Challenge"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={(e) => handleDelete(c.id, e)}
                        className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Delete Challenge"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-lg font-bold text-white tracking-tight leading-snug group-hover:text-yellow-300 transition-colors">
                    {c.title}
                  </h3>
                  {c.description && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1.5 line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>
                  )}
                </div>

                {/* Progress & Day-by-Day Grid */}
                <div className="relative z-10 space-y-3 pt-1">
                  {/* Progress Header */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-orange-400 font-semibold font-mono">
                        <Flame size={14} />
                        {c.currentStreak}d Streak
                      </span>
                      <span className="text-[var(--text-secondary)] text-[11px] font-mono">
                        Best: {c.bestStreak}d
                      </span>
                    </div>
                    <span className="font-mono font-bold text-white">
                      {c.completedCount}/{c.totalDays} Days ({c.progress}%)
                    </span>
                  </div>

                  {/* Sleek Progress Bar */}
                  <div className="h-2.5 w-full rounded-full bg-zinc-800/80 p-0.5 border border-white/5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${c.progress}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className={`h-full rounded-full ${cat.bar} shadow-[0_0_10px_rgba(234,179,8,0.3)]`}
                    />
                  </div>

                  {/* Day-by-Day Matrix Grid */}
                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                    {c.allDates.map((d) => {
                      const done = c.completedDates.includes(d);
                      const isToday = d === todayStr;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={(e) => toggleDateCheckIn(c.id, d, e)}
                          title={`${d}${done ? ' (Completed)' : ''}${isToday ? ' (Today)' : ''}`}
                          className={`w-7 h-7 rounded-lg text-[10px] font-mono flex items-center justify-center transition-all cursor-pointer border ${
                            done
                              ? `${cat.dot} text-black font-extrabold border-transparent shadow-sm scale-100`
                              : isToday
                              ? 'border-yellow-400 text-yellow-300 bg-yellow-400/15 font-bold animate-pulse'
                              : 'border-white/10 text-zinc-400 bg-black/20 hover:border-white/30 hover:text-white'
                          }`}
                        >
                          {done ? <Check size={13} strokeWidth={3} /> : d.slice(-2)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Footer: Reward & Check-in CTA */}
                <div className="relative z-10 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs min-w-0 max-w-[65%]">
                    <Gift
                      size={16}
                      className={c.rewardClaimed ? 'text-emerald-400 shrink-0' : 'text-yellow-400 shrink-0'}
                    />
                    <div className="truncate">
                      <span className="text-[var(--text-secondary)] mr-1">Reward:</span>
                      <span className="font-semibold text-white">
                        {c.reward || 'Personal Pride & Self-Mastery'}
                      </span>
                    </div>
                    {c.rewardClaimed && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                        <CheckCircle2 size={11} /> Claimed
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canClaim && (
                      <button
                        onClick={(e) => handleClaimReward(c.id, e)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-black font-bold text-xs transition-all shadow-md shadow-emerald-500/20 cursor-pointer active:scale-95 animate-bounce"
                      >
                        <Sparkles size={13} />
                        Claim Reward
                      </button>
                    )}

                    {isTodayInRange && (
                      <button
                        onClick={(e) => toggleDateCheckIn(c.id, todayStr, e)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isTodayChecked
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/30'
                            : 'bg-yellow-500/15 text-yellow-300 border border-yellow-500/35 hover:bg-yellow-500/25'
                        }`}
                      >
                        <Check size={13} strokeWidth={2.5} />
                        {isTodayChecked ? 'Done Today' : 'Check-in Today'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Confetti / Celebration Badge when reward claimed */}
                {isCelebrating && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    className="absolute inset-0 bg-black/85 backdrop-blur-md rounded-3xl z-20 flex flex-col items-center justify-center p-6 text-center"
                  >
                    <Trophy size={48} className="text-yellow-400 mb-2 animate-bounce" />
                    <h4 className="text-xl font-bold text-white mb-1">Challenge Accomplished!</h4>
                    <p className="text-sm text-yellow-300 font-medium max-w-xs">
                      Reward Unlocked: {c.reward}
                    </p>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* 4. CREATE / EDIT MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-7 shadow-2xl border border-white/12 bg-[#121218] text-white"
            >
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-yellow-500/15 border border-yellow-500/30 text-yellow-400 flex items-center justify-center">
                    <Trophy size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {editingId ? 'Edit Challenge' : 'New Challenge Sprint'}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Set clear deadlines, non-negotiable rules, and an inspiring reward.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveChallenge} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Challenge Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., 30 Days of Zero Sugar & 10k Steps"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/12 bg-white/[0.04] text-sm text-white focus:outline-none focus:border-yellow-500/60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Description / Daily Rules
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What are the non-negotiables to count a day as complete?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/12 bg-white/[0.04] text-sm text-white focus:outline-none focus:border-yellow-500/60 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Category
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(CATEGORY_STYLES) as Challenge['category'][]).map((catKey) => (
                      <button
                        type="button"
                        key={catKey}
                        onClick={() => setCategory(catKey)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer capitalize ${
                          category === catKey
                            ? CATEGORY_STYLES[catKey].badge + ' font-bold shadow-sm'
                            : 'border-white/10 text-zinc-400 bg-white/[0.02] hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        {catKey}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration Mode & Presets */}
                <div className="pt-1">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                      Time Period & Dates
                    </label>
                    <div className="flex items-center gap-1 text-xs p-0.5 rounded-lg bg-white/5 border border-white/10">
                      <button
                        type="button"
                        onClick={() => setDurationMode('preset')}
                        className={`px-2.5 py-0.5 rounded-md cursor-pointer transition-colors ${
                          durationMode === 'preset'
                            ? 'bg-yellow-500/20 text-yellow-300 font-semibold'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Presets
                      </button>
                      <button
                        type="button"
                        onClick={() => setDurationMode('custom')}
                        className={`px-2.5 py-0.5 rounded-md cursor-pointer transition-colors ${
                          durationMode === 'custom'
                            ? 'bg-yellow-500/20 text-yellow-300 font-semibold'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Custom Dates
                      </button>
                    </div>
                  </div>

                  {durationMode === 'preset' && (
                    <div className="grid grid-cols-5 gap-2 mb-3">
                      {[
                        { label: '1 Week', days: 7 },
                        { label: '2 Weeks', days: 14 },
                        { label: '21 Days', days: 21 },
                        { label: '1 Month', days: 30 },
                        { label: '90 Days', days: 90 },
                      ].map((p) => (
                        <button
                          type="button"
                          key={p.days}
                          onClick={() => handlePresetChange(p.days)}
                          className={`py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                            presetDays === p.days
                              ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40 font-bold'
                              : 'border-white/10 text-zinc-400 bg-white/[0.02] hover:bg-white/[0.06]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Start Date</label>
                      <input
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => handleStartDateChange(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-white/12 bg-white/[0.04] text-xs text-white focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">End Date</label>
                      <input
                        type="date"
                        required
                        min={startDate}
                        value={endDate}
                        onChange={(e) => {
                          setDurationMode('custom');
                          setEndDate(e.target.value);
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-white/12 bg-white/[0.04] text-xs text-white focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                    <Gift size={13} className="text-yellow-400" />
                    Reward Upon Completion
                  </label>
                  <input
                    type="text"
                    value={reward}
                    onChange={(e) => setReward(e.target.value)}
                    placeholder="e.g., Buy Noise-Cancelling Headphones, Weekend Trip, New Watch"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/12 bg-white/[0.04] text-sm text-white focus:outline-none focus:border-yellow-500/60"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-400 hover:from-yellow-300 hover:to-amber-300 text-black font-bold text-xs transition-all cursor-pointer shadow-lg shadow-yellow-500/20"
                  >
                    {editingId ? 'Save Changes' : 'Launch Challenge'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. DATA SYNC / JSON MODAL */}
      <AnimatePresence>
        {isJsonModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsJsonModalOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-7 shadow-2xl border border-white/12 bg-[#121218] text-white"
            >
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-yellow-500/15 border border-yellow-500/30 text-yellow-400 flex items-center justify-center">
                    <FileCode size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Challenges Data Sync</h3>
                    <p className="text-xs text-zinc-400 font-mono">Target: data/challenges.json</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsJsonModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Status Banner */}
              <div className="mb-4 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400">Sync Status:</span>
                  <span
                    className={`font-semibold uppercase ${
                      syncState.status === 'synced'
                        ? 'text-emerald-400'
                        : syncState.status === 'error'
                        ? 'text-rose-400'
                        : syncState.status === 'syncing'
                        ? 'text-amber-400'
                        : 'text-zinc-300'
                    }`}
                  >
                    {syncState.status}
                  </span>
                </div>
                {syncState.lastSyncedAt && (
                  <span className="text-zinc-500">Last Synced: {syncState.lastSyncedAt}</span>
                )}
              </div>

              {/* JSON Preview */}
              <div className="relative mb-5">
                <pre className="p-4 rounded-2xl bg-black/50 border border-white/10 text-xs font-mono text-zinc-300 max-h-64 overflow-y-auto overflow-x-auto">
                  {JSON.stringify({ challenges }, null, 2)}
                </pre>
              </div>

              {/* Toolbar Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <label className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5">
                    <Upload size={14} />
                    <span>Import JSON</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                  </label>

                  <button
                    onClick={handleDownloadJson}
                    className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5"
                  >
                    <Download size={14} />
                    <span>Download</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyJson}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5"
                  >
                    {quickCopied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{quickCopied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    onClick={handleManualPush}
                    disabled={isPushing}
                    className="px-4 py-2 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw size={13} className={isPushing ? 'animate-spin' : ''} />
                    <span>Push to GitHub</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
