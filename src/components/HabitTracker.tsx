import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  Plus, 
  Github, 
  BarChart3, 
  Code, 
  Copy, 
  X, 
  Flame, 
  TrendingUp, 
  Sparkles, 
  Award,
  Download,
  Upload,
  Edit2,
  Trash2,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import { AreaChart, Area, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import initialHabitsData from '../../data/habit.json';

// Helper to format date as YYYY-MM-DD for data storage
const formatDateString = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Get all days for the current month
const getMonthDays = (date: Date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: daysInMonth }).map((_, i) => {
    return new Date(year, month, i + 1);
  });
};

const DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const COLOR_CLASSES: Record<string, { dot: string; glow: string; text: string; bg: string; border: string }> = {
  emerald: { dot: 'bg-emerald-500', glow: 'shadow-emerald-500/20', text: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  purple: { dot: 'bg-purple-500', glow: 'shadow-purple-500/20', text: 'text-purple-500 dark:text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
  cyan: { dot: 'bg-cyan-500', glow: 'shadow-cyan-500/20', text: 'text-cyan-500 dark:text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20' },
  green: { dot: 'bg-emerald-500', glow: 'shadow-emerald-500/20', text: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  amber: { dot: 'bg-amber-500', glow: 'shadow-amber-500/20', text: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
  orange: { dot: 'bg-orange-500', glow: 'shadow-orange-500/20', text: 'text-orange-500 dark:text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
  rose: { dot: 'bg-rose-500', glow: 'shadow-rose-500/20', text: 'text-rose-500 dark:text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
  blue: { dot: 'bg-blue-500', glow: 'shadow-blue-500/20', text: 'text-blue-500 dark:text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  indigo: { dot: 'bg-indigo-500', glow: 'shadow-indigo-500/20', text: 'text-indigo-500 dark:text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
};

interface HabitItem {
  id: string;
  name: string;
  color: string;
}

export function HabitTracker() {
  const TODAY = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => formatDateString(TODAY), [TODAY]);
  
  const [currentDate, setCurrentDate] = useState(() => new Date(TODAY.getFullYear(), TODAY.getMonth(), 1));
  
  // Custom habits saved to single localStorage store, fallback to /data/habit.json
  const [habits, setHabits] = useState<HabitItem[]>(() => {
    try {
      const saved = localStorage.getItem('lifeos_habits_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.habits) && parsed.habits.length > 0) return parsed.habits;
      }
      const legacyConfig = localStorage.getItem('lifeos_habits_config');
      if (legacyConfig) {
        const parsed = JSON.parse(legacyConfig);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return initialHabitsData.habits || [];
  });

  // All completions across all dates stored in one master dictionary
  const [completions, setCompletions] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('lifeos_habits_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.completions && typeof parsed.completions === 'object') {
          return { ...initialHabitsData.completions, ...parsed.completions };
        }
      }
    } catch {
      // fallback
    }
    return (initialHabitsData.completions || {}) as Record<string, string[]>;
  });

  // Listen for habit changes from Dashboard or other tabs
  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('lifeos_habits_master');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.habits)) {
            setHabits(parsed.habits);
          }
          if (parsed.completions && typeof parsed.completions === 'object') {
            setCompletions(parsed.completions);
          }
        }
      } catch (e) {
        console.error('Failed to sync habits from event', e);
      }
    };

    window.addEventListener('lifeos_habits_changed', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('lifeos_habits_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const [isJsonOpen, setIsJsonOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitColor, setNewHabitColor] = useState('emerald');
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);

  const monthDays = useMemo(() => getMonthDays(currentDate), [currentDate]);
  const year = currentDate.getFullYear();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  // Save master habit data whenever habits or completions update
  const saveMasterData = (newHabits: HabitItem[], newCompletions: Record<string, string[]>) => {
    try {
      const payload = {
        habits: newHabits,
        completions: newCompletions
      };
      localStorage.setItem('lifeos_habits_master', JSON.stringify(payload));
      window.dispatchEvent(new Event('lifeos_habits_changed'));
    } catch (e) {
      console.error(e);
    }
  };

  // Persist habits list changes
  const updateHabitsList = (newHabits: HabitItem[]) => {
    setHabits(newHabits);
    saveMasterData(newHabits, completions);
  };

  const changeMonth = (months: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + months);
    setCurrentDate(newDate);
  };

  const toggleHabit = (habitId: string, dateStr: string) => {
    setCompletions(prev => {
      const dayCompletions = prev[dateStr] || [];
      const updatedDay = dayCompletions.includes(habitId)
        ? dayCompletions.filter(id => id !== habitId)
        : [...dayCompletions, habitId];
      
      const updated = { ...prev, [dateStr]: updatedDay };
      saveMasterData(habits, updated);
      return updated;
    });
  };

  // Unified single habit.json export
  const generateJson = () => {
    return JSON.stringify({
      habits,
      completions
    }, null, 2);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const downloadJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(generateJson());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `habit.json`);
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
        if (typeof parsed === 'object' && parsed !== null) {
          // Supports both master format { habits, completions } and raw completions dictionary
          let importedHabits = habits;
          let importedCompletions = completions;

          if (Array.isArray(parsed.habits)) {
            importedHabits = parsed.habits;
            setHabits(importedHabits);
          }
          if (parsed.completions && typeof parsed.completions === 'object') {
            importedCompletions = { ...completions, ...parsed.completions };
            setCompletions(importedCompletions);
          } else if (!parsed.habits && !parsed.completions) {
            // raw completions dictionary
            importedCompletions = { ...completions, ...parsed };
            setCompletions(importedCompletions);
          }

          saveMasterData(importedHabits, importedCompletions);
          setIsJsonOpen(false);
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  // Streaks and statistics calculation
  const habitStats = useMemo(() => {
    const stats: Record<string, { currentStreak: number; bestStreak: number; monthTotal: number; completionRate: number }> = {};
    
    // Sort all dates in completions
    const daysInMonthCount = monthDays.length;

    habits.forEach(habit => {
      let currentStreak = 0;
      let bestStreak = 0;
      let tempStreak = 0;
      let monthTotal = 0;

      // Calculate for the current month days
      monthDays.forEach(day => {
        const dStr = formatDateString(day);
        const isDone = (completions[dStr] || []).includes(habit.id);
        
        if (isDone) {
          monthTotal += 1;
          tempStreak += 1;
          if (tempStreak > bestStreak) bestStreak = tempStreak;
        } else {
          tempStreak = 0;
        }
      });

      // Calculate current active streak ending today or yesterday
      let checkDate = new Date(TODAY);
      let active = true;
      while (active) {
        const dStr = formatDateString(checkDate);
        if ((completions[dStr] || []).includes(habit.id)) {
          currentStreak += 1;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          // If today is not done yet, check if yesterday was done to preserve streak
          if (dStr === todayStr && currentStreak === 0) {
            checkDate.setDate(checkDate.getDate() - 1);
            const yesterdayStr = formatDateString(checkDate);
            if ((completions[yesterdayStr] || []).includes(habit.id)) {
              currentStreak += 1;
              checkDate.setDate(checkDate.getDate() - 1);
            } else {
              active = false;
            }
          } else {
            active = false;
          }
        }
      }

      stats[habit.id] = {
        currentStreak,
        bestStreak: Math.max(bestStreak, currentStreak),
        monthTotal,
        completionRate: Math.round((monthTotal / daysInMonthCount) * 100)
      };
    });

    return stats;
  }, [habits, completions, monthDays, TODAY, todayStr]);

  // Prepare graph data for the current month
  const graphData = useMemo(() => {
    return monthDays.map((date) => {
      const dateStr = formatDateString(date);
      const count = (completions[dateStr] || []).length;
      return {
        name: date.getDate().toString(),
        dayName: DAY_NAMES[date.getDay()],
        count: count,
        fullDate: dateStr
      };
    });
  }, [monthDays, completions]);

  const averageCompletion = useMemo(() => {
    const total = graphData.reduce((acc, curr) => acc + curr.count, 0);
    return (total / (monthDays.length || 1)).toFixed(1);
  }, [graphData, monthDays]);

  const totalCompletionsThisMonth = useMemo(() => {
    return graphData.reduce((acc, curr) => acc + curr.count, 0);
  }, [graphData]);

  // Today's completion count
  const todayCompletedCount = useMemo(() => {
    return (completions[todayStr] || []).length;
  }, [completions, todayStr]);

  const monthLabel = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  const githubUrl = `https://github.com/atharvahadke/LifeOS-atharva/blob/main/data/habit.json`;

  const handleSaveHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;

    if (editingHabitId) {
      updateHabitsList(habits.map(h => h.id === editingHabitId ? { ...h, name: newHabitName.trim(), color: newHabitColor } : h));
      setEditingHabitId(null);
    } else {
      const newHabit: HabitItem = {
        id: `h_${Date.now().toString(36)}`,
        name: newHabitName.trim(),
        color: newHabitColor
      };
      updateHabitsList([...habits, newHabit]);
    }
    setNewHabitName('');
    setIsManageModalOpen(false);
  };

  const handleDeleteHabit = (habitId: string) => {
    if (confirm("Are you sure you want to remove this habit? Your past records will remain in the JSON files.")) {
      updateHabitsList(habits.filter(h => h.id !== habitId));
    }
  };

  const startEditHabit = (h: HabitItem) => {
    setEditingHabitId(h.id);
    setNewHabitName(h.name);
    setNewHabitColor(h.color);
    setIsManageModalOpen(true);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-6 w-full pb-12"
    >
      {/* Manage Habits Modal */}
      <AnimatePresence>
        {isManageModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 dark:text-white">
                    {editingHabitId ? 'Edit Habit' : 'Manage Habits'}
                  </h3>
                  <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1">
                    Add new habits or adjust colors and titles
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setIsManageModalOpen(false);
                    setEditingHabitId(null);
                    setNewHabitName('');
                  }} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Add / Edit Form */}
              <form onSubmit={handleSaveHabit} className="flex flex-col gap-4 mb-6 p-4 rounded-2xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200 dark:border-white/5">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                    Habit Name
                  </label>
                  <input 
                    type="text"
                    value={newHabitName}
                    onChange={(e) => setNewHabitName(e.target.value)}
                    placeholder="e.g. Read 20 mins, Workout..."
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                    Accent Color
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Object.keys(COLOR_CLASSES).map(c => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setNewHabitColor(c)}
                        className={`w-7 h-7 rounded-full transition-transform flex items-center justify-center ${COLOR_CLASSES[c].dot} ${newHabitColor === c ? 'ring-2 ring-offset-2 ring-emerald-500 scale-110' : 'opacity-80 hover:opacity-100'}`}
                      >
                        {newHabitColor === c && <Check size={14} className="text-white drop-shadow" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-2.5 rounded-xl text-sm transition-all shadow-md shadow-emerald-500/20"
                  >
                    {editingHabitId ? 'Save Changes' : 'Create Habit'}
                  </button>
                  {editingHabitId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHabitId(null);
                        setNewHabitName('');
                      }}
                      className="px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-500 hover:bg-zinc-200 dark:hover:bg-white/5 transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {/* Existing Habits List */}
              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Active Habits ({habits.length})
                </span>
                {habits.map(h => {
                  const colorConfig = COLOR_CLASSES[h.color] || COLOR_CLASSES.emerald;
                  return (
                    <div 
                      key={h.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/5"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${colorConfig.dot}`} />
                        <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{h.name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditHabit(h)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-white/10 transition-colors"
                          title="Edit Habit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteHabit(h.id)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Delete Habit"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* JSON Generation / Import Modal */}
      <AnimatePresence>
        {isJsonOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 dark:text-white">Habit Data Sync</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                    Target: data/habit.json
                  </p>
                </div>
                <button 
                  onClick={() => setIsJsonOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <button 
                  onClick={() => copyToClipboard(generateJson())}
                  className="flex items-center gap-2 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
                >
                  {isCopied ? <Check size={14} /> : <Copy size={14} />}
                  {isCopied ? 'COPIED TO CLIPBOARD' : 'COPY JSON'}
                </button>

                <button 
                  onClick={downloadJson}
                  className="flex items-center gap-2 px-3.5 py-2 bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 dark:hover:bg-white/15 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-zinc-200 dark:border-white/5"
                >
                  <Download size={14} />
                  DOWNLOAD FILE
                </button>

                <label className="flex items-center gap-2 px-3.5 py-2 bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 dark:hover:bg-white/15 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-zinc-200 dark:border-white/5 cursor-pointer">
                  <Upload size={14} />
                  <span>IMPORT JSON</span>
                  <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>
              
              <div className="relative group">
                <pre className="w-full bg-zinc-950 text-emerald-400 font-mono text-xs rounded-2xl p-5 overflow-x-auto max-h-[340px] border border-zinc-800">
                  {generateJson()}
                </pre>
              </div>
              
              <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-4">
                Changes are automatically cached in your browser. Copy or download this JSON whenever you wish to commit it to GitHub.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shadow-lg shadow-emerald-500/10">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-zinc-900 dark:text-white tracking-tight">
                  Habit Tracker
                </h1>
              </div>
              <p className="text-zinc-500 dark:text-zinc-400 font-mono text-[10px] uppercase tracking-[0.25em] mt-0.5">
                Kaizen Momentum // Daily Rituals
              </p>
            </div>
          </div>
        </div>
        
        {/* Navigation & Action Bar */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Month Selector */}
          <div className="flex items-center justify-between bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 rounded-2xl p-1.5 px-3 shadow-sm">
            <button 
              onClick={() => changeMonth(-1)}
              className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5"
              title="Previous Month"
            >
              <ChevronLeft size={18} />
            </button>
            
            <div className="relative flex items-center gap-2 cursor-pointer group px-3">
              <span className="text-zinc-900 dark:text-zinc-100 font-mono text-sm tracking-[0.1em] font-semibold group-hover:text-emerald-500 transition-colors uppercase">
                {monthLabel}
              </span>
              <Calendar size={15} className="text-zinc-400 group-hover:text-emerald-500 transition-colors" />
              <input 
                type="month" 
                value={`${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`}
                onChange={(e) => {
                  if (e.target.value) {
                    const [y, m] = e.target.value.split('-').map(Number);
                    setCurrentDate(new Date(y, m - 1, 1));
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
            
            <button 
              onClick={() => changeMonth(1)}
              className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5"
              title="Next Month"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* Quick jump to Current Month if viewing another */}
          {(currentDate.getMonth() !== TODAY.getMonth() || currentDate.getFullYear() !== TODAY.getFullYear()) && (
            <button
              onClick={() => setCurrentDate(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1))}
              className="p-2.5 bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 border border-zinc-200 dark:border-white/10 rounded-2xl text-zinc-600 dark:text-zinc-300 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              title="Jump to Current Month"
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">Today</span>
            </button>
          )}

          {/* JSON Export Button */}
          <button 
            onClick={() => setIsJsonOpen(true)}
            className="p-2.5 bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 hover:border-emerald-500/40 rounded-2xl text-zinc-600 dark:text-zinc-300 hover:text-emerald-500 dark:hover:text-emerald-400 transition-all shadow-sm flex items-center gap-1.5" 
            title="Sync / Export JSON"
          >
            <Code size={18} />
            <span className="text-xs font-semibold font-mono hidden sm:inline">JSON</span>
          </button>

          {/* GitHub Link */}
          <a 
            href={githubUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="p-2.5 bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 hover:border-emerald-500/40 rounded-2xl text-zinc-600 dark:text-zinc-300 hover:text-emerald-500 dark:hover:text-emerald-400 transition-all shadow-sm" 
            title="Open data/habit.json on GitHub"
          >
            <Github size={18} />
          </a>

          {/* Manage Habits Button */}
          <button 
            onClick={() => {
              setEditingHabitId(null);
              setNewHabitName('');
              setIsManageModalOpen(true);
            }}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2.5 rounded-2xl transition-all font-medium text-sm shadow-md shadow-emerald-500/20"
          >
            <Plus size={16} />
            <span>Manage Habits</span>
          </button>
        </div>
      </div>

      {/* Quick "Today's Checklist" Bar */}
      <div className="bg-white dark:bg-[#0f0f15] border border-zinc-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-zinc-100 dark:border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
              <Flame size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Today's Rituals
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-zinc-400 font-semibold">
                  {TODAY.toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric' })}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {todayCompletedCount} of {habits.length} completed today
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-widest block">Month Completed</span>
              <span className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {totalCompletionsThisMonth} checkmarks
              </span>
            </div>
          </div>
        </div>

        {/* Today's Habit Quick Click Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {habits.map(habit => {
            const isDone = (completions[todayStr] || []).includes(habit.id);
            const colorConfig = COLOR_CLASSES[habit.color] || COLOR_CLASSES.emerald;
            const stats = habitStats[habit.id];

            return (
              <button
                key={habit.id}
                onClick={() => toggleHabit(habit.id, todayStr)}
                className={`
                  flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 text-left group
                  ${isDone 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-sm' 
                    : 'bg-zinc-50 dark:bg-white/[0.02] border-zinc-200 dark:border-white/5 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-white/20'}
                `}
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${colorConfig.dot} shrink-0`} />
                    <span className="text-xs font-bold truncate">{habit.name}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1 text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                    <Flame size={10} className="text-orange-500" />
                    <span>{stats?.currentStreak || 0}d streak</span>
                  </div>
                </div>

                <div className={`
                  w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all
                  ${isDone 
                    ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30 scale-105' 
                    : 'bg-zinc-200 dark:bg-zinc-800 text-transparent group-hover:text-zinc-400'}
                `}>
                  <Check size={12} strokeWidth={3.5} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
      
      {/* Monthly Habit Matrix Grid - Fitted 100% into One Frame with No Horizontal Scroll */}
      <div className="bg-white dark:bg-[#0c0c12] border border-zinc-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm flex flex-col w-full">
        <div className="w-full flex flex-col">
          {/* Header Row */}
          <div className="flex items-center border-b border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.01]">
            <div className="p-2.5 sm:p-3 text-zinc-500 dark:text-zinc-400 font-mono text-[10px] sm:text-xs tracking-widest uppercase font-bold border-r border-zinc-200 dark:border-white/10 shrink-0 w-28 sm:w-36 md:w-44">
              Habit
            </div>

            {/* Day numbers */}
            <div 
              className="flex-1 grid min-w-0" 
              style={{ gridTemplateColumns: `repeat(${monthDays.length}, minmax(0, 1fr))` }}
            >
              {monthDays.map((dateObj, i) => {
                const dStr = formatDateString(dateObj);
                const isToday = dStr === todayStr;
                const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;

                return (
                  <div 
                    key={i} 
                    className={`
                      flex flex-col items-center justify-center py-2 px-0 transition-colors min-w-0
                      ${isToday ? 'bg-emerald-500/10 dark:bg-emerald-500/15 font-bold' : ''}
                    `}
                  >
                    <span className={`text-[8px] sm:text-[9px] font-mono tracking-tighter uppercase ${isToday ? 'text-emerald-600 dark:text-emerald-400 font-bold' : isWeekend ? 'text-zinc-400 dark:text-zinc-500' : 'text-zinc-500 dark:text-zinc-400'}`}>
                      {DAY_NAMES[dateObj.getDay()].substring(0, 1)}
                    </span>
                    <span className={`text-[9px] sm:text-[11px] font-mono leading-none mt-0.5 ${isToday ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-zinc-700 dark:text-zinc-300'}`}>
                      {dateObj.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Stats column header */}
            <div className="hidden lg:flex items-center justify-center p-2 text-zinc-500 dark:text-zinc-400 font-mono text-[9px] tracking-wider uppercase font-semibold border-l border-zinc-200 dark:border-white/10 shrink-0 w-20">
              Rate
            </div>
          </div>

          {/* Habit Rows */}
          <div className="flex flex-col divide-y divide-zinc-200 dark:divide-white/5">
            {habits.map((habit) => {
              const colorConfig = COLOR_CLASSES[habit.color] || COLOR_CLASSES.emerald;
              const stats = habitStats[habit.id] || { currentStreak: 0, bestStreak: 0, monthTotal: 0, completionRate: 0 };

              return (
                <div 
                  key={habit.id} 
                  className="flex items-center transition-colors hover:bg-zinc-50/80 dark:hover:bg-white/[0.02]"
                >
                  {/* Habit Label + Streak badge */}
                  <div className="p-2 sm:p-2.5 md:p-3 text-zinc-900 dark:text-white font-medium text-xs sm:text-sm flex items-center justify-between gap-1.5 shrink-0 border-r border-zinc-200 dark:border-white/10 w-28 sm:w-36 md:w-44">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <div className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full ${colorConfig.dot} shrink-0`} />
                      <span className="truncate font-semibold text-xs sm:text-sm tracking-tight">{habit.name}</span>
                    </div>
                    
                    <div className="flex items-center gap-0.5 shrink-0 px-1.5 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-[9px] font-mono font-bold text-orange-600 dark:text-orange-400" title={`Current streak: ${stats.currentStreak} days`}>
                      <Flame size={9} className="fill-orange-500" />
                      <span>{stats.currentStreak}</span>
                    </div>
                  </div>
                  
                  {/* Day Checkboxes */}
                  <div 
                    className="flex-1 grid min-w-0" 
                    style={{ gridTemplateColumns: `repeat(${monthDays.length}, minmax(0, 1fr))` }}
                  >
                    {monthDays.map((dateObj, i) => {
                      const dateStr = formatDateString(dateObj);
                      const isCompleted = (completions[dateStr] || []).includes(habit.id);
                      const isToday = dateStr === todayStr;
                      
                      return (
                        <div 
                          key={i} 
                          className={`flex items-center justify-center py-1.5 px-0 min-w-0 ${isToday ? 'bg-emerald-500/5 dark:bg-emerald-500/10' : ''}`}
                        >
                          <button
                            onClick={() => toggleHabit(habit.id, dateStr)}
                            aria-label={`${habit.name} for ${dateStr}`}
                            className={`
                              w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 max-w-full rounded-[5px] sm:rounded-md flex items-center justify-center transition-all duration-150
                              ${isCompleted 
                                ? `${colorConfig.dot} text-white shadow-sm ${colorConfig.glow} scale-100` 
                                : 'bg-zinc-100 dark:bg-zinc-900/90 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-transparent border border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20'}
                            `}
                          >
                            <Check className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${isCompleted ? 'opacity-100' : 'opacity-0'}`} strokeWidth={3.5} />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* End-of-row progress */}
                  <div className="hidden lg:flex flex-col items-center justify-center p-2 border-l border-zinc-200 dark:border-white/10 shrink-0 w-20">
                    <div className="w-full bg-zinc-200 dark:bg-zinc-800 rounded-full h-1 overflow-hidden mb-1">
                      <div 
                        className={`h-full ${colorConfig.dot} transition-all duration-500`}
                        style={{ width: `${stats.completionRate}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between w-full text-[9px] font-mono text-zinc-500 dark:text-zinc-400">
                      <span>{stats.monthTotal}d</span>
                      <span className="font-bold text-zinc-700 dark:text-zinc-300">{stats.completionRate}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Daily Total Summary Row */}
          <div className="flex items-center border-t border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-white/[0.01]">
            <div className="p-2 sm:p-2.5 text-zinc-500 dark:text-zinc-400 font-mono text-[9px] sm:text-[10px] tracking-wider uppercase font-semibold border-r border-zinc-200 dark:border-white/10 shrink-0 w-28 sm:w-36 md:w-44 truncate">
              Daily Count
            </div>

            <div 
              className="flex-1 grid min-w-0" 
              style={{ gridTemplateColumns: `repeat(${monthDays.length}, minmax(0, 1fr))` }}
            >
              {monthDays.map((dateObj, i) => {
                const dStr = formatDateString(dateObj);
                const count = (completions[dStr] || []).length;
                const isPerfect = count === habits.length && habits.length > 0;
                const isToday = dStr === todayStr;

                return (
                  <div 
                    key={i} 
                    className={`flex items-center justify-center py-1.5 px-0 min-w-0 font-mono text-[9px] sm:text-[10px] ${isToday ? 'bg-emerald-500/10' : ''}`}
                  >
                    <span className={`
                      px-0.5 sm:px-1 py-0.2 rounded font-bold
                      ${isPerfect 
                        ? 'bg-emerald-500 text-white' 
                        : count > 0 
                          ? 'text-zinc-700 dark:text-zinc-300 font-medium' 
                          : 'text-zinc-400 dark:text-zinc-600'}
                    `}>
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="hidden lg:flex items-center justify-center p-2 text-zinc-500 dark:text-zinc-400 font-mono text-[9px] uppercase border-l border-zinc-200 dark:border-white/10 shrink-0 w-20">
              Total
            </div>
          </div>

          {/* Monthly Consistency Graph Area - Perfectly Synchronized with Habit Day Columns */}
          <div className="border-t border-zinc-200 dark:border-white/10 pt-3 pb-3 bg-white dark:bg-transparent">
            <div className="flex items-center">
              {/* Left Trend Summary block aligned with the habit name column */}
              <div className="p-2 sm:p-2.5 md:p-3 flex flex-col justify-center gap-0.5 shrink-0 border-r border-zinc-200 dark:border-white/10 w-28 sm:w-36 md:w-44">
                <div className="flex items-center gap-1.5">
                  <TrendingUp size={13} className="text-emerald-500 shrink-0" />
                  <span className="text-zinc-900 dark:text-white font-bold text-xs tracking-tight uppercase truncate">Trend</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="font-bold font-mono text-zinc-900 dark:text-white text-base sm:text-lg">{averageCompletion}</span>
                  <span className="text-zinc-500 text-[8px] sm:text-[9px] uppercase font-mono truncate">avg / day</span>
                </div>
                <p className="text-[9px] text-zinc-500 dark:text-zinc-400 truncate">
                  {totalCompletionsThisMonth} checkmarks
                </p>
              </div>

              {/* Synchronized Graph Grid matching the 31 day columns 1-to-1 */}
              <div 
                className="flex-1 grid min-w-0" 
                style={{ gridTemplateColumns: `repeat(${monthDays.length}, minmax(0, 1fr))` }}
              >
                <div className="contents">
                  <div className="col-span-full h-[90px] w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart 
                        data={graphData} 
                        margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="colorHabit" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.35}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(150,150,150,0.1)" />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#121218', 
                            border: '1px solid rgba(255,255,255,0.1)', 
                            borderRadius: '12px', 
                            color: '#fff', 
                            padding: '6px 10px',
                            boxShadow: '0 8px 16px rgba(0,0,0,0.3)'
                          }}
                          itemStyle={{ color: '#10b981', fontSize: '11px', fontWeight: 'bold' }}
                          labelStyle={{ color: '#a1a1aa', marginBottom: '2px', fontSize: '9px', fontFamily: 'monospace' }}
                          formatter={(value: number) => [`${value} / ${habits.length} habits`, 'Completed']}
                          labelFormatter={(_, payload) => payload[0]?.payload?.fullDate}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="count" 
                          stroke="#10b981" 
                          strokeWidth={2}
                          fillOpacity={1} 
                          fill="url(#colorHabit)"
                          animationDuration={600}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Right column placeholder matching the desktop Rate/Total column */}
              <div className="hidden lg:flex flex-col items-center justify-center p-2 text-zinc-400 dark:text-zinc-500 font-mono text-[9px] uppercase border-l border-zinc-200 dark:border-white/10 shrink-0 w-20">
                <BarChart3 size={16} className="text-zinc-400 dark:text-zinc-600 mb-0.5" />
                <span>Curve</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Habit Insights Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Most Consistent Habit */}
        {(() => {
          let topHabit = habits[0];
          let topCount = -1;
          habits.forEach(h => {
            const count = habitStats[h.id]?.monthTotal || 0;
            if (count > topCount) {
              topCount = count;
              topHabit = h;
            }
          });

          return (
            <div className="bg-white dark:bg-[#0f0f15] border border-zinc-200 dark:border-white/10 rounded-3xl p-5 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                <Award size={22} />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-semibold">
                  Top Habit This Month
                </span>
                <h4 className="text-base font-bold text-zinc-900 dark:text-white truncate mt-0.5">
                  {topHabit?.name || 'No habits yet'}
                </h4>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                  {topCount > 0 ? `${topCount} / ${monthDays.length} days (${Math.round((topCount / monthDays.length) * 100)}%)` : 'Start ticking habits!'}
                </p>
              </div>
            </div>
          );
        })()}

        {/* Highest Streak */}
        {(() => {
          let bestStreakHabit = habits[0];
          let maxStreak = 0;
          habits.forEach(h => {
            const s = habitStats[h.id]?.currentStreak || 0;
            if (s > maxStreak) {
              maxStreak = s;
              bestStreakHabit = h;
            }
          });

          return (
            <div className="bg-white dark:bg-[#0f0f15] border border-zinc-200 dark:border-white/10 rounded-3xl p-5 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                <Flame size={22} />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-semibold">
                  Active Leader Streak
                </span>
                <h4 className="text-base font-bold text-zinc-900 dark:text-white truncate mt-0.5">
                  {bestStreakHabit?.name || 'None'}
                </h4>
                <p className="text-xs text-orange-600 dark:text-orange-400 font-mono mt-0.5">
                  {maxStreak} consecutive days
                </p>
              </div>
            </div>
          );
        })()}

        {/* Kaizen Momentum Score */}
        <div className="bg-white dark:bg-[#0f0f15] border border-zinc-200 dark:border-white/10 rounded-3xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center shrink-0">
            <Sparkles size={22} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-semibold">
              Monthly Completion Rate
            </span>
            <h4 className="text-base font-bold text-zinc-900 dark:text-white truncate mt-0.5">
              {habits.length > 0 ? `${Math.round((totalCompletionsThisMonth / (habits.length * monthDays.length)) * 100)}% Momentum` : '0%'}
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
              Across all {habits.length} daily rituals
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

