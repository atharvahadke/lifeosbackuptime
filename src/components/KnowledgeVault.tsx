import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  GraduationCap, 
  Brain, 
  Quote as QuoteIcon, 
  Search, 
  Plus, 
  Check, 
  Copy, 
  FileCode, 
  Github, 
  Download, 
  Upload, 
  RotateCcw, 
  Trash2, 
  Edit2, 
  Star, 
  CheckCircle2, 
  Circle, 
  ExternalLink, 
  Sparkles, 
  X, 
  ChevronRight, 
  ChevronDown, 
  Layers, 
  Filter, 
  SlidersHorizontal,
  Bookmark,
  TrendingUp,
  Award
} from 'lucide-react';
import initialVaultData from '../../data/vault.json';

export type VaultSubTab = 'books' | 'skills' | 'models' | 'quotes';

export interface BookItem {
  id: string;
  title: string;
  author: string;
  category: string;
  status: 'reading' | 'finished' | 'want-to-read';
  rating: number; // 0-5
  progress: number; // 0-100%
  totalPages?: number;
  currentPage?: number;
  coverColor?: string;
  summary: string;
  keyTakeaways: string[];
  favoriteQuote?: string;
}

export interface SkillMilestone {
  name: string;
  completed: boolean;
}

export interface SkillItem {
  id: string;
  title: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Mastery';
  progress: number; // 0-100%
  target: string;
  milestones: SkillMilestone[];
  resources: string[];
}

export interface MentalModelItem {
  id: string;
  title: string;
  category: string;
  coreIdea: string;
  origin: string;
  application: string;
  tags: string[];
}

export interface QuoteItem {
  id: string;
  quote: string;
  author: string;
  source: string;
  category: string;
}

export interface VaultData {
  books: BookItem[];
  skills: SkillItem[];
  mentalModels: MentalModelItem[];
  quotes: QuoteItem[];
}

const STORAGE_KEY = 'lifeos_knowledge_vault_master';

