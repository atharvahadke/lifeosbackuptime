import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Book, Shield, Zap, Heart, Star, ChevronDown, 
  Key, Target, Clock, AlertTriangle, Search, Info,
  Wallet, Users, Brain, Github, Bitcoin, Dumbbell, ChartSpline, BrainCircuit,
  Plus, Copy, Check, Download, Upload, Trash2, Edit2, X, Sparkles, FileCode
} from 'lucide-react';
import defaultRulebookData from '../../data/rulebook.json';

const ICON_MAP: Record<string, any> = {
  Shield,
  Zap,
  Heart,
  Star,
  Target,
  Clock,
  Key,
  AlertTriangle,
  Wallet,
  Users,
  Brain,
  Dumbbell,
  ChartSpline,
  BrainCircuit,
  Bitcoin
};

interface Rule {
  id: string | number;
  categoryId: string | number;
  title: string;
  description: string;
  points?: string[];
}

interface Category {
  id: string | number;
  name: string;
  icon: string;
}

const STORAGE_KEY = 'lifeos_rulebook_master';

export function Rulebook() {
  // Load categories and rules with localStorage persistence, fallback to rulebook.json
  const [categories] = useState<Category[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          return parsed.categories;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (defaultRulebookData?.categories || []) as Category[];
  });

  const [rules, setRules] = useState<Rule[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.rules)) {
          return parsed.rules;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (defaultRulebookData?.rules || []) as Rule[];
  });

  const [activeCategory, setActiveCategory] = useState<string>(() => {
    return categories.length > 0 ? String(categories[0].id) : 'finance';
  });
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);

  // New/Edit Rule form state
  const [editingRuleId, setEditingRuleId] = useState<string | number | null>(null);
  const [formCategoryId, setFormCategoryId] = useState<string>(activeCategory);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPoints, setFormPoints] = useState<string[]>(['']);

  // Persist rulebook updates
  const saveRulebookData = (newRules: Rule[]) => {
    setRules(newRules);
    try {
      const payload = {
        categories,
        rules: newRules
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload, null, 2));
    } catch (e) {
      console.error(e);
    }
  };

  // Find current category data
  const activeCategoryData = categories.find(c => String(c.id) === activeCategory) || 
                             categories[0] || 
                             { name: 'Rules', icon: 'Shield', id: '' };

  // Filter rules directly in the render cycle
  const query = searchQuery.toLowerCase().trim();
  const categoryRules = rules.filter(r => String(r.categoryId) === activeCategory);
  
  const filteredRules = query 
    ? categoryRules.filter(rule => 
        rule.title.toLowerCase().includes(query) || 
        rule.description.toLowerCase().includes(query)
      )
    : categoryRules;

  // JSON generation
  const generateJson = () => {
    return JSON.stringify({
      categories,
      rules
    }, null, 2);
  };

  // Quick copy JSON to clipboard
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
    downloadAnchor.setAttribute("download", `rulebook.json`);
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
        if (parsed && Array.isArray(parsed.rules)) {
          saveRulebookData(parsed.rules);
          setIsJsonModalOpen(false);
        } else if (Array.isArray(parsed)) {
          saveRulebookData(parsed);
          setIsJsonModalOpen(false);
        } else {
          alert('Invalid format: JSON must contain a "rules" array.');
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  // Open modal to create a new rule
  const handleOpenCreateModal = () => {
    setEditingRuleId(null);
    setFormCategoryId(activeCategory || (categories[0] ? String(categories[0].id) : 'finance'));
    setFormTitle('');
    setFormDescription('');
    setFormPoints(['']);
    setIsRuleModalOpen(true);
  };

  // Open modal to edit an existing rule
  const handleOpenEditModal = (rule: Rule, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingRuleId(rule.id);
    setFormCategoryId(String(rule.categoryId));
    setFormTitle(rule.title);
    setFormDescription(rule.description);
    setFormPoints(rule.points && rule.points.length > 0 ? [...rule.points] : ['']);
    setIsRuleModalOpen(true);
  };

  // Delete a rule
  const handleDeleteRule = (ruleId: string | number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this rule? It will be removed from your rulebook.')) {
      const updated = rules.filter(r => String(r.id) !== String(ruleId));
      saveRulebookData(updated);
      setExpandedIndex(null);
    }
  };

  // Save Rule Submit
  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formDescription.trim()) return;

    const cleanedPoints = formPoints
      .map(p => p.trim())
      .filter(p => p.length > 0);

    if (editingRuleId !== null) {
      // Edit mode
      const updated = rules.map(r => {
        if (String(r.id) === String(editingRuleId)) {
          return {
            ...r,
            categoryId: formCategoryId,
            title: formTitle.trim(),
            description: formDescription.trim(),
            ...(cleanedPoints.length > 0 ? { points: cleanedPoints } : { points: undefined })
          };
        }
        return r;
      });
      saveRulebookData(updated);
    } else {
      // Create mode: compute next numeric ID or random timestamp
      const maxNumericId = rules.reduce((max, r) => {
        const num = Number(r.id);
        return !isNaN(num) && num > max ? num : max;
      }, 0);

      const newId = maxNumericId > 0 ? String(maxNumericId + 1) : `rule_${Date.now()}`;

      const newRule: Rule = {
        id: newId,
        categoryId: formCategoryId,
        title: formTitle.trim(),
        description: formDescription.trim(),
        ...(cleanedPoints.length > 0 ? { points: cleanedPoints } : undefined)
      };

      saveRulebookData([...rules, newRule]);
      // Switch to category where rule was added
      setActiveCategory(formCategoryId);
      setExpandedIndex(0);
    }

    setIsRuleModalOpen(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="flex flex-col gap-8 pb-20">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 dark:text-orange-400 shadow-md shadow-orange-500/10">
              <Book size={24} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl md:text-4xl font-serif font-bold text-zinc-900 dark:text-white tracking-tight">System Rulebook</h1>
                <a 
                  href="https://github.com/atharvahadke/LifeOS-atharva/blob/main/data/rulebook.json" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="p-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 hover:border-orange-500/30 hover:text-orange-600 dark:hover:text-orange-400 rounded-xl text-zinc-500 dark:text-zinc-400 transition-all shadow-sm flex items-center justify-center"
                  title="View / Edit on GitHub"
                >
                  <Github size={16} />
                </a>
              </div>
              <p className="text-zinc-500 dark:text-zinc-400 font-mono text-[10px] uppercase tracking-[0.25em] mt-0.5">
                Protocol v4.0.2 // {rules.length} Total Directives
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls Header */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Search bar */}
          <div className="relative flex-1 sm:flex-initial min-w-[200px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" size={15} />
            <input 
              type="text"
              placeholder="Search protocols..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-white/10 rounded-2xl py-2.5 pl-10 pr-4 text-xs sm:text-sm text-zinc-900 dark:text-zinc-200 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all w-full sm:w-56 shadow-sm"
            />
          </div>

          {/* Quick Copy JSON button */}
          <button
            onClick={handleCopyJson}
            className="p-2.5 bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-white/10 hover:border-orange-500/30 rounded-2xl text-zinc-700 dark:text-zinc-300 hover:text-orange-600 dark:hover:text-orange-400 transition-all shadow-sm flex items-center gap-1.5 text-xs font-semibold"
            title="Copy entire rulebook as JSON"
          >
            {quickCopied ? (
              <>
                <Check size={16} className="text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px] hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Copy size={16} />
                <span className="font-mono text-[11px] hidden sm:inline">Copy JSON</span>
              </>
            )}
          </button>

          {/* Full JSON Sync / View Modal */}
          <button
            onClick={() => setIsJsonModalOpen(true)}
            className="p-2.5 bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-white/10 hover:border-orange-500/30 rounded-2xl text-zinc-700 dark:text-zinc-300 hover:text-orange-600 dark:hover:text-orange-400 transition-all shadow-sm flex items-center gap-1.5 text-xs font-semibold"
            title="Export / Import rulebook JSON"
          >
            <FileCode size={16} />
            <span className="font-mono text-[11px] hidden sm:inline">Sync</span>
          </button>

          {/* Create New Rule button */}
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white px-4 py-2.5 rounded-2xl transition-all font-semibold text-xs sm:text-sm shadow-md shadow-orange-500/20"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>New Rule</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8">
        {/* Sidebar Navigation */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.2em] px-2 mb-1 font-semibold">Categories</span>
            {categories.map(cat => {
              const Icon = ICON_MAP[cat.icon] || Shield;
              const catId = String(cat.id);
              const isActive = activeCategory === catId;
              
              const ruleCount = rules.filter(r => String(r.categoryId) === catId).length;

              return (
                <button
                  key={catId}
                  onClick={() => {
                    setActiveCategory(catId);
                    setExpandedIndex(null);
                    setSearchQuery('');
                  }}
                  className={`
                    group flex items-center justify-between px-4 py-3 rounded-2xl transition-all duration-200
                    ${isActive 
                      ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/30 shadow-sm font-semibold' 
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-white/[0.04] border border-transparent'}
                  `}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={17} className={isActive ? 'text-orange-500 dark:text-orange-400' : 'text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-600 dark:group-hover:text-zinc-300'} />
                    <span className="text-sm font-medium tracking-tight capitalize">{cat.name}</span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${isActive ? 'border-orange-500/30 text-orange-600 dark:text-orange-400 bg-orange-500/10' : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-transparent'}`}>
                    {ruleCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-orange-500/[0.06] dark:bg-orange-500/5 border border-orange-500/20 rounded-2xl p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <Info size={16} className="text-orange-500 dark:text-orange-400 mt-0.5 shrink-0" />
              <div className="flex flex-col gap-1">
                <span className="text-orange-800 dark:text-orange-300 font-bold text-xs">Directives Active</span>
                <p className="text-zinc-600 dark:text-zinc-400 text-[11px] leading-relaxed">
                  New rules created in the app are automatically saved in your browser storage. Use the <strong className="text-orange-600 dark:text-orange-400 font-mono">Copy JSON</strong> button to back them up or push to your repository.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between mb-1 flex-wrap gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-zinc-900 dark:text-zinc-100 font-bold text-xl tracking-tight capitalize">{activeCategoryData.name}</h2>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10">
                  {filteredRules.length} rules
                </span>
              </div>
              <p className="text-zinc-500 dark:text-zinc-400 font-mono text-[10px] uppercase tracking-wider mt-0.5">// Enforcing Protocols</p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={handleOpenCreateModal}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/20 transition-all"
              >
                <Plus size={14} />
                <span>Add Rule to {activeCategoryData.name}</span>
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              variants={containerVariants}
              initial="hidden"
              animate="show"
              exit="hidden"
              className="flex flex-col gap-3.5"
            >
              {filteredRules.length > 0 ? (
                filteredRules.map((rule, idx) => (
                  <motion.div
                    key={rule.id ? String(rule.id) : `rule-${idx}`}
                    variants={itemVariants}
                    className={`
                      group bg-white dark:bg-[#0c0c12] border rounded-[1.75rem] overflow-hidden transition-all duration-200 shadow-sm
                      ${expandedIndex === idx 
                        ? 'border-orange-500/40 ring-2 ring-orange-500/10 shadow-md bg-white dark:bg-[#101017]' 
                        : 'border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20'}
                    `}
                  >
                    <div className="flex items-center justify-between p-5 sm:p-6 hover:bg-zinc-50/70 dark:hover:bg-white/[0.02] transition-colors">
                      <button
                        onClick={() => setExpandedIndex(expandedIndex === idx ? null : idx)}
                        className="flex-1 flex items-center gap-4 sm:gap-5 min-w-0 pr-2 text-left"
                      >
                        <div className={`
                          w-9 h-9 rounded-xl flex items-center justify-center font-mono text-xs transition-all shrink-0 font-bold
                          ${expandedIndex === idx 
                            ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30' 
                            : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-200 border border-zinc-200 dark:border-white/10'}
                        `}>
                          {(idx + 1).toString().padStart(2, '0')}
                        </div>
                        <div className="flex flex-col items-start min-w-0">
                          <h3 className="text-zinc-900 dark:text-white font-bold text-base sm:text-lg tracking-tight">{rule.title}</h3>
                          {expandedIndex !== idx && (
                            <p className="text-zinc-500 dark:text-zinc-400 text-xs line-clamp-1 mt-0.5">{rule.description}</p>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {/* Edit button */}
                        <button
                          onClick={(e) => handleOpenEditModal(rule, e)}
                          className="p-2 rounded-xl text-zinc-400 hover:text-orange-500 hover:bg-orange-500/10 transition-colors opacity-80 hover:opacity-100"
                          title="Edit rule"
                        >
                          <Edit2 size={15} />
                        </button>

                        {/* Delete button */}
                        <button
                          onClick={(e) => handleDeleteRule(rule.id, e)}
                          className="p-2 rounded-xl text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-colors opacity-80 hover:opacity-100"
                          title="Delete rule"
                        >
                          <Trash2 size={15} />
                        </button>

                        {/* Expand accordion chevron */}
                        <button
                          onClick={() => setExpandedIndex(expandedIndex === idx ? null : idx)}
                          className={`
                            p-2 rounded-xl transition-all duration-200
                            ${expandedIndex === idx ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 rotate-180' : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'}
                          `}
                        >
                          <ChevronDown size={18} />
                        </button>
                      </div>
                    </div>
                    
                    <AnimatePresence>
                      {expandedIndex === idx && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: 'easeInOut' }}
                        >
                          <div className="px-5 sm:px-7 pb-6 pt-2 flex flex-col gap-5 border-t border-zinc-100 dark:border-white/5">
                            <div className="relative mt-1">
                              <div className="absolute left-0 top-0 bottom-0 w-1 bg-orange-500 rounded-full" />
                              <p className="text-zinc-700 dark:text-zinc-200 leading-relaxed text-base font-serif italic pl-5 py-0.5">
                                "{rule.description}"
                              </p>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {rule.points && rule.points.length > 0 ? (
                                rule.points.map((point, pIdx) => (
                                  <motion.div 
                                    key={pIdx}
                                    initial={{ opacity: 0, x: -8 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: pIdx * 0.08 }}
                                    className="flex items-start gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/10 hover:border-orange-500/30 transition-colors group/point"
                                  >
                                    <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-orange-500/60 group-hover/point:bg-orange-500 transition-colors shrink-0" />
                                    <span className="text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm leading-relaxed group-hover/point:text-zinc-900 dark:group-hover/point:text-white transition-colors">{point}</span>
                                  </motion.div>
                                ))
                              ) : (
                                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/10 col-span-full">
                                  <div className="w-1.5 h-1.5 rounded-full bg-orange-500/60 shrink-0" />
                                  <span className="text-zinc-500 dark:text-zinc-400 text-xs font-mono">Directive active. No supplementary notes required.</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-16 border border-dashed border-zinc-300 dark:border-white/10 rounded-3xl bg-zinc-50/50 dark:bg-transparent">
                  <Search size={36} className="text-zinc-400 dark:text-zinc-600 mb-3" />
                  <p className="text-zinc-700 dark:text-zinc-300 font-medium text-sm">No protocols found</p>
                  <p className="text-zinc-500 text-xs font-mono mt-1">Try another search or create a new rule for {activeCategoryData.name}</p>
                  <button
                    onClick={handleOpenCreateModal}
                    className="mt-4 flex items-center gap-1.5 px-4 py-2 bg-orange-500 text-white rounded-xl text-xs font-semibold hover:bg-orange-600 transition-all shadow-sm"
                  >
                    <Plus size={14} />
                    <span>Create Rule Now</span>
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* CREATE / EDIT RULE MODAL */}
      <AnimatePresence>
        {isRuleModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl overflow-hidden relative"
            >
              <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                      {editingRuleId ? 'Edit Protocol' : 'Create New Protocol'}
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                      Target: data/rulebook.json
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsRuleModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveRule} className="flex flex-col gap-4 mt-5">
                {/* Category Select */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                    Category
                  </label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 capitalize"
                  >
                    {categories.map(c => (
                      <option key={String(c.id)} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                    Rule Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1-Minute Rule, Never Settle at Less..."
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                    Core Directive / Description
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Write the core philosophy or actionable directive..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 resize-none"
                  />
                </div>

                {/* Bullet points (optional) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                      Actionable Steps (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() => setFormPoints([...formPoints, ''])}
                      className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1"
                    >
                      <Plus size={12} /> Add step
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 max-h-32 overflow-y-auto pr-1">
                    {formPoints.map((point, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder={`Step ${index + 1}`}
                          value={point}
                          onChange={(e) => {
                            const copy = [...formPoints];
                            copy[index] = e.target.value;
                            setFormPoints(copy);
                          }}
                          className="flex-1 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                        />
                        {formPoints.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setFormPoints(formPoints.filter((_, i) => i !== index))}
                            className="p-1.5 text-zinc-400 hover:text-red-500 rounded-lg"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-zinc-100 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsRuleModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    <span>{editingRuleId ? 'Save Changes' : 'Add Protocol'}</span>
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
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white dark:bg-[#121218] border border-zinc-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 dark:text-white">Rulebook Data Sync</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                    Target: data/rulebook.json
                  </p>
                </div>
                <button 
                  onClick={() => setIsJsonModalOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <button 
                  onClick={handleCopyJson}
                  className="flex items-center gap-2 px-3.5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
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
                <pre className="w-full bg-zinc-950 text-orange-400 font-mono text-xs rounded-2xl p-5 overflow-x-auto max-h-[340px] border border-zinc-800 leading-relaxed">
                  {generateJson()}
                </pre>
              </div>
              
              <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-4">
                Changes made here persist immediately in your browser cache. Use the copy or download feature to commit them to your repository on GitHub.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

