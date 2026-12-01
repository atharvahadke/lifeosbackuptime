import { useState, useEffect, useMemo } from 'react';
import { 
  Flame, 
  Calendar, 
  Clock, 
  Github, 
  TrendingUp, 
  CheckCircle2, 
  Droplets, 
  Target, 
  Sparkles, 
  Compass, 
  Shield, 
  BookOpen, 
  Wallet, 
  ChevronRight, 
  Plus, 
  Shuffle, 
  ArrowUpRight, 
  Zap,
  Check,
  Layers,
  Dumbbell,
  Code2,
  Video,
  ListTodo,
  CheckCheck,
  PenTool,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import initialHabitsData from '../../data/habit.json';
import keyEventsData from '../../data/key-events.json';
import rulebookData from '../../data/rulebook.json';
import wealthData from '../../data/wealth.json';
import defaultChecklistData from '../../data/life-checklist.json';
import spaceBanner from '../assets/images/space_banner_1789189764910.jpg';

interface DashboardProps {
  onDayClick?: (date: string) => void;
  onNavigate?: (tab: string) => void;
}

interface QuickTask {
  id: string;
  label: string;
  category: 'health' | 'growth' | 'routine';
  completed: boolean;
}

interface StrategicGoal {
  id: string;
  label: string;
  category: 'wealth' | 'fitness' | 'tech' | 'content' | 'skills' | 'life';
  status: 'todo' | 'in_progress' | 'completed';
}

interface MasterHabitItem {
  id: string;
  name: string;
  color: string;
}

const HABIT_COLOR_THEMES: Record<string, { active: string; dot: string; text: string }> = {
  emerald: { active: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]', dot: 'bg-emerald-500', text: 'text-emerald-400' },
  purple: { active: 'text-purple-400 bg-purple-500/10 border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.15)]', dot: 'bg-purple-500', text: 'text-purple-400' },
  cyan: { active: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.15)]', dot: 'bg-cyan-500', text: 'text-cyan-400' },
  green: { active: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]', dot: 'bg-emerald-500', text: 'text-emerald-400' },
  amber: { active: 'text-amber-400 bg-amber-500/10 border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]', dot: 'bg-amber-500', text: 'text-amber-400' },
  orange: { active: 'text-orange-400 bg-orange-500/10 border-orange-500/30 shadow-[0_0_12px_rgba(249,115,22,0.15)]', dot: 'bg-orange-500', text: 'text-orange-400' },
  rose: { active: 'text-rose-400 bg-rose-500/10 border-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.15)]', dot: 'bg-rose-500', text: 'text-rose-400' },
  blue: { active: 'text-blue-400 bg-blue-500/10 border-blue-500/30 shadow-[0_0_12px_rgba(59,130,246,0.15)]', dot: 'bg-blue-500', text: 'text-blue-400' },
  indigo: { active: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30 shadow-[0_0_12px_rgba(99,102,241,0.15)]', dot: 'bg-indigo-500', text: 'text-indigo-400' },
};

export function Dashboard({ onDayClick, onNavigate }: DashboardProps) {
  const today = new Date();
  const year = today.getFullYear();
  const todayKey = `${year}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  const totalDays = isLeapYear ? 366 : 365;
  const startOfYear = new Date(year, 0, 1);
  const currentDayOfYear = Math.floor((today.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const daysRemaining = totalDays - currentDayOfYear;
  const percentage = ((currentDayOfYear / totalDays) * 100).toFixed(1);

  // Profile data & precise age
  const profileImage = "/profile.png";
  const [height, setHeight] = useState(() => localStorage.getItem('profile_height') || '175');
  const [weight, setWeight] = useState(() => localStorage.getItem('profile_weight') || '65');
  const [age, setAge] = useState('');

  // Daily Tasks State (persisted per day) - defaults to empty [] when browser storage is empty or wiped
  const [tasks, setTasks] = useState<QuickTask[]>(() => {
    try {
      const saved = localStorage.getItem(`lifeos_tasks_${todayKey}`);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return [];
  });

  const [newTaskInput, setNewTaskInput] = useState('');
  const [showAddTask, setShowAddTask] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(`lifeos_tasks_${todayKey}`, JSON.stringify(tasks));
    } catch (e) {
      console.error(e);
    }
  }, [tasks, todayKey]);

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskInput.trim()) return;
    const newTask: QuickTask = {
      id: `custom_${Date.now()}`,
      label: newTaskInput.trim(),
      category: 'routine',
      completed: false
    };
    setTasks(prev => [...prev, newTask]);
    setNewTaskInput('');
    setShowAddTask(false);
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const taskProgress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  // Hydration tracker (4L target = 8 glasses of 500ml)
  // Guaranteed persistent storage in browser localStorage per date, resetting to ZERO on every new day
  const [waterGlasses, setWaterGlasses] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`lifeos_water_${todayKey}`);
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 8) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load hydration', e);
    }
    return 0; // Starts from ZERO every new day!
  });

  // Always sync hydration count to localStorage for today's date
  useEffect(() => {
    try {
      localStorage.setItem(`lifeos_water_${todayKey}`, waterGlasses.toString());
    } catch (e) {
      console.error('Failed to save hydration', e);
    }
  }, [waterGlasses, todayKey]);

  const setWater = (count: number) => {
    const next = Math.max(0, Math.min(8, count));
    setWaterGlasses(next);
  };

  const updateWater = (delta: number) => {
    setWaterGlasses(prev => Math.max(0, Math.min(8, prev + delta)));
  };

  // Today's Primary Focus / Main Intent (persisted per day)
  const [dailyFocus, setDailyFocus] = useState(() => {
    return localStorage.getItem(`lifeos_daily_focus_${todayKey}`) || '';
  });
  const [isEditingFocus, setIsEditingFocus] = useState(false);

  // 2026 Strategic Goals & Milestones State
  const [strategicGoals, setStrategicGoals] = useState<StrategicGoal[]>(() => {
    try {
      const saved = localStorage.getItem('lifeos_strategic_goals_2026');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  const [goalFilter, setGoalFilter] = useState<'all' | 'in_progress' | 'completed' | 'todo'>('all');
  const [newGoalInput, setNewGoalInput] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState<StrategicGoal['category']>('wealth');
  const [showAddGoal, setShowAddGoal] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('lifeos_strategic_goals_2026', JSON.stringify(strategicGoals));
    } catch (e) {
      console.error(e);
    }
  }, [strategicGoals]);

  const cycleGoalStatus = (id: string) => {
    setStrategicGoals(prev => prev.map(goal => {
      if (goal.id !== id) return goal;
      const nextStatus: StrategicGoal['status'] = 
        goal.status === 'todo' ? 'in_progress' :
        goal.status === 'in_progress' ? 'completed' : 'todo';
      return { ...goal, status: nextStatus };
    }));
  };

  const deleteStrategicGoal = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setStrategicGoals(prev => prev.filter(g => g.id !== id));
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalInput.trim()) return;
    const newGoal: StrategicGoal = {
      id: `goal_${Date.now()}`,
      label: newGoalInput.trim(),
      category: newGoalCategory,
      status: 'in_progress'
    };
    setStrategicGoals(prev => [...prev, newGoal]);
    setNewGoalInput('');
    setShowAddGoal(false);
  };

  const completedGoalsCount = strategicGoals.filter(g => g.status === 'completed').length;
  const inProgressGoalsCount = strategicGoals.filter(g => g.status === 'in_progress').length;
  const goalsProgress = strategicGoals.length > 0 
    ? Math.round(((completedGoalsCount + inProgressGoalsCount * 0.5) / strategicGoals.length) * 100) 
    : 0;

  const filteredGoals = useMemo(() => {
    if (goalFilter === 'all') return strategicGoals;
    return strategicGoals.filter(g => g.status === goalFilter);
  }, [strategicGoals, goalFilter]);

  // Habits & completions loaded directly from habit.json (with master store sync)
  const [masterHabits, setMasterHabits] = useState<MasterHabitItem[]>(() => {
    try {
      const saved = localStorage.getItem('lifeos_habits_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.habits) && parsed.habits.length > 0) return parsed.habits;
      }
    } catch (e) {
      console.error(e);
    }
    return (initialHabitsData.habits || []) as MasterHabitItem[];
  });

  const [masterCompletions, setMasterCompletions] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('lifeos_habits_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.completions && typeof parsed.completions === 'object') {
          return { ...initialHabitsData.completions, ...parsed.completions };
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (initialHabitsData.completions || {}) as Record<string, string[]>;
  });

  // Keep in sync with HabitTracker component or other tabs
  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('lifeos_habits_master');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.habits)) {
            setMasterHabits(parsed.habits);
          }
          if (parsed.completions && typeof parsed.completions === 'object') {
            setMasterCompletions(parsed.completions);
          }
        }
      } catch (e) {
        console.error('Failed to sync habits in Dashboard', e);
      }
    };

    window.addEventListener('lifeos_habits_changed', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('lifeos_habits_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const todayCompletedHabits = useMemo(() => {
    return masterCompletions[todayKey] || [];
  }, [masterCompletions, todayKey]);

  const toggleCoreHabit = (habitId: string) => {
    const currentCompleted = masterCompletions[todayKey] || [];
    const updatedToday = currentCompleted.includes(habitId)
      ? currentCompleted.filter(id => id !== habitId)
      : [...currentCompleted, habitId];

    const updatedCompletions = {
      ...masterCompletions,
      [todayKey]: updatedToday
    };

    setMasterCompletions(updatedCompletions);

    try {
      const payload = {
        habits: masterHabits,
        completions: updatedCompletions
      };
      localStorage.setItem('lifeos_habits_master', JSON.stringify(payload));
      window.dispatchEvent(new Event('lifeos_habits_changed'));
    } catch (e) {
      console.error('Failed to save habit toggle to master store', e);
    }
  };

  // Life Checklist data synchronization
  const checklistItems = useMemo(() => {
    try {
      const saved = localStorage.getItem('lifeos_checklist_master');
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
    return (defaultChecklistData.items || []) as Array<{ id: string; title: string; category: string; completed: boolean }>;
  }, []);

  const checklistCompletedCount = checklistItems.filter(i => i.completed).length;

  // Rulebook Directive (Stoic principle of the day)
  const rules = useMemo(() => {
    try {
      const saved = localStorage.getItem('lifeos_rulebook_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.rules) && parsed.rules.length > 0) {
          return parsed.rules;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (rulebookData.rules || []) as Array<{ id: string | number; title: string; description: string; categoryId: string | number }>;
  }, []);
  const [activeRuleIndex, setActiveRuleIndex] = useState(() => {
    return Math.floor(Math.random() * (rules.length || 1));
  });

  const activeRule: { id: string; title: string; description: string; categoryId: string } = rules[activeRuleIndex] || {
    id: '11',
    title: 'Fight till END',
    description: 'Never resign after a blunder; even stalemate is a victory',
    categoryId: 'mindset'
  };

  const shuffleRule = () => {
    let nextIdx = Math.floor(Math.random() * rules.length);
    if (nextIdx === activeRuleIndex && rules.length > 1) {
      nextIdx = (nextIdx + 1) % rules.length;
    }
    setActiveRuleIndex(nextIdx);
  };

  // Precise Age calculation
  useEffect(() => {
    const calculateAge = () => {
      const birthDate = new Date(2008, 3, 11); // April 11, 2008
      const now = new Date();
      
      let years = now.getFullYear() - birthDate.getFullYear();
      let months = now.getMonth() - birthDate.getMonth();
      let days = now.getDate() - birthDate.getDate();

      if (days < 0) {
        months -= 1;
        const previousMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        days += previousMonth.getDate();
      }

      if (months < 0) {
        years -= 1;
        months += 12;
      }

      setAge(`${years}Y / ${months}M / ${days}D`);
    };

    calculateAge();
    const timer = setInterval(calculateAge, 1000 * 60 * 60);
    return () => clearInterval(timer);
  }, []);

  const updateStat = (key: 'height' | 'weight', value: string) => {
    if (key === 'height') {
      setHeight(value);
      localStorage.setItem('profile_height', value);
    } else {
      setWeight(value);
      localStorage.setItem('profile_weight', value);
    }
  };

  // Year Grid Setup
  const startDate = new Date(year, 0, 1);
  const startDayOfWeek = startDate.getDay();
  const emptyDaysAtStart = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

  const days = Array.from({ length: totalDays }, (_, i) => {
    const date = new Date(year, 0, i + 1);
    const dateString = `${year}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const keyEvent = (keyEventsData as Record<string, { title: string; note: string }>)[dateString];

    if (keyEvent) return { date: dateString, status: 'key-event', note: `${dateString}: ${keyEvent.title} - ${keyEvent.note}` };
    if (i + 1 <= currentDayOfYear) return { date: dateString, status: 'past', note: dateString };
    return { date: dateString, status: 'future', note: dateString };
  });

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* 🌌 Next-Level Cosmic Space Banner with Rich Cinematic Fade */}
      <motion.div 
        id="dashboard-space-banner"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative w-full rounded-3xl overflow-hidden border border-white/10 bg-[#07070c] shadow-[0_20px_50px_rgba(0,0,0,0.8)] min-h-[310px] md:min-h-[340px] flex flex-col justify-between"
      >
        {/* Background Space Image Layer */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <motion.img 
            src={spaceBanner} 
            alt="Cosmic Space Banner" 
            initial={{ scale: 1.08 }}
            animate={{ scale: 1 }}
            transition={{ duration: 2, ease: "easeOut" }}
            className="w-full h-full object-cover object-center transform"
            referrerPolicy="no-referrer"
          />
          
          {/* Multi-Directional Gradient Fades */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#07070c] via-[#07070c]/75 to-[#07070c]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07070c] via-[#07070c]/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#07070c]/60 via-transparent to-[#07070c]/90" />
          <div className="absolute inset-0 bg-radial-gradient from-transparent via-[#07070c]/20 to-[#07070c]/80" />
        </div>

        {/* Ambient Top Ticker Bar */}
        <div className="relative z-10 p-6 md:p-8 pb-0 flex flex-wrap items-center justify-between gap-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-emerald-400 font-mono text-[11px] md:text-xs tracking-[0.2em] uppercase font-bold flex items-center gap-1.5">
              <span>SYSTEM ONLINE</span>
              <span className="text-zinc-500">/</span>
              <span className="text-zinc-400">ATHARVA'S LIFE-OS</span>
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-zinc-400">
            <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-indigo-300 text-[11px]">
              DAY {currentDayOfYear} / {totalDays}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold">
              {percentage}% COMPLETED
            </span>
            <a 
              href="https://github.com/atharvahadke/LifeOS-atharva" 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-1.5 px-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all duration-300 flex items-center gap-1.5 text-[11px]"
              title="GitHub Profile"
            >
              <Github size={13} />
              <span className="hidden sm:inline font-bold">SOURCE</span>
            </a>
          </div>
        </div>

        {/* Banner Hero Core */}
        <div className="relative z-10 p-6 md:p-8 pt-4 md:pt-6 flex flex-col md:flex-row gap-6 md:gap-8 items-start md:items-center justify-between">
          <div className="flex gap-5 md:gap-7 items-center max-w-2xl">
            {/* Glowing Flame Core */}
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl border border-orange-500/40 bg-gradient-to-br from-orange-500/20 to-amber-600/10 flex items-center justify-center shadow-[0_0_40px_rgba(249,115,22,0.3)] shrink-0 backdrop-blur-sm">
              <Flame className="text-orange-400 animate-pulse" size={36} strokeWidth={2.2} />
            </div>

            {/* Typography */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] uppercase tracking-widest font-mono text-indigo-400 font-semibold flex items-center gap-1">
                  <Sparkles size={12} className="text-indigo-400" /> MISSION STATEMENT
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-6xl font-serif text-white tracking-tight drop-shadow-[0_2px_15px_rgba(0,0,0,0.8)] font-bold">
                FIGURE IT OUT
              </h1>
              <p className="text-zinc-300 text-xs md:text-sm mt-2 max-w-lg font-medium leading-relaxed drop-shadow">
                Relentless execution, unwavering discipline, and personal mastery. No excuses.
              </p>
            </div>
          </div>

          {/* Life Countdown & Goal Capsule */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0 w-full md:w-auto">
            <div className="bg-black/50 backdrop-blur-md border border-white/10 rounded-2xl p-3.5 px-5 flex items-center gap-4">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                <Calendar size={18} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-mono tracking-wider text-zinc-400">Timeline</p>
                <p className="text-xs md:text-sm font-mono text-white font-bold">11/04/2008 ➔ _/_/_</p>
              </div>
            </div>

            <div className="bg-black/50 backdrop-blur-md border border-white/10 rounded-2xl p-3.5 px-5 flex items-center gap-4">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Target size={18} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-mono tracking-wider text-zinc-400">Ultimate Goal</p>
                <p className="text-xs md:text-sm font-serif text-emerald-400 italic font-semibold">Peaceful End & No Regrets</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Command Navigation Strip */}
        <div className="relative z-10 p-4 md:px-8 bg-black/40 backdrop-blur-md border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-zinc-400 text-[11px] font-mono">
            <Clock size={14} className="text-zinc-500" />
            <span>{daysRemaining} DAYS REMAINING IN {year}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate?.('daily-log')}
              className="px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 text-xs font-medium transition-all flex items-center gap-1.5"
            >
              <Zap size={13} />
              <span>Log Today</span>
            </button>
            <button
              onClick={() => {
                const el = document.getElementById('strategic-roadmap-card');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-medium transition-all flex items-center gap-1.5"
            >
              <Target size={13} className="text-emerald-400" />
              <span>2026 Roadmap</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* 🚀 Quick Navigation Command Hub (Direct access to all pillars) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
        {[
          { id: 'daily-log', title: 'Daily Log', desc: 'Reflect & track', icon: Calendar, color: 'text-indigo-400', border: 'hover:border-indigo-500/40', bg: 'bg-indigo-500/10' },
          { id: 'habit-tracker', title: 'Habits', desc: 'Consistency grid', icon: Flame, color: 'text-orange-400', border: 'hover:border-orange-500/40', bg: 'bg-orange-500/10' },
          { id: 'life-checklist', title: 'Checklist', desc: `${checklistCompletedCount}/${checklistItems.length} Dreams`, icon: ListTodo, color: 'text-cyan-400', border: 'hover:border-cyan-500/40', bg: 'bg-cyan-500/10' },
          { id: 'wealth', title: 'Wealth', desc: wealthData.overview?.netWorth ? `₹${((wealthData.overview.netWorth)/1000).toFixed(0)}k net worth` : 'Ledger & budget', icon: Wallet, color: 'text-amber-400', border: 'hover:border-amber-500/40', bg: 'bg-amber-500/10' },
          { id: 'rulebook', title: 'Rulebook', desc: `${rules.length} Core Laws`, icon: BookOpen, color: 'text-purple-400', border: 'hover:border-purple-500/40', bg: 'bg-purple-500/10' },
          { id: 'planning', title: 'Planning', desc: 'Strategic flow', icon: Compass, color: 'text-emerald-400', border: 'hover:border-emerald-500/40', bg: 'bg-emerald-500/10' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate?.(item.id)}
            className={`p-4 rounded-2xl bg-[#0d0d12] border border-white/5 ${item.border} text-left transition-all duration-300 group flex flex-col justify-between hover:scale-[1.02] shadow-lg`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 rounded-xl ${item.bg} flex items-center justify-center ${item.color}`}>
                <item.icon size={18} />
              </div>
              <ArrowUpRight size={14} className="text-zinc-600 group-hover:text-white transition-colors" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors">{item.title}</h4>
              <p className="text-[11px] text-zinc-500 mt-0.5">{item.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* ⚡ Core Operations Grid: Protocol Tasks, Focus Engine, and Vitals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        
        {/* Card 1: Today's Mission & Protocol Tasks */}
        <motion.div 
          id="dashboard-tasks-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="lg:col-span-2 bg-[#0c0c12] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between"
        >
          <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/5">
              <div>
                <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs uppercase tracking-widest font-semibold mb-1">
                  <CheckCircle2 size={15} />
                  <span>TODAY'S MISSION PROTOCOL</span>
                </div>
                <h2 className="text-2xl font-serif text-white font-bold tracking-wide">Daily Non-Negotiables</h2>
              </div>

              {/* Progress Pill */}
              <div className="flex items-center gap-3 bg-black/40 border border-white/10 p-2 px-4 rounded-2xl">
                <div className="text-right">
                  <p className="text-[10px] text-zinc-400 uppercase font-mono">Completion</p>
                  <p className="text-sm font-bold font-mono text-emerald-400">{completedCount}/{tasks.length} ({taskProgress}%)</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-mono text-xs font-bold">
                  {taskProgress}%
                </div>
              </div>
            </div>

            {/* Daily Primary Intent / North Star Focus */}
            <div className="mt-4 p-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent border border-indigo-500/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-6 h-6 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                  <Sparkles size={13} />
                </div>
                {isEditingFocus ? (
                  <form 
                    onSubmit={(e) => { e.preventDefault(); setIsEditingFocus(false); }} 
                    className="flex-1 flex gap-2"
                  >
                    <input
                      type="text"
                      value={dailyFocus}
                      onChange={(e) => {
                        setDailyFocus(e.target.value);
                        localStorage.setItem(`lifeos_daily_focus_${todayKey}`, e.target.value);
                      }}
                      placeholder="What is your single #1 priority for today?"
                      className="w-full bg-black/60 border border-indigo-500/40 rounded-lg px-2.5 py-1 text-xs text-white outline-none font-medium"
                      autoFocus
                      onBlur={() => setIsEditingFocus(false)}
                    />
                  </form>
                ) : (
                  <div 
                    onClick={() => setIsEditingFocus(true)}
                    className="cursor-pointer group/focus flex items-center gap-2 min-w-0 flex-1"
                    title="Click to set today's primary objective"
                  >
                    <span className="text-[10px] uppercase font-mono tracking-wider text-indigo-400 font-bold shrink-0">
                      PRIMARY INTENT:
                    </span>
                    <span className="text-xs text-zinc-200 font-medium truncate group-hover/focus:text-white transition-colors">
                      {dailyFocus || "Click to set your single #1 priority for today..."}
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsEditingFocus(prev => !prev)}
                className="text-[11px] font-mono text-zinc-400 hover:text-indigo-300 transition-colors shrink-0"
              >
                {isEditingFocus ? "Done" : "Edit"}
              </button>
            </div>

            {/* Task Progress Bar */}
            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden my-5">
              <motion.div 
                className="bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${taskProgress}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </div>

            {/* Task List */}
            <div className="space-y-2.5 mt-2">
              {tasks.length === 0 ? (
                <div className="py-8 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-2xl p-6">
                  <p className="text-zinc-400 text-sm font-medium">No tasks logged for today.</p>
                  <p className="text-zinc-500 text-xs mt-1">Browser storage is clean. Add your daily priorities or non-negotiables.</p>
                  <div className="mt-4 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => setShowAddTask(true)}
                      className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-mono transition-colors bg-indigo-500/10 hover:bg-indigo-500/20 px-4 py-2 rounded-xl border border-indigo-500/20 cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>Add First Task</span>
                    </button>
                  </div>
                </div>
              ) : (
                tasks.map((task) => (
                  <div 
                    key={task.id}
                    onClick={() => toggleTask(task.id)}
                    className={`p-3.5 px-4 rounded-2xl border transition-all duration-200 flex items-center justify-between cursor-pointer group select-none ${
                      task.completed 
                        ? 'bg-emerald-500/5 border-emerald-500/20 text-zinc-400' 
                        : 'bg-white/[0.03] border-white/5 hover:border-white/15 text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0 pr-2">
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleTask(task.id);
                        }}
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all shrink-0 ${
                          task.completed 
                            ? 'bg-emerald-500 border-emerald-500 text-black shadow-[0_0_12px_rgba(16,185,129,0.4)]' 
                            : 'border-white/20 bg-black/40 group-hover:border-indigo-400'
                        }`}
                        aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
                      >
                        {task.completed && <Check size={14} strokeWidth={3} />}
                      </button>
                      <span className={`text-sm font-medium truncate ${task.completed ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                        {task.label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => deleteTask(task.id, e)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all opacity-70 group-hover:opacity-100 shrink-0"
                      title="Delete task"
                      aria-label={`Delete task ${task.label}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Inline Add Task Form */}
            <AnimatePresence>
              {showAddTask && (
                <motion.form 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleAddTask}
                  className="mt-3 flex gap-2"
                >
                  <input 
                    type="text"
                    placeholder="Enter new objective..."
                    value={newTaskInput}
                    onChange={(e) => setNewTaskInput(e.target.value)}
                    autoFocus
                    className="flex-1 bg-black/60 border border-white/15 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-600 font-medium"
                  />
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    Add
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowAddTask(false)}
                    className="px-3 py-2 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-xs"
                  >
                    Cancel
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Actions */}
          <div className="flex items-center justify-between pt-5 mt-4 border-t border-white/5">
            <button
              onClick={() => setShowAddTask(prev => !prev)}
              className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-mono transition-colors"
            >
              <Plus size={15} />
              <span>Add Custom Task</span>
            </button>

            <button
              onClick={() => onNavigate?.('habit-tracker')}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 font-mono transition-colors"
            >
              <span>View Habit Matrix</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </motion.div>

        {/* Card 2: Profile & Life Vitals */}
        <motion.div 
          id="dashboard-vitals-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="bg-[#0c0c12] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between"
        >
          <div>
            {/* Avatar & Identity */}
            <div className="flex flex-col items-center text-center pb-6 border-b border-white/5">
              <div className="relative mb-4 group">
                <div className="w-20 h-20 rounded-full border-2 border-indigo-500/40 p-1 bg-gradient-to-tr from-orange-500 via-indigo-500 to-sky-400 group-hover:scale-105 transition-transform shadow-[0_0_25px_rgba(99,102,241,0.25)]">
                  <div className="w-full h-full rounded-full bg-[#121212] flex items-center justify-center overflow-hidden">
                    <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 border-2 border-[#0c0c12] flex items-center justify-center text-black">
                  <Zap size={13} strokeWidth={2.5} />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-white tracking-tight">Atharva</h3>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono uppercase font-bold">
                  Active
                </span>
              </div>
              <p className="text-zinc-500 text-xs mt-0.5">Life Architect // Solo Operator</p>
            </div>

            {/* Life Metrics */}
            <div className="space-y-4 mt-6">
              {/* Age */}
              <div className="bg-black/40 rounded-2xl p-3.5 px-4 border border-white/5">
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono font-bold mb-0.5">Precise Age</p>
                <p className="text-base font-mono text-white font-bold tracking-wider">{age}</p>
              </div>

              {/* Height & Weight */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-black/40 rounded-2xl p-3 px-4 border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono font-bold mb-0.5">Height</p>
                  <div className="flex items-baseline gap-1">
                    <input 
                      type="text" 
                      value={height} 
                      onChange={(e) => updateStat('height', e.target.value)}
                      className="bg-transparent text-base font-mono font-bold text-white w-12 outline-none focus:text-indigo-400 transition-colors"
                    />
                    <span className="text-[10px] text-zinc-500 font-mono font-bold uppercase">cm</span>
                  </div>
                </div>
                <div className="bg-black/40 rounded-2xl p-3 px-4 border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono font-bold mb-0.5">Weight</p>
                  <div className="flex items-baseline gap-1">
                    <input 
                      type="text" 
                      value={weight} 
                      onChange={(e) => updateStat('weight', e.target.value)}
                      className="bg-transparent text-base font-mono font-bold text-white w-12 outline-none focus:text-indigo-400 transition-colors"
                    />
                    <span className="text-[10px] text-zinc-500 font-mono font-bold uppercase">kg</span>
                  </div>
                </div>
              </div>

              {/* Water Intake Tracker (4L / 8 cups) - Persistent in localStorage, resets each day */}
              <div className="bg-black/40 rounded-2xl p-3.5 px-4 border border-white/5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-sky-400 font-mono text-[11px] font-bold">
                    <Droplets size={14} />
                    <span>HYDRATION (4L GOAL)</span>
                  </div>
                  <span className="text-xs font-mono text-zinc-300 font-bold">
                    {(waterGlasses * 0.5).toFixed(1)}L / 4.0L
                  </span>
                </div>
                
                {/* 8 cups grid (500ml per bar) */}
                <div className="grid grid-cols-8 gap-1.5 my-2">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setWater(i + 1 === waterGlasses ? i : i + 1)}
                      className={`h-6 rounded-md border transition-all cursor-pointer ${
                        i < waterGlasses 
                          ? 'bg-sky-500 border-sky-400 shadow-[0_0_8px_rgba(14,165,233,0.5)]' 
                          : 'bg-white/5 border-white/10 hover:border-sky-500/40'
                      }`}
                      title={`Glass ${i + 1}: ${(i + 1) * 0.5}L (${(i + 1) * 500}ml)`}
                    />
                  ))}
                </div>
                
                <div className="flex justify-between items-center text-[10px] text-zinc-500 font-mono mt-1">
                  <span>{waterGlasses}/8 glasses ({waterGlasses * 500}ml)</span>
                  <div className="flex items-center gap-2">
                    <button 
                      type="button" 
                      onClick={() => updateWater(-1)} 
                      disabled={waterGlasses <= 0}
                      className="hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      -0.5L
                    </button>
                    <span>|</span>
                    <button 
                      type="button" 
                      onClick={() => updateWater(1)} 
                      disabled={waterGlasses >= 8}
                      className="hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      +0.5L
                    </button>
                    <span>|</span>
                    <button 
                      type="button" 
                      onClick={() => setWater(0)} 
                      className="hover:text-rose-400 transition-colors"
                      title="Reset today's water to 0"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Creed */}
          <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 mt-6">
            <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest font-mono mb-1">Personal Creed</p>
            <p className="text-xs text-zinc-300 leading-relaxed font-serif italic">"Be consistent. Never complain, never explain. Figure it out."</p>
          </div>
        </motion.div>
      </div>

      {/* 🎯 High-Utility 2026 Strategic Roadmap & Stoic Directive Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        
        {/* Card 1: 2026 Strategic Roadmap & Milestones (Replaced Deep Work Protocol) */}
        <motion.div 
          id="strategic-roadmap-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="lg:col-span-2 bg-[#0c0c12] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between"
        >
          <div>
            {/* Header with Title & Filter Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/5">
              <div>
                <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs uppercase tracking-widest font-semibold mb-1">
                  <Target size={15} />
                  <span>2026 STRATEGIC ROADMAP</span>
                </div>
                <h2 className="text-2xl font-serif text-white font-bold tracking-wide">Year Resolutions & Milestones</h2>
              </div>

              {/* Progress Pill */}
              <div className="flex items-center gap-3 bg-black/40 border border-white/10 p-2 px-4 rounded-2xl">
                <div className="text-right">
                  <p className="text-[10px] text-zinc-400 uppercase font-mono">Execution Pace</p>
                  <p className="text-sm font-bold font-mono text-emerald-400">
                    {completedGoalsCount} Done • {inProgressGoalsCount} Active
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-mono text-xs font-bold">
                  {goalsProgress}%
                </div>
              </div>
            </div>

            {/* Filter Tabs & Add Goal Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-3 my-4">
              <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-xl border border-white/5">
                {(['all', 'in_progress', 'completed', 'todo'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setGoalFilter(filter)}
                    className={`px-3 py-1 text-xs font-mono font-bold rounded-lg transition-all capitalize ${
                      goalFilter === filter 
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {filter === 'in_progress' ? 'Active' : filter}
                  </button>
                ))}
              </div>

              <span className="text-[11px] font-mono text-zinc-500">
                Click any status pill to cycle: Todo ➔ Active ➔ Done
              </span>
            </div>

            {/* Milestone Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
              {filteredGoals.length === 0 ? (
                <div className="col-span-full py-8 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-2xl p-6">
                  <p className="text-zinc-400 text-sm font-medium">
                    {strategicGoals.length === 0 
                      ? 'No resolutions or milestones added yet.' 
                      : 'No milestones found in this filter view.'}
                  </p>
                  <p className="text-zinc-500 text-xs mt-1">
                    {strategicGoals.length === 0 
                      ? 'Browser storage is clean. Click below to add your personal 2026 goals.' 
                      : 'Switch filters above or add a new milestone.'}
                  </p>
                  <div className="mt-4 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => setShowAddGoal(true)}
                      className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-mono transition-colors bg-emerald-500/10 hover:bg-emerald-500/20 px-4 py-2 rounded-xl border border-emerald-500/20 cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>Add First Milestone</span>
                    </button>
                  </div>
                </div>
              ) : (
                filteredGoals.map((goal) => {
                  const getCategoryIcon = (cat: StrategicGoal['category']) => {
                    switch (cat) {
                      case 'wealth': return <Wallet size={15} className="text-amber-400" />;
                      case 'fitness': return <Dumbbell size={15} className="text-rose-400" />;
                      case 'tech': return <Code2 size={15} className="text-sky-400" />;
                      case 'content': return <Video size={15} className="text-purple-400" />;
                      case 'skills': return <PenTool size={15} className="text-indigo-400" />;
                      default: return <Sparkles size={15} className="text-emerald-400" />;
                    }
                  };

                  return (
                    <div 
                      key={goal.id}
                      className="p-3.5 px-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-white/15 transition-all flex items-start justify-between gap-3 group"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-xl bg-black/40 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                          {getCategoryIcon(goal.category)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-white group-hover:text-emerald-300 transition-colors leading-snug break-words whitespace-normal">
                            {goal.label}
                          </p>
                          <p className="text-[10px] font-mono uppercase text-zinc-500 mt-1">
                            {goal.category}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                        {/* Interactive Status Pill */}
                        <button
                          type="button"
                          onClick={() => cycleGoalStatus(goal.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider shrink-0 border transition-all cursor-pointer flex items-center gap-1.5 ${
                            goal.status === 'completed'
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                              : goal.status === 'in_progress'
                              ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                              : 'bg-zinc-800/40 border-zinc-700/50 text-zinc-400 hover:border-zinc-500'
                          }`}
                          title="Click to toggle status"
                        >
                          {goal.status === 'completed' ? (
                            <>
                              <CheckCheck size={11} strokeWidth={2.5} />
                              <span>Done</span>
                            </>
                          ) : goal.status === 'in_progress' ? (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                              <span>Active</span>
                            </>
                          ) : (
                            <span>Queued</span>
                          )}
                        </button>

                        {/* Delete Milestone Button */}
                        <button
                          type="button"
                          onClick={(e) => deleteStrategicGoal(goal.id, e)}
                          className="p-1 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all opacity-60 hover:opacity-100 group-hover:opacity-100 shrink-0"
                          title="Delete milestone"
                          aria-label={`Delete milestone ${goal.label}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Inline Add Goal Form */}
            <AnimatePresence>
              {showAddGoal && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleAddGoal}
                  className="mt-3 flex flex-wrap gap-2 pt-2"
                >
                  <input
                    type="text"
                    placeholder="Enter new 2026 resolution milestone..."
                    value={newGoalInput}
                    onChange={(e) => setNewGoalInput(e.target.value)}
                    autoFocus
                    className="flex-1 min-w-[200px] bg-black/60 border border-white/15 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 placeholder:text-zinc-600 font-medium"
                  />
                  <select
                    value={newGoalCategory}
                    onChange={(e) => setNewGoalCategory(e.target.value as StrategicGoal['category'])}
                    className="bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500 font-mono"
                  >
                    <option value="wealth">Wealth</option>
                    <option value="fitness">Fitness</option>
                    <option value="tech">Tech & Code</option>
                    <option value="content">Content</option>
                    <option value="skills">Skills</option>
                    <option value="life">Life</option>
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    Add Milestone
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddGoal(false)}
                    className="px-3 py-2 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-xs"
                  >
                    Cancel
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Quick Core Habit Log Section */}
            <div className="mt-6 pt-5 border-t border-white/5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Flame size={14} className="text-orange-400" />
                  <span className="text-xs font-mono uppercase tracking-widest text-zinc-300 font-bold">
                    Today's Core Habit Log
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-zinc-400">
                    <strong className="text-white">{todayCompletedHabits.length}</strong> of {masterHabits.length} completed
                  </span>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('habit-tracker')}
                      className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                    >
                      Manage Habits →
                    </button>
                  )}
                </div>
              </div>

              {masterHabits.length === 0 ? (
                <div className="py-6 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-2xl p-4">
                  <p className="text-zinc-400 text-xs font-medium">No habits found in habit.json.</p>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('habit-tracker')}
                      className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 font-mono underline cursor-pointer"
                    >
                      Open Habit Tracker to add habits
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                  {masterHabits.map((habit) => {
                    const isDone = todayCompletedHabits.includes(habit.id);
                    const colorStyle = HABIT_COLOR_THEMES[habit.color] || HABIT_COLOR_THEMES.emerald;
                    return (
                      <button
                        key={habit.id}
                        type="button"
                        onClick={() => toggleCoreHabit(habit.id)}
                        className={`p-2.5 px-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 select-none cursor-pointer ${
                          isDone 
                            ? `${colorStyle.active}` 
                            : 'bg-white/[0.02] border-white/5 text-zinc-500 hover:border-white/15'
                        }`}
                        title={isDone ? `Mark "${habit.name}" as pending` : `Mark "${habit.name}" as completed for today`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className={`w-2 h-2 rounded-full ${colorStyle.dot} shrink-0`} />
                            <p className={`text-xs font-semibold truncate ${isDone ? 'text-white' : 'text-zinc-300'}`}>
                              {habit.name}
                            </p>
                          </div>
                          <p className="text-[10px] font-mono text-zinc-500">
                            {isDone ? '✓ Completed' : 'Tap to log'}
                          </p>
                        </div>
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
                          isDone ? 'border-current bg-white/15 text-white' : 'border-white/10 text-transparent'
                        }`}>
                          {isDone && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer Navigation */}
          <div className="flex items-center justify-between pt-5 mt-5 border-t border-white/5">
            <button
              onClick={() => setShowAddGoal(prev => !prev)}
              className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-mono transition-colors"
            >
              <Plus size={15} />
              <span>Add Strategic Goal</span>
            </button>

            <button
              onClick={() => onNavigate?.('planning')}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 font-mono transition-colors"
            >
              <span>Explore Interactive Flow</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </motion.div>

        {/* Card 2: Stoic Directive / Rulebook Principle Card */}
        <motion.div 
          id="stoic-directive-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="bg-[#0c0c12] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/5">
              <div className="flex items-center gap-2 text-purple-400 font-mono text-xs uppercase tracking-widest font-semibold">
                <Shield size={15} />
                <span>DAILY DIRECTIVE</span>
              </div>

              <button
                onClick={shuffleRule}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all text-xs flex items-center gap-1 font-mono cursor-pointer"
                title="Shuffle Directive"
              >
                <Shuffle size={13} />
                <span>Rotate</span>
              </button>
            </div>

            <div className="my-6">
              <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-md bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold">
                LAW #{activeRule.id || '11'} • {activeRule.categoryId || 'Mindset'}
              </span>

              <h3 className="text-2xl font-serif text-white font-bold mt-4 mb-3 tracking-wide">
                "{activeRule.title}"
              </h3>

              <p className="text-zinc-300 text-sm leading-relaxed font-sans bg-black/40 p-4 rounded-2xl border border-white/5">
                {activeRule.description}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-[11px] text-zinc-500 font-mono">{rules.length} Core Laws Available</span>
            <button
              onClick={() => onNavigate?.('rulebook')}
              className="text-xs text-purple-400 hover:text-purple-300 font-mono flex items-center gap-1"
            >
              <span>View Rulebook</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </motion.div>

      </div>

      {/* 📅 Year Progress Grid Matrix (Life Heatmap) */}
      <motion.div 
        id="dashboard-year-matrix"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.7 }}
        className="bg-[#0c0c12] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-3.5 h-3.5 rounded-[4px] bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.5)]" />
            <div>
              <h2 className="text-zinc-200 font-mono text-xs md:text-sm tracking-[0.15em] uppercase font-bold flex items-center gap-2">
                Year Progress {year} <span className="text-indigo-400">— {percentage}%</span>
              </h2>
              <p className="text-[11px] text-zinc-500 mt-0.5">Click any day block to inspect or log notes for that date</p>
            </div>
          </div>
          
          <div className="flex items-center gap-5 text-[11px] font-mono tracking-wider uppercase text-zinc-400">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-[2px] bg-indigo-500" />
              <span>Past ({currentDayOfYear})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-[2px] bg-zinc-800" />
              <span>Future ({daysRemaining})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-[2px] bg-emerald-500" />
              <span>Key Event</span>
            </div>
          </div>
        </div>

        {/* Heatmap Matrix */}
        <div className="w-full overflow-hidden">
          <div 
            className="grid w-full"
            style={{ 
              gridTemplateColumns: 'repeat(53, minmax(0, 1fr))',
              gridTemplateRows: 'repeat(7, 1fr)',
              gridAutoFlow: 'column',
              gap: 'max(2px, 0.22vw)'
            }}
          >
            {/* Empty days offset */}
            {Array.from({ length: emptyDaysAtStart }).map((_, i) => (
              <div key={`empty-${i}`} className="w-full aspect-square opacity-0 pointer-events-none" />
            ))}
            
            {/* Day Cells */}
            {days.map((day, i) => (
              <div 
                key={i}
                title={day.note}
                onClick={() => onDayClick?.(day.date)}
                className={`
                  w-full aspect-square rounded-[2px] sm:rounded-[3px] transition-all duration-200 hover:scale-150 hover:shadow-lg hover:z-50 relative cursor-pointer
                  ${day.status === 'past' ? 'bg-indigo-500/80 shadow-[inset_0_0_8px_rgba(99,102,241,0.2)]' : ''}
                  ${day.status === 'future' ? 'bg-zinc-800/40 hover:bg-zinc-700' : ''}
                  ${day.status === 'key-event' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : ''}
                `}
              />
            ))}
          </div>
        </div>
      </motion.div>

    </div>
  );
}