export function KnowledgeVault() {
  // Master vault state initialized from localStorage with fallback to default JSON
  const [vault, setVault] = useState<VaultData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.books && parsed.skills) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to parse vault data from localStorage:', e);
    }
    return initialVaultData as VaultData;
  });

  const [activeSubTab, setActiveSubTab] = useState<VaultSubTab>('books');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [bookStatusFilter, setBookStatusFilter] = useState<'all' | 'reading' | 'finished' | 'want-to-read'>('all');

  // Modals & Feedback
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<{ type: VaultSubTab; item: any } | null>(null);
  const [quickCopied, setQuickCopied] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  // Form states for adding / editing
  const [formType, setFormType] = useState<VaultSubTab>('books');
  const [formTitle, setFormTitle] = useState('');
  const [formAuthorOrOrigin, setFormAuthorOrOrigin] = useState('');
  const [formCategory, setFormCategory] = useState('Self-Growth');
  const [formStatus, setFormStatus] = useState<'reading' | 'finished' | 'want-to-read'>('reading');
  const [formRating, setFormRating] = useState<number>(5);
  const [formCurrentPage, setFormCurrentPage] = useState<number>(0);
  const [formTotalPages, setFormTotalPages] = useState<number>(300);
  const [formSummary, setFormSummary] = useState('');
  const [formKeyTakeaways, setFormKeyTakeaways] = useState<string[]>(['']);
  const [formFavoriteQuote, setFormFavoriteQuote] = useState('');
  // Skill specific
  const [formSkillLevel, setFormSkillLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced' | 'Mastery'>('Intermediate');
  const [formSkillTarget, setFormSkillTarget] = useState('');
  const [formSkillMilestones, setFormSkillMilestones] = useState<string[]>(['']);
  const [formSkillResources, setFormSkillResources] = useState<string[]>(['']);
  // Model specific
  const [formModelCoreIdea, setFormModelCoreIdea] = useState('');
  const [formModelApplication, setFormModelApplication] = useState('');
  const [formModelTags, setFormModelTags] = useState('');
  // Quote specific
  const [formQuoteSource, setFormQuoteSource] = useState('');

  // Persist helper
  const saveVault = (newData: VaultData) => {
    setVault(newData);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newData, null, 2));
    } catch (e) {
      console.error('Failed to save vault to localStorage:', e);
    }
  };

  // Vitals & Metrics Calculation
  const vitals = useMemo(() => {
    const totalBooks = vault.books.length;
    const completedBooks = vault.books.filter(b => b.status === 'finished').length;
    const currentlyReading = vault.books.filter(b => b.status === 'reading').length;
    
    const totalSkills = vault.skills.length;
    const avgSkillProgress = totalSkills > 0 
      ? Math.round(vault.skills.reduce((acc, s) => acc + s.progress, 0) / totalSkills)
      : 0;

    const totalModels = vault.mentalModels.length;
    const totalQuotes = vault.quotes.length;

    return {
      totalBooks,
      completedBooks,
      currentlyReading,
      totalSkills,
      avgSkillProgress,
      totalModels,
      totalQuotes
    };
  }, [vault]);

  // Categories present in active sub-tab
  const categoriesForCurrentTab = useMemo(() => {
    const set = new Set<string>();
    if (activeSubTab === 'books') {
      vault.books.forEach(b => b.category && set.add(b.category));
    } else if (activeSubTab === 'skills') {
      vault.skills.forEach(s => s.category && set.add(s.category));
    } else if (activeSubTab === 'models') {
      vault.mentalModels.forEach(m => m.category && set.add(m.category));
    } else if (activeSubTab === 'quotes') {
      vault.quotes.forEach(q => q.category && set.add(q.category));
    }
    return ['All', ...Array.from(set)];
  }, [vault, activeSubTab]);

  // Filtered Books
  const filteredBooks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return vault.books.filter(b => {
      const matchCat = selectedCategory === 'All' || b.category === selectedCategory;
      const matchStatus = bookStatusFilter === 'all' || b.status === bookStatusFilter;
      const matchQuery = !q || 
        b.title.toLowerCase().includes(q) || 
        b.author.toLowerCase().includes(q) || 
        b.summary?.toLowerCase().includes(q) ||
        b.keyTakeaways?.some(t => t.toLowerCase().includes(q));
      return matchCat && matchStatus && matchQuery;
    });
  }, [vault.books, searchQuery, selectedCategory, bookStatusFilter]);

  // Filtered Skills
  const filteredSkills = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return vault.skills.filter(s => {
      const matchCat = selectedCategory === 'All' || s.category === selectedCategory;
      const matchQuery = !q || 
        s.title.toLowerCase().includes(q) || 
        s.target?.toLowerCase().includes(q) ||
        s.milestones?.some(m => m.name.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [vault.skills, searchQuery, selectedCategory]);

  // Filtered Mental Models
  const filteredModels = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return vault.mentalModels.filter(m => {
      const matchCat = selectedCategory === 'All' || m.category === selectedCategory;
      const matchQuery = !q || 
        m.title.toLowerCase().includes(q) || 
        m.coreIdea?.toLowerCase().includes(q) ||
        m.origin?.toLowerCase().includes(q) ||
        m.application?.toLowerCase().includes(q) ||
        m.tags?.some(t => t.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [vault.mentalModels, searchQuery, selectedCategory]);

  // Filtered Quotes
  const filteredQuotes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return vault.quotes.filter(qItem => {
      const matchCat = selectedCategory === 'All' || qItem.category === selectedCategory;
      const matchQuery = !q || 
        qItem.quote.toLowerCase().includes(q) || 
        qItem.author.toLowerCase().includes(q) ||
        qItem.source?.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [vault.quotes, searchQuery, selectedCategory]);

  // Quick Action: Toggle Skill Milestone
  const handleToggleMilestone = (skillId: string, milestoneIndex: number) => {
    const updatedSkills = vault.skills.map(s => {
      if (s.id === skillId) {
        const updatedMilestones = [...s.milestones];
        updatedMilestones[milestoneIndex] = {
          ...updatedMilestones[milestoneIndex],
          completed: !updatedMilestones[milestoneIndex].completed
        };
        const completedCount = updatedMilestones.filter(m => m.completed).length;
        const newProgress = Math.round((completedCount / updatedMilestones.length) * 100);
        return {
          ...s,
          milestones: updatedMilestones,
          progress: newProgress
        };
      }
      return s;
    });
    saveVault({ ...vault, skills: updatedSkills });
  };

  // Quick Action: Cycle Book Status (want-to-read -> reading -> finished)
  const handleCycleBookStatus = (bookId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const nextMap: Record<BookItem['status'], BookItem['status']> = {
      'want-to-read': 'reading',
      'reading': 'finished',
      'finished': 'want-to-read'
    };
    const updatedBooks = vault.books.map(b => {
      if (b.id === bookId) {
        const next = nextMap[b.status];
        let newProgress = b.progress;
        if (next === 'finished') newProgress = 100;
        else if (next === 'want-to-read') newProgress = 0;
        return { ...b, status: next, progress: newProgress };
      }
      return b;
    });
    saveVault({ ...vault, books: updatedBooks });
  };

  // Quick Action: Increment Book Page Progress
  const handleUpdateBookProgress = (bookId: string, delta: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updatedBooks = vault.books.map(b => {
      if (b.id === bookId) {
        const total = b.totalPages || 300;
        const current = Math.max(0, Math.min(total, (b.currentPage || 0) + delta));
        const progress = Math.round((current / total) * 100);
        const status = progress === 100 ? 'finished' : progress > 0 ? 'reading' : b.status;
        return { ...b, currentPage: current, progress, status };
      }
      return b;
    });
    saveVault({ ...vault, books: updatedBooks });
  };

  // Open Add Modal
  const handleOpenAddModal = (presetType?: VaultSubTab) => {
    const targetType = presetType || activeSubTab;
    setEditingItem(null);
    setFormType(targetType);
    setFormTitle('');
    setFormAuthorOrOrigin('');
    setFormCategory('Self-Growth');
    setFormStatus('reading');
    setFormRating(5);
    setFormCurrentPage(0);
    setFormTotalPages(300);
    setFormSummary('');
    setFormKeyTakeaways(['']);
    setFormFavoriteQuote('');
    setFormSkillLevel('Intermediate');
    setFormSkillTarget('');
    setFormSkillMilestones(['Foundational Concepts', 'Intermediate Application']);
    setFormSkillResources(['Recommended Reading / Course']);
    setFormModelCoreIdea('');
    setFormModelApplication('');
    setFormModelTags('Strategy, Logic');
    setFormQuoteSource('');
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (type: VaultSubTab, item: any, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingItem({ type, item });
    setFormType(type);

    if (type === 'books') {
      const b = item as BookItem;
      setFormTitle(b.title);
      setFormAuthorOrOrigin(b.author);
      setFormCategory(b.category || 'General');
      setFormStatus(b.status);
      setFormRating(b.rating || 5);
      setFormCurrentPage(b.currentPage || 0);
      setFormTotalPages(b.totalPages || 300);
      setFormSummary(b.summary || '');
      setFormKeyTakeaways(b.keyTakeaways && b.keyTakeaways.length > 0 ? [...b.keyTakeaways] : ['']);
      setFormFavoriteQuote(b.favoriteQuote || '');
    } else if (type === 'skills') {
      const s = item as SkillItem;
      setFormTitle(s.title);
      setFormCategory(s.category || 'Engineering');
      setFormSkillLevel(s.level || 'Intermediate');
      setFormSkillTarget(s.target || '');
      setFormSkillMilestones(s.milestones?.map(m => m.name) || ['']);
      setFormSkillResources(s.resources && s.resources.length > 0 ? [...s.resources] : ['']);
    } else if (type === 'models') {
      const m = item as MentalModelItem;
      setFormTitle(m.title);
      setFormCategory(m.category || 'Reasoning');
      setFormAuthorOrOrigin(m.origin || '');
      setFormModelCoreIdea(m.coreIdea || '');
      setFormModelApplication(m.application || '');
      setFormModelTags(m.tags?.join(', ') || '');
    } else if (type === 'quotes') {
      const q = item as QuoteItem;
      setFormTitle(q.quote);
      setFormAuthorOrOrigin(q.author);
      setFormQuoteSource(q.source || '');
      setFormCategory(q.category || 'Wisdom');
    }

    setIsAddModalOpen(true);
  };

  // Delete an item
  const handleDeleteItem = (type: VaultSubTab, id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!confirm('Are you sure you want to remove this item from your vault?')) return;

    if (type === 'books') {
      saveVault({ ...vault, books: vault.books.filter(b => b.id !== id) });
    } else if (type === 'skills') {
      saveVault({ ...vault, skills: vault.skills.filter(s => s.id !== id) });
    } else if (type === 'models') {
      saveVault({ ...vault, mentalModels: vault.mentalModels.filter(m => m.id !== id) });
    } else if (type === 'quotes') {
      saveVault({ ...vault, quotes: vault.quotes.filter(q => q.id !== id) });
    }
  };

  // Submit Add / Edit Form
  const handleSaveItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert('Title / Quote cannot be empty.');
      return;
    }

    const nextId = editingItem ? editingItem.item.id : `v_${Date.now()}`;

    if (formType === 'books') {
      const progress = formTotalPages > 0 
        ? Math.round((formCurrentPage / formTotalPages) * 100) 
        : 0;
      const newBook: BookItem = {
        id: nextId,
        title: formTitle.trim(),
        author: formAuthorOrOrigin.trim() || 'Unknown Author',
        category: formCategory.trim() || 'General',
        status: formStatus,
        rating: formRating,
        progress,
        currentPage: formCurrentPage,
        totalPages: formTotalPages,
        coverColor: editingItem?.item.coverColor || 'from-indigo-500/20 to-purple-500/20',
        summary: formSummary.trim(),
        keyTakeaways: formKeyTakeaways.map(t => t.trim()).filter(Boolean),
        favoriteQuote: formFavoriteQuote.trim()
      };

      const updated = editingItem
        ? vault.books.map(b => b.id === editingItem.item.id ? newBook : b)
        : [newBook, ...vault.books];
      saveVault({ ...vault, books: updated });
    } else if (formType === 'skills') {
      const validMilestones: SkillMilestone[] = formSkillMilestones
        .map(m => m.trim())
        .filter(Boolean)
        .map(name => {
          const existing = editingItem?.item?.milestones?.find((em: any) => em.name === name);
          return { name, completed: existing ? existing.completed : false };
        });

      const completedCount = validMilestones.filter(m => m.completed).length;
      const progress = validMilestones.length > 0 ? Math.round((completedCount / validMilestones.length) * 100) : 0;

      const newSkill: SkillItem = {
        id: nextId,
        title: formTitle.trim(),
        category: formCategory.trim() || 'General',
        level: formSkillLevel,
        progress,
        target: formSkillTarget.trim() || 'Mastery over core principles',
        milestones: validMilestones.length > 0 ? validMilestones : [{ name: 'Foundation complete', completed: false }],
        resources: formSkillResources.map(r => r.trim()).filter(Boolean)
      };

      const updated = editingItem
        ? vault.skills.map(s => s.id === editingItem.item.id ? newSkill : s)
        : [newSkill, ...vault.skills];
      saveVault({ ...vault, skills: updated });
    } else if (formType === 'models') {
      const newModel: MentalModelItem = {
        id: nextId,
        title: formTitle.trim(),
        category: formCategory.trim() || 'Reasoning',
        coreIdea: formModelCoreIdea.trim(),
        origin: formAuthorOrOrigin.trim() || 'Universal',
        application: formModelApplication.trim(),
        tags: formModelTags.split(',').map(t => t.trim()).filter(Boolean)
      };

      const updated = editingItem
        ? vault.mentalModels.map(m => m.id === editingItem.item.id ? newModel : m)
        : [newModel, ...vault.mentalModels];
      saveVault({ ...vault, mentalModels: updated });
    } else if (formType === 'quotes') {
      const newQuote: QuoteItem = {
        id: nextId,
        quote: formTitle.trim(),
        author: formAuthorOrOrigin.trim() || 'Unknown',
        source: formQuoteSource.trim(),
        category: formCategory.trim() || 'Wisdom'
      };

      const updated = editingItem
        ? vault.quotes.map(q => q.id === editingItem.item.id ? newQuote : q)
        : [newQuote, ...vault.quotes];
      saveVault({ ...vault, quotes: updated });
    }

    setIsAddModalOpen(false);
  };

  // JSON Sync Actions
  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(vault, null, 2)).then(() => {
      setQuickCopied(true);
      setTimeout(() => setQuickCopied(false), 2000);
    });
  };

  const handleDownloadJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(vault, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `vault.json`);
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
        if (parsed && Array.isArray(parsed.books) && Array.isArray(parsed.skills)) {
          saveVault(parsed);
          setIsJsonModalOpen(false);
          alert('Knowledge vault successfully synced and imported!');
        } else {
          alert('Invalid vault.json format.');
        }
      } catch (err) {
        alert('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetToBaseline = () => {
    if (confirm('Reset Knowledge Vault back to initial baseline data? Local changes will be replaced.')) {
      saveVault(initialVaultData as VaultData);
      setIsJsonModalOpen(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto w-full pb-20">
      {/* 1. HERO & KNOWLEDGE VITALS DECK */}
      <div className="relative rounded-3xl overflow-hidden border border-white/12 bg-gradient-to-br from-[#161220] via-[#0e0c18] to-[#07060e] p-6 sm:p-8 md:p-10 shadow-2xl">
        {/* Ambient Aurora Glows */}
        <div className="absolute -top-28 -left-28 w-80 h-80 bg-rose-600/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute top-1/2 right-0 w-96 h-96 bg-indigo-600/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-64 h-64 bg-amber-600/10 rounded-full blur-[90px] pointer-events-none" />

        {/* Header Content */}
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-rose-500/20 via-indigo-500/20 to-amber-500/20 border border-rose-400/30 flex items-center justify-center text-rose-300 shadow-lg shadow-rose-500/20">
                <Brain size={28} className="text-rose-300" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-500 border-2 border-black"></span>
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight">
                  Knowledge Vault
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 font-mono text-[11px] font-semibold tracking-wider uppercase">
                  Second Brain
                </span>
              </div>
              <p className="text-zinc-300 text-xs sm:text-sm mt-1 flex items-center gap-2">
                <span>Curate masteries, books consumed, mental frameworks, and timeless wisdom.</span>
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
            {/* GitHub Sync Button */}
            <a 
              href="https://github.com/atharvahadke/LifeOS-atharva/blob/main/data/vault.json" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/12 hover:border-white/20 rounded-2xl text-zinc-200 hover:text-white transition-all shadow-sm flex items-center justify-center group cursor-pointer" 
              title="Open data/vault.json on GitHub"
            >
              <Github size={18} className="group-hover:scale-110 transition-transform" />
            </a>

            {/* Quick Copy JSON */}
            <button
              onClick={handleCopyJson}
              className="px-3.5 py-2.5 bg-white/5 hover:bg-rose-500/15 border border-white/12 hover:border-rose-500/40 rounded-2xl text-zinc-200 hover:text-rose-300 transition-all shadow-sm flex items-center gap-2 text-xs font-semibold cursor-pointer"
              title="Copy vault JSON to clipboard"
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

            {/* Full JSON Sync & Backup Modal */}
            <button
              onClick={() => setIsJsonModalOpen(true)}
              className="px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/12 hover:border-white/20 rounded-2xl text-zinc-200 hover:text-white transition-all shadow-sm flex items-center gap-2 text-xs font-semibold cursor-pointer"
              title="Sync & Backup data/vault.json"
            >
              <FileCode size={16} />
              <span className="font-mono">Sync</span>
            </button>

            {/* Primary Action: Add Knowledge */}
            <button
              onClick={() => handleOpenAddModal()}
              className="flex items-center gap-2 bg-gradient-to-r from-rose-500 to-indigo-600 hover:from-rose-400 hover:to-indigo-500 active:scale-95 text-white px-4 py-2.5 rounded-2xl transition-all font-bold text-xs sm:text-sm shadow-lg shadow-rose-500/25 ml-auto md:ml-0 cursor-pointer"
              title="Add New Knowledge Asset"
            >
              <Plus size={18} strokeWidth={2.8} />
              <span>Add Knowledge</span>
            </button>
          </div>
        </div>

        {/* Vitals Deck */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-6">
          <div className="bg-[#191526]/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">Bookshelf Finished</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl sm:text-3xl font-bold font-serif text-emerald-400">{vitals.completedBooks}</span>
              <span className="text-[11px] text-zinc-400 font-mono">/ {vitals.totalBooks} read</span>
            </div>
          </div>

          <div className="bg-[#191526]/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">Active Reading</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl sm:text-3xl font-bold font-serif text-amber-400">{vitals.currentlyReading}</span>
              <span className="text-[11px] text-amber-300 font-mono">In Progress</span>
            </div>
          </div>

          <div className="bg-[#191526]/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">Skill Mastery</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl sm:text-3xl font-bold font-serif text-rose-300">{vitals.avgSkillProgress}%</span>
              <span className="text-[11px] text-zinc-400 font-mono">({vitals.totalSkills} tracks)</span>
            </div>
          </div>

          <div className="bg-[#191526]/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">Mental Models</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl sm:text-3xl font-bold font-serif text-indigo-300">{vitals.totalModels}</span>
              <span className="text-[11px] text-zinc-400 font-mono">Frameworks</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SUB-NAVIGATION TABS */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4 gap-4 flex-wrap">
        <div className="flex items-center gap-2 bg-[#12111d] p-1.5 rounded-2xl border border-white/10">
          <button
            onClick={() => { setActiveSubTab('books'); setSelectedCategory('All'); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer ${
              activeSubTab === 'books'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <BookOpen size={15} />
            <span>Bookshelf ({vault.books.length})</span>
          </button>

          <button
            onClick={() => { setActiveSubTab('skills'); setSelectedCategory('All'); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer ${
              activeSubTab === 'skills'
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-sm'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <GraduationCap size={15} />
            <span>Skill Trees ({vault.skills.length})</span>
          </button>

          <button
            onClick={() => { setActiveSubTab('models'); setSelectedCategory('All'); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer ${
              activeSubTab === 'models'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Brain size={15} />
            <span>Mental Models ({vault.mentalModels.length})</span>
          </button>

          <button
            onClick={() => { setActiveSubTab('quotes'); setSelectedCategory('All'); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer ${
              activeSubTab === 'quotes'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <QuoteIcon size={15} />
            <span>Wisdom ({vault.quotes.length})</span>
          </button>
        </div>

        {/* Quick Search */}
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={15} />
          <input 
            type="text" 
            placeholder={`Search ${activeSubTab}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-[#12111d] border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500/50"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white">
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* 3. CATEGORY & STATUS FILTER STRIP */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10">
        {/* Status filters for books */}
        {activeSubTab === 'books' && (
          <div className="flex items-center gap-1.5 mr-2 pr-3 border-r border-white/10">
            {(['all', 'reading', 'finished', 'want-to-read'] as const).map(st => (
              <button
                key={st}
                onClick={() => setBookStatusFilter(st)}
                className={`px-3 py-1 rounded-xl text-[11px] font-mono uppercase tracking-wider border transition-all cursor-pointer ${
                  bookStatusFilter === st
                    ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {st === 'all' ? 'All Status' : st === 'reading' ? 'Reading' : st === 'finished' ? 'Finished' : 'Wishlist'}
              </button>
            ))}
          </div>
        )}

        {/* Category Pills */}
        <div className="flex items-center gap-2">
          {categoriesForCurrentTab.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-xl text-[11px] font-mono uppercase tracking-wider border transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-white/15 border-white/30 text-white shadow-sm'
                  : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 4. MAIN CONTENT PANELS */}

      {/* --- A. BOOKSHELF VIEW --- */}
      {activeSubTab === 'books' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBooks.map((book) => {
            const isExpanded = expandedCardId === book.id;
            const isReading = book.status === 'reading';
            const isFinished = book.status === 'finished';

            return (
              <motion.div
                key={book.id}
                layout
                className="bg-[#0f0d18] border border-white/10 rounded-3xl p-6 flex flex-col justify-between hover:border-rose-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-rose-500/5 group relative overflow-hidden"
              >
                <div>
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded-lg border text-[9px] font-mono uppercase font-bold tracking-wider ${
                          isFinished 
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
                            : isReading 
                              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' 
                              : 'bg-zinc-500/10 border-zinc-500/30 text-zinc-400'
                        }`}>
                          {book.status === 'reading' ? 'Reading' : book.status === 'finished' ? 'Finished' : 'Wishlist'}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                          {book.category}
                        </span>
                      </div>
                      <h3 className="text-lg font-serif font-bold text-white group-hover:text-rose-200 transition-colors">
                        {book.title}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">by {book.author}</p>
                    </div>

                    {/* Action Bar */}
                    <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
                      <button 
                        onClick={(e) => handleOpenEditModal('books', book, e)}
                        className="p-1 text-zinc-400 hover:text-rose-300 rounded-lg hover:bg-white/10"
                        title="Edit Book"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button 
                        onClick={(e) => handleDeleteItem('books', book.id, e)}
                        className="p-1 text-zinc-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/20"
                        title="Delete Book"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Rating Stars */}
                  {book.rating > 0 && (
                    <div className="flex items-center gap-1 my-2">
                      {[1, 2, 3, 4, 5].map(star => (
                        <Star 
                          key={star} 
                          size={12} 
                          className={star <= book.rating ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'} 
                        />
                      ))}
                    </div>
                  )}

                  {/* Summary */}
                  {book.summary && (
                    <p className="text-xs text-zinc-300/80 leading-relaxed line-clamp-2 my-2">
                      {book.summary}
                    </p>
                  )}

                  {/* Progress Bar & Pages */}
                  <div className="my-4 p-3 bg-black/40 rounded-2xl border border-white/5">
                    <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                      <span className="text-zinc-400">
                        {book.currentPage || 0} / {book.totalPages || 300} pages
                      </span>
                      <span className="text-rose-300 font-bold">{book.progress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-rose-500 to-indigo-500 transition-all duration-500" 
                        style={{ width: `${book.progress}%` }} 
                      />
                    </div>

                    {/* Quick Page Stepper */}
                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-white/5">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => handleUpdateBookProgress(book.id, -10, e)}
                          className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-[10px] font-mono text-zinc-400 hover:text-white cursor-pointer"
                          title="-10 pages"
                        >
                          -10p
                        </button>
                        <button
                          onClick={(e) => handleUpdateBookProgress(book.id, 10, e)}
                          className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-[10px] font-mono text-zinc-400 hover:text-white cursor-pointer"
                          title="+10 pages"
                        >
                          +10p
                        </button>
                      </div>

                      <button
                        onClick={(e) => handleCycleBookStatus(book.id, e)}
                        className="text-[10px] font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                      >
                        <span>Status</span>
                        <ChevronRight size={10} />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Key Takeaways & Quotes */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-white/10 space-y-3">
                      {book.keyTakeaways && book.keyTakeaways.length > 0 && (
                        <div>
                          <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider block mb-1.5">
                            Key Takeaways:
                          </span>
                          <ul className="space-y-1.5">
                            {book.keyTakeaways.map((t, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-xs text-zinc-300">
                                <div className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                                <span>{t}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {book.favoriteQuote && (
                        <div className="p-3 bg-rose-500/5 rounded-xl border border-rose-500/20 italic text-xs text-rose-200">
                          "{book.favoriteQuote}"
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer: Expand/Collapse */}
                {(book.keyTakeaways?.length || book.favoriteQuote) && (
                  <button
                    onClick={() => setExpandedCardId(isExpanded ? null : book.id)}
                    className="mt-3 w-full py-1.5 text-center text-[11px] font-mono uppercase tracking-wider text-zinc-400 hover:text-rose-300 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>{isExpanded ? 'Collapse Notes' : 'View Notes & Quotes'}</span>
                    {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* --- B. SKILL TREES VIEW --- */}
      {activeSubTab === 'skills' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredSkills.map((skill) => {
            const completedCount = skill.milestones?.filter(m => m.completed).length || 0;
            const totalCount = skill.milestones?.length || 0;

            return (
              <div 
                key={skill.id}
                className="bg-[#0f0d18] border border-white/10 rounded-3xl p-6 sm:p-7 flex flex-col justify-between hover:border-indigo-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/5 group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-[10px] font-mono uppercase font-bold tracking-wider">
                          {skill.level}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                          {skill.category}
                        </span>
                      </div>
                      <h3 className="text-xl font-serif font-bold text-white group-hover:text-indigo-200 transition-colors">
                        {skill.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
                      <button 
                        onClick={(e) => handleOpenEditModal('skills', skill, e)}
                        className="p-1.5 text-zinc-400 hover:text-indigo-300 rounded-lg hover:bg-white/10"
                        title="Edit Skill"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        onClick={(e) => handleDeleteItem('skills', skill.id, e)}
                        className="p-1.5 text-zinc-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/20"
                        title="Delete Skill"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {skill.target && (
                    <p className="text-xs text-zinc-400 mb-4 italic">
                      Target: {skill.target}
                    </p>
                  )}

                  {/* Progress Bar */}
                  <div className="mb-5">
                    <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                      <span className="text-zinc-400">{completedCount} of {totalCount} milestones mastered</span>
                      <span className="text-indigo-400 font-bold">{skill.progress}%</span>
                    </div>
                    <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500" 
                        style={{ width: `${skill.progress}%` }} 
                      />
                    </div>
                  </div>

                  {/* Interactive Milestones Checklist */}
                  <div className="space-y-2 mb-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-1">
                      Curriculum Milestones:
                    </span>
                    {skill.milestones?.map((m, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleToggleMilestone(skill.id, idx)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          m.completed 
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' 
                            : 'bg-white/[0.02] border-white/5 text-zinc-300 hover:border-white/15'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {m.completed ? (
                            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                          ) : (
                            <Circle size={16} className="text-zinc-500 shrink-0" />
                          )}
                          <span className={`text-xs ${m.completed ? 'line-through opacity-80' : ''}`}>
                            {m.name}
                          </span>
                        </div>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/5 text-zinc-400 shrink-0 ml-2">
                          {m.completed ? 'Mastered' : 'Todo'}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Resources */}
                  {skill.resources && skill.resources.length > 0 && (
                    <div className="pt-3 border-t border-white/10">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                        High-Signal Resources:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {skill.resources.map((res, idx) => (
                          <span key={idx} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] text-zinc-300 font-mono flex items-center gap-1.5">
                            <BookOpen size={11} className="text-indigo-400" />
                            {res}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* --- C. MENTAL MODELS VIEW --- */}
      {activeSubTab === 'models' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredModels.map((model) => (
            <div
              key={model.id}
              className="bg-[#0f0d18] border border-white/10 rounded-3xl p-6 flex flex-col justify-between hover:border-purple-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/5 group"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-purple-400 font-semibold block mb-1">
                      {model.category} • {model.origin}
                    </span>
                    <h3 className="text-lg font-serif font-bold text-white group-hover:text-purple-200 transition-colors">
                      {model.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
                    <button 
                      onClick={(e) => handleOpenEditModal('models', model, e)}
                      className="p-1 text-zinc-400 hover:text-purple-300 rounded-lg hover:bg-white/10"
                      title="Edit Mental Model"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button 
                      onClick={(e) => handleDeleteItem('models', model.id, e)}
                      className="p-1 text-zinc-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/20"
                      title="Delete Mental Model"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Core Idea */}
                <div className="p-3.5 bg-purple-500/5 rounded-2xl border border-purple-500/20 my-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-purple-300 block mb-1">
                    Core Mechanism:
                  </span>
                  <p className="text-xs text-zinc-200 leading-relaxed">
                    {model.coreIdea}
                  </p>
                </div>

                {/* Application Context */}
                {model.application && (
                  <div className="my-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-1">
                      Where to Apply:
                    </span>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {model.application}
                    </p>
                  </div>
                )}
              </div>

              {/* Tags */}
              {model.tags && model.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-white/10 mt-3">
                  {model.tags.map((tag, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-md bg-white/5 text-[10px] font-mono text-zinc-400">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* --- D. WISDOM & QUOTES VIEW --- */}
      {activeSubTab === 'quotes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredQuotes.map((q) => (
            <div
              key={q.id}
              className="bg-[#0f0d18] border border-white/10 rounded-3xl p-6 sm:p-7 flex flex-col justify-between hover:border-amber-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/5 group relative overflow-hidden"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-[10px] uppercase font-bold">
                    {q.category}
                  </span>

                  <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
                    <button 
                      onClick={(e) => handleOpenEditModal('quotes', q, e)}
                      className="p-1 text-zinc-400 hover:text-amber-300 rounded-lg hover:bg-white/10"
                      title="Edit Quote"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button 
                      onClick={(e) => handleDeleteItem('quotes', q.id, e)}
                      className="p-1 text-zinc-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/20"
                      title="Delete Quote"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="relative my-2">
                  <QuoteIcon size={32} className="text-amber-500/15 absolute -top-4 -left-2" />
                  <p className="text-sm sm:text-base font-serif italic text-zinc-100 leading-relaxed relative z-10 pl-3 border-l-2 border-amber-500/50">
                    "{q.quote}"
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-white/10 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white block">{q.author}</span>
                  {q.source && <span className="text-[11px] text-zinc-400 italic block">{q.source}</span>}
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`"${q.quote}" — ${q.author}`);
                    alert('Quote copied to clipboard!');
                  }}
                  className="p-1.5 text-zinc-400 hover:text-amber-300 rounded-lg hover:bg-white/5"
                  title="Copy quote"
                >
                  <Copy size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. ADD / EDIT KNOWLEDGE MODAL */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[#13101e] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl relative my-8 max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center border border-rose-500/30">
                    <Brain size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white">
                      {editingItem ? 'Edit Knowledge Asset' : 'Add to Second Brain'}
                    </h3>
                    <p className="text-xs text-zinc-400">Capture books, skills, mental models, or wisdom quotes</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Asset Type Selector */}
              {!editingItem && (
                <div className="grid grid-cols-4 gap-2 mb-4 shrink-0">
                  {(['books', 'skills', 'models', 'quotes'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFormType(t)}
                      className={`py-2 px-1 text-center rounded-xl text-xs font-mono uppercase tracking-wider border transition-all ${
                        formType === t
                          ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 font-bold'
                          : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t === 'books' ? 'Book' : t === 'skills' ? 'Skill' : t === 'models' ? 'Model' : 'Quote'}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSaveItemSubmit} className="flex flex-col gap-4 overflow-y-auto pr-1 flex-1">
                {/* Title / Quote Text */}
                <div>
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                    {formType === 'quotes' ? 'Quote Text *' : 'Asset Title *'}
                  </label>
                  {formType === 'quotes' ? (
                    <textarea 
                      rows={3}
                      placeholder="Type the wisdom quote..."
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-rose-500/60"
                      required
                    />
                  ) : (
                    <input 
                      type="text"
                      placeholder="e.g. Thinking in Systems, Distributed Systems..."
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-rose-500/60"
                      required
                    />
                  )}
                </div>

                {/* Author / Origin & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                      {formType === 'quotes' || formType === 'books' ? 'Author *' : 'Origin / Thinker'}
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. Naval Ravikant, Charlie Munger..."
                      value={formAuthorOrOrigin}
                      onChange={(e) => setFormAuthorOrOrigin(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-rose-500/60"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                      Category
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. Finance, Strategy, Self-Growth..."
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-rose-500/60"
                    />
                  </div>
                </div>

                {/* BOOK SPECIFIC FIELDS */}
                {formType === 'books' && (
                  <>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                          Status
                        </label>
                        <select
                          value={formStatus}
                          onChange={(e) => setFormStatus(e.target.value as any)}
                          className="w-full px-3 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                        >
                          <option value="reading">Currently Reading</option>
                          <option value="finished">Finished</option>
                          <option value="want-to-read">Want to Read</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                          Current Page
                        </label>
                        <input 
                          type="number"
                          value={formCurrentPage}
                          onChange={(e) => setFormCurrentPage(Number(e.target.value))}
                          className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                          Total Pages
                        </label>
                        <input 
                          type="number"
                          value={formTotalPages}
                          onChange={(e) => setFormTotalPages(Number(e.target.value))}
                          className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                        High-Level Summary
                      </label>
                      <textarea 
                        rows={2}
                        placeholder="Core premise of the book..."
                        value={formSummary}
                        onChange={(e) => setFormSummary(e.target.value)}
                        className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                        Favorite Quote
                      </label>
                      <input 
                        type="text"
                        placeholder="Most memorable passage..."
                        value={formFavoriteQuote}
                        onChange={(e) => setFormFavoriteQuote(e.target.value)}
                        className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {/* SKILL SPECIFIC FIELDS */}
                {formType === 'skills' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                          Mastery Level
                        </label>
                        <select
                          value={formSkillLevel}
                          onChange={(e) => setFormSkillLevel(e.target.value as any)}
                          className="w-full px-3 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                        >
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                          <option value="Mastery">Mastery</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                          Target Outcome
                        </label>
                        <input 
                          type="text"
                          placeholder="e.g. Design 1M QPS microservices"
                          value={formSkillTarget}
                          onChange={(e) => setFormSkillTarget(e.target.value)}
                          className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                          Curriculum Milestones
                        </label>
                        <button
                          type="button"
                          onClick={() => setFormSkillMilestones([...formSkillMilestones, ''])}
                          className="text-[11px] font-mono text-rose-400 hover:text-rose-300"
                        >
                          + Add Milestone
                        </button>
                      </div>
                      <div className="space-y-2">
                        {formSkillMilestones.map((m, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input 
                              type="text"
                              placeholder={`Milestone #${idx + 1}`}
                              value={m}
                              onChange={(e) => {
                                const copy = [...formSkillMilestones];
                                copy[idx] = e.target.value;
                                setFormSkillMilestones(copy);
                              }}
                              className="flex-1 px-3 py-1.5 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                            />
                            {formSkillMilestones.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setFormSkillMilestones(formSkillMilestones.filter((_, i) => i !== idx))}
                                className="p-1.5 text-zinc-500 hover:text-rose-400"
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* MODEL SPECIFIC FIELDS */}
                {formType === 'models' && (
                  <>
                    <div>
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                        Core Idea & Mechanism *
                      </label>
                      <textarea 
                        rows={2}
                        placeholder="Explain the mental model clearly..."
                        value={formModelCoreIdea}
                        onChange={(e) => setFormModelCoreIdea(e.target.value)}
                        className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                        Practical Application
                      </label>
                      <textarea 
                        rows={2}
                        placeholder="When and how should this model be deployed in life/work?"
                        value={formModelApplication}
                        onChange={(e) => setFormModelApplication(e.target.value)}
                        className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                        Tags (comma separated)
                      </label>
                      <input 
                        type="text"
                        placeholder="Strategy, Decision-Making, Physics..."
                        value={formModelTags}
                        onChange={(e) => setFormModelTags(e.target.value)}
                        className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {/* QUOTE SOURCE */}
                {formType === 'quotes' && (
                  <div>
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                      Source (Book, Speech, Essay)
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. Letters from a Stoic, Berkshire Letter 1996..."
                      value={formQuoteSource}
                      onChange={(e) => setFormQuoteSource(e.target.value)}
                      className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none"
                    />
                  </div>
                )}

                {/* Submit Buttons */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10 mt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-mono uppercase text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-rose-500 to-indigo-600 hover:from-rose-400 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg flex items-center gap-2 cursor-pointer"
                  >
                    <Check size={16} />
                    <span>{editingItem ? 'Save Changes' : 'Vault Knowledge'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. JSON SYNC & BACKUP MODAL */}
      <AnimatePresence>
        {isJsonModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[#12101e] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-3xl shadow-2xl relative my-8 max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center border border-rose-500/30">
                    <FileCode size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white">Knowledge Vault Data Sync</h3>
                    <p className="text-xs text-zinc-400">Target File: <code className="text-rose-300">/data/vault.json</code></p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsJsonModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Action Toolbar inside Modal */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4 shrink-0">
                <button
                  onClick={handleCopyJson}
                  className="p-3 bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 rounded-xl text-xs font-mono text-zinc-200 hover:text-rose-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Copy size={15} />
                  <span>{quickCopied ? 'Copied!' : 'Copy JSON'}</span>
                </button>

                <button
                  onClick={handleDownloadJson}
                  className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-xs font-mono text-zinc-200 hover:text-white transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download size={15} />
                  <span>Download</span>
                </button>

                <label className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-xs font-mono text-zinc-200 hover:text-white transition-all flex items-center justify-center gap-2 cursor-pointer">
                  <Upload size={15} />
                  <span>Import JSON</span>
                  <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                </label>

                <button
                  onClick={handleResetToBaseline}
                  className="p-3 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40 rounded-xl text-xs font-mono text-rose-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw size={15} />
                  <span>Reset Data</span>
                </button>
              </div>

              {/* JSON Live Preview */}
              <div className="flex-1 overflow-hidden flex flex-col bg-black/60 rounded-2xl border border-white/10 p-4">
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 mb-2">
                  <span>LIVE VAULT STATE PREVIEW</span>
                  <span>{vault.books.length} Books • {vault.skills.length} Skills • {vault.mentalModels.length} Models</span>
                </div>
                <pre className="flex-1 overflow-y-auto text-[11px] font-mono text-zinc-300 leading-relaxed scrollbar-thin scrollbar-thumb-white/10">
                  {JSON.stringify(vault, null, 2)}
                </pre>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400 shrink-0">
                <span>All modifications are saved in your browser storage and persist automatically.</span>
                <button
                  onClick={() => setIsJsonModalOpen(false)}
                  className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-mono"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
