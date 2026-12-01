import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
  PieChart, Pie, Cell, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { 
  ArrowDown, 
  CheckCircle2, 
  Circle, 
  PlayCircle, 
  Network, 
  Compass, 
  Maximize2, 
  Github, 
  Copy, 
  Check, 
  Download, 
  Upload, 
  Plus, 
  Trash2, 
  Edit2, 
  FileCode, 
  RotateCcw, 
  Search, 
  X, 
  Filter, 
  ArrowUpDown, 
  TrendingUp, 
  Layers, 
  ListChecks, 
  Sparkles, 
  Info,
  Calendar,
  ChevronRight,
  GitBranch,
  BarChart3,
  PieChart as PieIcon,
  FolderTree,
  CornerDownRight
} from 'lucide-react';
import planningDataRaw from '../../data/planning.json';
import { ExpandedPlan } from './ExpandedPlan';
import { HierarchyTreeBuilder } from './HierarchyTreeBuilder';
import { HierarchyTreeThumbnail } from './HierarchyTreeThumbnail';

export type PlanType = 'text' | 'radar' | 'pie' | 'bar' | 'histogram' | 'flow' | 'tree' | 'mindmap';

export interface PlanNode {
  id: string;
  label: string;
  status?: 'done' | 'active' | 'todo' | 'default' | 'completed' | 'not_completed' | string;
  children?: string[];
  description?: string;
  position?: { x: number; y: number };
}

export interface PlanEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface PlanChartItem {
  subject: string;
  value: number;
  fullMark?: number;
}

export interface Plan {
  id: number;
  title: string;
  subtitle: string;
  type: PlanType;
  content: string;
  textPoints?: string[];
  chartData?: PlanChartItem[];
  nodes?: PlanNode[];
  edges?: PlanEdge[];
}

const STORAGE_KEY = 'lifeos_planning_master';

const COLORS = ['#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e', '#ec4899'];

const TYPE_LABELS: Record<PlanType, { label: string; color: string; bg: string; border: string }> = {
  flow: { label: 'Roadmap Flow', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
  text: { label: 'Principles List', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/30' },
  radar: { label: 'Life Wheel', color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
  pie: { label: 'Distribution', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  bar: { label: 'Metrics Bar', color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30' },
  histogram: { label: 'Frequency', color: 'text-sky-400', bg: 'bg-sky-500/10', border: 'border-sky-500/30' },
  tree: { label: 'Tree Hierarchy', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  mindmap: { label: 'Mindmap', color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30' },
};

export function Planning() {
  // Master state initialized from localStorage with fallback to default JSON
  const [plans, setPlans] = useState<Plan[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((p: any) => p.type !== 'interactive-flow' && p.type !== 'interactive');
        } else if (parsed && Array.isArray(parsed.plans)) {
          return parsed.plans.filter((p: any) => p.type !== 'interactive-flow' && p.type !== 'interactive');
        }
      }
    } catch (err) {
      console.error('Failed to load plans from localStorage:', err);
    }
    return (planningDataRaw || []) as Plan[];
  });

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'title' | 'milestones'>('newest');

  // Modals state
  const [expandedPlan, setExpandedPlan] = useState<Plan | null>(null);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);

  // Quick feedback copy states
  const [isCopied, setIsCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);

  // Quick inline add step/point state for cards
  const [quickAddPlanId, setQuickAddPlanId] = useState<number | null>(null);
  const [quickAddInputValue, setQuickAddInputValue] = useState('');

  // Form State for Add / Edit Plan
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formType, setFormType] = useState<PlanType>('flow');
  const [formContent, setFormContent] = useState('');
  const [formTextPoints, setFormTextPoints] = useState<string[]>(['']);
  const [formFlowNodes, setFormFlowNodes] = useState<{ id: string; label: string; status: 'done' | 'active' | 'todo' }[]>([
    { id: '1', label: '', status: 'todo' }
  ]);
  const [formChartData, setFormChartData] = useState<{ subject: string; value: number }[]>([
    { subject: '', value: 100 }
  ]);
  const [formTreeNodes, setFormTreeNodes] = useState<PlanNode[]>([
    { id: 'root', label: 'Core Objective', children: ['branch_1', 'branch_2'] },
    { id: 'branch_1', label: 'Primary Focus', children: [] },
    { id: 'branch_2', label: 'Secondary Strategy', children: [] }
  ]);
  const [formValidationError, setFormValidationError] = useState<string | null>(null);

  // Central persistence handler
  const savePlans = (updatedList: Plan[]) => {
    setPlans(updatedList);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList, null, 2));
    } catch (e) {
      console.error('Failed to save plans:', e);
    }
  };

  // Dynamic types list present in data
  const availableTypes = useMemo(() => {
    const dynamic = new Set<string>();
    plans.forEach(p => {
      if (p.type) dynamic.add(p.type);
    });
    return ['All', ...Array.from(dynamic)];
  }, [plans]);

  // Filter and Sort Plans
  const filteredPlans = useMemo(() => {
    return plans
      .filter(plan => {
        const matchesType = typeFilter === 'All' || plan.type === typeFilter;
        const q = searchQuery.toLowerCase().trim();
        if (!q) return matchesType;

        const matchesTitle = plan.title?.toLowerCase().includes(q);
        const matchesSubtitle = plan.subtitle?.toLowerCase().includes(q);
        const matchesContent = plan.content?.toLowerCase().includes(q);
        const matchesTextPoints = plan.textPoints?.some(pt => pt.toLowerCase().includes(q));
        const matchesNodes = plan.nodes?.some(node => node.label.toLowerCase().includes(q));

        return matchesType && (matchesTitle || matchesSubtitle || matchesContent || matchesTextPoints || matchesNodes);
      })
      .sort((a, b) => {
        if (sortOrder === 'newest') return b.id - a.id;
        if (sortOrder === 'oldest') return a.id - b.id;
        if (sortOrder === 'title') return a.title.localeCompare(b.title);
        if (sortOrder === 'milestones') {
          const countA = (a.nodes?.length || 0) + (a.textPoints?.length || 0);
          const countB = (b.nodes?.length || 0) + (b.textPoints?.length || 0);
          return countB - countA;
        }
        return 0;
      });
  }, [plans, typeFilter, searchQuery, sortOrder]);

  // Toggle Flow Node Status directly on the card! (todo -> active -> done -> todo)
  const handleToggleNodeStatus = (planId: number, nodeId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = plans.map(p => {
      if (p.id === planId && p.nodes) {
        const updatedNodes = p.nodes.map(node => {
          if (node.id === nodeId) {
            let nextStatus: 'todo' | 'active' | 'done' = 'active';
            if (node.status === 'todo') nextStatus = 'active';
            else if (node.status === 'active') nextStatus = 'done';
            else if (node.status === 'done') nextStatus = 'todo';
            return { ...node, status: nextStatus };
          }
          return node;
        });
        return { ...p, nodes: updatedNodes };
      }
      return p;
    });

    savePlans(updated);

    // Keep expandedPlan synced if currently open
    if (expandedPlan && expandedPlan.id === planId) {
      setExpandedPlan(prev => prev ? {
        ...prev,
        nodes: prev.nodes?.map(n => n.id === nodeId ? {
          ...n,
          status: n.status === 'todo' ? 'active' : n.status === 'active' ? 'done' : 'todo'
        } : n)
      } : null);
    }
  };

  // Delete Plan
  const handleDeletePlan = (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (confirm('Are you sure you want to delete this strategic plan?')) {
      const updated = plans.filter(p => p.id !== id);
      savePlans(updated);
      if (expandedPlan && expandedPlan.id === id) {
        setExpandedPlan(null);
      }
    }
  };

  // Duplicate Plan
  const handleDuplicatePlan = (plan: Plan, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const numericIds = plans.map(p => Number(p.id)).filter(n => !isNaN(n));
    const nextId = numericIds.length > 0 ? Math.max(...numericIds) + 1 : Date.now();
    const cloned: Plan = {
      ...JSON.parse(JSON.stringify(plan)),
      id: nextId,
      title: `${plan.title} (Copy)`,
      subtitle: `${plan.subtitle}`
    };
    savePlans([cloned, ...plans]);
  };

  // Quick Add Item directly on a card
  const handleQuickAdd = (planId: number, e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAddInputValue.trim()) return;

    const updated = plans.map(p => {
      if (p.id === planId) {
        if (p.type === 'flow' || !p.type) {
          const currentNodes = p.nodes || [];
          const nextNodeId = String(currentNodes.length + 1);
          return {
            ...p,
            nodes: [...currentNodes, { id: nextNodeId, label: quickAddInputValue.trim(), status: 'todo' as const }]
          };
        } else if (p.type === 'text') {
          return {
            ...p,
            textPoints: [...(p.textPoints || []), quickAddInputValue.trim()]
          };
        }
      }
      return p;
    });

    savePlans(updated);
    setQuickAddInputValue('');
    setQuickAddPlanId(null);
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingPlan(null);
    setFormTitle('');
    setFormSubtitle('STRATEGY');
    setFormType('flow');
    setFormContent('');
    setFormTextPoints(['']);
    setFormFlowNodes([
      { id: '1', label: 'Define Strategic Objective', status: 'todo' },
      { id: '2', label: 'Execute Core Architecture', status: 'todo' }
    ]);
    setFormChartData([
      { subject: 'Execution', value: 80 },
      { subject: 'Consistency', value: 90 }
    ]);
    setFormTreeNodes([
      { id: 'root', label: 'Core Strategy', children: ['branch_1', 'branch_2'] },
      { id: 'branch_1', label: 'Primary Focus', children: [] },
      { id: 'branch_2', label: 'Secondary Execution', children: [] }
    ]);
    setFormValidationError(null);
    setIsPlanModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (plan: Plan, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingPlan(plan);
    setFormTitle(plan.title || '');
    setFormSubtitle(plan.subtitle || 'STRATEGY');
    setFormType(plan.type || 'flow');
    setFormContent(plan.content || '');
    setFormTextPoints(plan.textPoints && plan.textPoints.length > 0 ? [...plan.textPoints] : ['']);
    setFormFlowNodes(plan.nodes && plan.nodes.length > 0 
      ? plan.nodes.map(n => ({ 
          id: n.id, 
          label: n.label, 
          status: (n.status === 'done' || n.status === 'active') ? n.status : 'todo' 
        })) 
      : [{ id: '1', label: '', status: 'todo' }]
    );
    setFormChartData(plan.chartData && plan.chartData.length > 0 
      ? plan.chartData.map(c => ({ subject: c.subject, value: Number(c.value) || 0 })) 
      : [{ subject: '', value: 100 }]
    );
    if (plan.nodes && plan.nodes.length > 0 && (plan.type === 'tree' || plan.type === 'mindmap')) {
      setFormTreeNodes(JSON.parse(JSON.stringify(plan.nodes)));
    } else {
      setFormTreeNodes([
        { id: 'root', label: plan.title || 'Core Strategy', children: [] }
      ]);
    }
    setFormValidationError(null);
    setIsPlanModalOpen(true);
  };

  // Save Plan from modal (Create or Edit)
  const handleSavePlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormValidationError('Please enter a strategic plan title.');
      return;
    }

    const numericIds = plans.map(p => Number(p.id)).filter(n => !isNaN(n));
    const nextId = editingPlan ? editingPlan.id : (numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1);

    const basePlan: Plan = {
      id: nextId,
      title: formTitle.trim(),
      subtitle: formSubtitle.trim() || 'STRATEGY',
      type: formType,
      content: formContent.trim() || 'Strategic initiative blueprint'
    };

    if (formType === 'flow') {
      const validNodes = formFlowNodes
        .filter(n => n.label.trim())
        .map((n, i) => ({
          id: String(i + 1),
          label: n.label.trim(),
          status: n.status || 'todo'
        }));
      basePlan.nodes = validNodes.length > 0 ? validNodes : [{ id: '1', label: 'Milestone Initiated', status: 'todo' }];
    } else if (formType === 'text') {
      const validPoints = formTextPoints.map(p => p.trim()).filter(Boolean);
      basePlan.textPoints = validPoints.length > 0 ? validPoints : ['Active strategic priority'];
    } else if (['radar', 'pie', 'bar', 'histogram'].includes(formType)) {
      const validChartData = formChartData
        .filter(c => c.subject.trim())
        .map(c => ({ subject: c.subject.trim(), value: Number(c.value) || 0 }));
      basePlan.chartData = validChartData.length > 0 ? validChartData : [
        { subject: 'Metric A', value: 100 },
        { subject: 'Metric B', value: 80 }
      ];
    } else if (formType === 'tree' || formType === 'mindmap') {
      const existingIds = new Set(formTreeNodes.map(n => n.id));
      const cleaned = formTreeNodes.map(n => ({
        id: n.id,
        label: n.label.trim() || (n.id === 'root' ? formTitle.trim() || 'Core Strategy' : 'Branch Node'),
        ...(n.children && n.children.length > 0 
          ? { children: n.children.filter(cid => existingIds.has(cid)) } 
          : {})
      }));
      basePlan.nodes = cleaned.length > 0 ? cleaned : [
        { id: 'root', label: formTitle.trim() || 'Core Strategy', children: [] }
      ];
    }

    if (editingPlan) {
      const updated = plans.map(p => p.id === editingPlan.id ? basePlan : p);
      savePlans(updated);
      if (expandedPlan && expandedPlan.id === editingPlan.id) {
        setExpandedPlan(basePlan);
      }
    } else {
      savePlans([basePlan, ...plans]);
    }

    setIsPlanModalOpen(false);
  };

  // JSON helper exports
  const generateJsonString = () => {
    return JSON.stringify(plans, null, 2);
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(generateJsonString()).then(() => {
      setIsCopied(true);
      setQuickCopied(true);
      setTimeout(() => {
        setIsCopied(false);
        setQuickCopied(false);
      }, 2200);
    });
  };

  const handleDownloadJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(generateJsonString());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `planning.json`);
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
        if (Array.isArray(parsed)) {
          savePlans(parsed);
          setIsJsonModalOpen(false);
          alert('Strategic plans successfully imported and synced!');
        } else if (parsed && Array.isArray(parsed.plans)) {
          savePlans(parsed.plans);
          setIsJsonModalOpen(false);
          alert('Strategic plans successfully imported and synced!');
        } else {
          alert('Invalid format: JSON file must contain an array of plans or a "plans" array.');
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetToDefault = () => {
    if (confirm('Reset planning data back to default baseline? All local changes will be replaced.')) {
      savePlans((planningDataRaw || []) as Plan[]);
      setIsJsonModalOpen(false);
    }
  };

  // Rendering for Different Plan Types on the Card
  const renderCardContent = (plan: Plan) => {
    switch (plan.type) {
      case 'text':
        return (
          <div className="flex flex-col justify-between h-full">
            <ul className="space-y-2.5 mt-2">
              {plan.textPoints?.slice(0, 4).map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-zinc-300 text-xs sm:text-sm">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-2 shrink-0 shadow-sm shadow-indigo-400/50" />
                  <span className="leading-relaxed line-clamp-2">{point}</span>
                </li>
              ))}
              {plan.textPoints && plan.textPoints.length > 4 && (
                <li className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest pl-4">
                  + {plan.textPoints.length - 4} more principles
                </li>
              )}
            </ul>

            {/* Quick Add Inline */}
            <div className="mt-3 pt-2 border-t border-white/5">
              {quickAddPlanId === plan.id ? (
                <form onSubmit={(e) => handleQuickAdd(plan.id, e)} className="flex items-center gap-1.5">
                  <input 
                    type="text"
                    autoFocus
                    placeholder="New strategic point..."
                    value={quickAddInputValue}
                    onChange={(e) => setQuickAddInputValue(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 bg-black/60 border border-indigo-500/40 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none"
                  />
                  <button type="submit" className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs">
                    <Check size={14} />
                  </button>
                  <button type="button" onClick={() => setQuickAddPlanId(null)} className="p-1.5 text-zinc-400 hover:text-white">
                    <X size={14} />
                  </button>
                </form>
              ) : (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuickAddPlanId(plan.id);
                    setQuickAddInputValue('');
                  }}
                  className="flex items-center gap-1 text-[11px] font-mono text-zinc-500 hover:text-indigo-300 transition-colors"
                >
                  <Plus size={12} />
                  <span>Add principle</span>
                </button>
              )}
            </div>
          </div>
        );

      case 'flow':
        const completedNodes = plan.nodes?.filter(n => n.status === 'done').length || 0;
        const totalNodes = plan.nodes?.length || 0;
        const pct = totalNodes > 0 ? Math.round((completedNodes / totalNodes) * 100) : 0;

        return (
          <div className="flex flex-col justify-between h-full">
            {/* Progress Milestone Bar */}
            <div className="mb-3">
              <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                <span className="text-zinc-400">{completedNodes} of {totalNodes} completed</span>
                <span className="text-emerald-400 font-bold">{pct}%</span>
              </div>
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/5">
                <div 
                  className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500" 
                  style={{ width: `${pct}%` }} 
                />
              </div>
            </div>

            {/* Clickable Interactive Flow Nodes */}
            <div className="flex flex-col items-center justify-center py-1 space-y-1.5">
              {plan.nodes?.slice(0, 3).map((node, idx) => {
                const isDone = node.status === 'done';
                const isActive = node.status === 'active';
                const isLast = idx === 2 || idx === plan.nodes!.length - 1;

                return (
                  <div key={node.id} className="flex flex-col items-center w-full">
                    <button
                      type="button"
                      onClick={(e) => handleToggleNodeStatus(plan.id, node.id, e)}
                      className={`flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-xl border transition-all w-full text-left cursor-pointer group/node ${
                        isDone 
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200' 
                          : isActive 
                            ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.15)]' 
                            : 'bg-zinc-900/60 border-white/10 text-zinc-300 hover:border-white/20'
                      }`}
                      title="Click to toggle status (Todo → Active → Done)"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isDone ? (
                          <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                        ) : isActive ? (
                          <PlayCircle size={15} className="text-cyan-400 shrink-0 animate-pulse" />
                        ) : (
                          <Circle size={15} className="text-zinc-500 shrink-0 group-hover/node:text-zinc-400" />
                        )}
                        <span className="text-xs font-medium truncate">{node.label}</span>
                      </div>
                      <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded ${
                        isDone ? 'bg-emerald-500/20 text-emerald-300' : isActive ? 'bg-cyan-500/20 text-cyan-300' : 'bg-white/5 text-zinc-500'
                      }`}>
                        {node.status || 'todo'}
                      </span>
                    </button>
                    {!isLast && <ArrowDown size={14} className="text-zinc-700 my-0.5" />}
                  </div>
                );
              })}

              {plan.nodes && plan.nodes.length > 3 && (
                <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest pt-1">
                  + {plan.nodes.length - 3} more milestones
                </div>
              )}
            </div>

            {/* Quick Add Step Inline */}
            <div className="mt-3 pt-2 border-t border-white/5">
              {quickAddPlanId === plan.id ? (
                <form onSubmit={(e) => handleQuickAdd(plan.id, e)} className="flex items-center gap-1.5">
                  <input 
                    type="text"
                    autoFocus
                    placeholder="New milestone step..."
                    value={quickAddInputValue}
                    onChange={(e) => setQuickAddInputValue(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 bg-black/60 border border-emerald-500/40 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none"
                  />
                  <button type="submit" className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs">
                    <Check size={14} />
                  </button>
                  <button type="button" onClick={() => setQuickAddPlanId(null)} className="p-1.5 text-zinc-400 hover:text-white">
                    <X size={14} />
                  </button>
                </form>
              ) : (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuickAddPlanId(plan.id);
                    setQuickAddInputValue('');
                  }}
                  className="flex items-center gap-1 text-[11px] font-mono text-zinc-500 hover:text-emerald-300 transition-colors"
                >
                  <Plus size={12} />
                  <span>Add milestone step</span>
                </button>
              )}
            </div>
          </div>
        );

      case 'radar':
        return (
          <div className="h-[200px] w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="60%" data={plan.chartData}>
                <PolarGrid stroke="#27272a" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                <Radar name="Balance" dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.25} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        );

      case 'pie':
        return (
          <div className="h-[200px] w-full mt-2 flex flex-col items-center">
            <ResponsiveContainer width="100%" height="80%">
              <PieChart>
                <Pie
                  data={plan.chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {plan.chartData?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-2 mt-1">
              {plan.chartData?.slice(0, 3).map((entry, index) => (
                <div key={index} className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span>{entry.subject}</span>
                </div>
              ))}
            </div>
          </div>
        );

      case 'bar':
      case 'histogram':
        return (
          <div className="h-[200px] w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={plan.chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2028" vertical={false} />
                <XAxis dataKey="subject" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                <Bar dataKey="value" fill={plan.type === 'bar' ? '#06b6d4' : '#f59e0b'} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        );

      case 'tree':
      case 'mindmap':
        return (
          <HierarchyTreeThumbnail
            nodes={plan.nodes}
            title={plan.title}
            planId={plan.id}
          />
        );

      default:
        return null;
    }
  };

  return (
    <>
      <div className="flex flex-col gap-8 max-w-7xl mx-auto w-full pb-20">
        {/* 1. HERO SECTION: STRATEGIC ROADMAPS & ARCHITECTURE */}
        <div className="relative rounded-3xl overflow-hidden border border-white/12 bg-gradient-to-br from-[#121320] via-[#0d0e17] to-[#07080e] p-6 sm:p-8 md:p-10 shadow-2xl">
          {/* Glowing Ambient Aurora */}
          <div className="absolute -top-28 -left-28 w-80 h-80 bg-indigo-600/15 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute top-1/2 right-0 w-96 h-96 bg-cyan-600/15 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute -bottom-24 left-1/3 w-64 h-64 bg-emerald-600/10 rounded-full blur-[90px] pointer-events-none" />

          {/* Header Content */}
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-white/10">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500/20 via-cyan-500/20 to-emerald-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shadow-lg shadow-indigo-500/20">
                  <Compass size={28} className="animate-spin-slow text-indigo-300" />
                </div>
                <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-indigo-500 border-2 border-black"></span>
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight">
                    Strategic Planning
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 font-mono text-[11px] font-semibold tracking-wider uppercase">
                    Life Architecture
                  </span>
                </div>
                <p className="text-zinc-300 text-xs sm:text-sm mt-1 flex items-center gap-2">
                  <span>Visualize your future, execute milestones, track trajectories, and architect your life.</span>
                </p>
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
              {/* GitHub Sync Button */}
              <a 
                href="https://github.com/atharvahadke/LifeOS-atharva/blob/main/data/planning.json" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/12 hover:border-white/20 rounded-2xl text-zinc-200 hover:text-white transition-all shadow-sm flex items-center justify-center group cursor-pointer" 
                title="Open data/planning.json on GitHub"
              >
                <Github size={18} className="group-hover:scale-110 transition-transform" />
              </a>

              {/* Quick Copy JSON */}
              <button
                onClick={handleCopyJson}
                className="px-3.5 py-2.5 bg-white/5 hover:bg-indigo-500/15 border border-white/12 hover:border-indigo-500/40 rounded-2xl text-zinc-200 hover:text-indigo-300 transition-all shadow-sm flex items-center gap-2 text-xs font-semibold cursor-pointer"
                title="Copy planning JSON to clipboard"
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
                title="Sync & Backup data/planning.json"
              >
                <FileCode size={16} />
                <span className="font-mono">Sync</span>
              </button>

              {/* Primary Action: Add Strategy / Plan */}
              <button
                onClick={handleOpenCreateModal}
                className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 active:scale-95 text-white px-4 py-2.5 rounded-2xl transition-all font-bold text-xs sm:text-sm shadow-lg shadow-indigo-500/25 ml-auto md:ml-0 cursor-pointer"
                title="Add New Strategic Plan"
              >
                <Plus size={18} strokeWidth={2.8} />
                <span>Add Strategy</span>
              </button>
            </div>
          </div>
        </div>

        {/* 2. SEARCH & INTERACTIVE FILTER BAR */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 group-hover:text-indigo-400 transition-colors" size={17} />
            <input 
              type="text" 
              placeholder="Search blueprints, steps, principles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-[#121319] border border-white/10 rounded-2xl text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/60 transition-all shadow-inner"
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

          {/* Sort Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 bg-[#121319] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-zinc-300">
              <ArrowUpDown size={14} className="text-indigo-400" />
              <span className="text-[11px] font-mono text-zinc-400 uppercase">Sort:</span>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as any)}
                className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
              >
                <option value="newest" className="bg-zinc-900">Newest</option>
                <option value="oldest" className="bg-zinc-900">Oldest</option>
                <option value="title" className="bg-zinc-900">Title (A-Z)</option>
                <option value="milestones" className="bg-zinc-900">Most Steps</option>
              </select>
            </div>
          </div>
        </div>

        {/* Plan Type Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10">
          <div className="p-1 px-2.5 border border-white/10 bg-white/5 rounded-xl flex items-center gap-1.5 shrink-0">
            <Filter size={13} className="text-zinc-400" />
            <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest leading-none">Format</span>
          </div>
          {availableTypes.map((type) => {
            const isSelected = typeFilter === type;
            const count = type === 'All' 
              ? plans.length 
              : plans.filter(p => p.type === type).length;

            const badgeConfig = type !== 'All' ? TYPE_LABELS[type as PlanType] : null;

            return (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider rounded-xl border transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                  isSelected 
                    ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300 shadow-sm' 
                    : 'bg-[#121319] border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
                }`}
              >
                <span>{badgeConfig ? badgeConfig.label : type}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-indigo-500/40 text-white' : 'bg-white/5 text-zinc-500'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 3. GRID OF STRATEGIC PLANS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlans.map((plan, index) => {
            const typeConfig = TYPE_LABELS[plan.type] || {
              label: plan.type,
              color: 'text-indigo-400',
              bg: 'bg-indigo-500/10',
              border: 'border-indigo-500/30'
            };

            return (
              <motion.div
                key={plan.id}
                layoutId={`plan-card-${plan.id}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.04 }}
                className="bg-[#0e0f17] border border-white/10 rounded-[2rem] p-6 sm:p-7 flex flex-col h-[520px] hover:border-indigo-500/40 transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/10 group relative overflow-hidden"
              >
                {/* Glow accent */}
                <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-indigo-500/10 transition-all duration-500" />

                {/* Card Header */}
                <div className="flex justify-between items-start mb-4 relative z-10">
                  <div className="flex-1 pr-3">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-mono uppercase font-bold tracking-wider ${typeConfig.bg} ${typeConfig.color} ${typeConfig.border}`}>
                        {typeConfig.label}
                      </span>
                      <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400">
                        {plan.subtitle}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold font-serif text-white group-hover:text-indigo-200 transition-colors leading-tight line-clamp-2">
                      {plan.title}
                    </h3>
                  </div>

                  {/* Card Quick Action Bar (Expand, Edit, Duplicate, Delete) */}
                  <div className="flex items-center gap-1 shrink-0 bg-white/5 p-1 rounded-2xl border border-white/10">
                    <button 
                      onClick={() => setExpandedPlan(plan)}
                      className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                      title="Expand Fullscreen Canvas"
                    >
                      <Maximize2 size={15} />
                    </button>

                    <button 
                      onClick={(e) => handleOpenEditModal(plan, e)}
                      className="p-1.5 text-zinc-400 hover:text-indigo-300 hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                      title="Edit Strategy"
                    >
                      <Edit2 size={15} />
                    </button>

                    <button 
                      onClick={(e) => handleDuplicatePlan(plan, e)}
                      className="p-1.5 text-zinc-400 hover:text-cyan-300 hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                      title="Duplicate Strategy"
                    >
                      <Copy size={15} />
                    </button>

                    <button 
                      onClick={(e) => handleDeletePlan(plan.id, e)}
                      className="p-1.5 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/20 rounded-xl transition-colors cursor-pointer"
                      title="Delete Strategy"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Card Body */}
                <div className="relative flex-1 flex flex-col overflow-hidden z-10">
                  {plan.content && (
                    <p className="text-xs text-zinc-400 mb-2 line-clamp-2 italic leading-relaxed">
                      "{plan.content}"
                    </p>
                  )}

                  <div className="flex-1 relative overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/10">
                    {renderCardContent(plan)}
                  </div>
                </div>

                {/* Bottom Action: Explore Full Strategy */}
                <button 
                  onClick={() => setExpandedPlan(plan)}
                  className="mt-4 w-full py-2.5 bg-white/[0.04] hover:bg-indigo-500/15 border border-white/10 hover:border-indigo-500/30 rounded-xl text-xs font-mono tracking-widest uppercase text-zinc-400 hover:text-indigo-200 transition-all z-10 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Explore Canvas</span>
                  <ChevronRight size={14} />
                </button>
              </motion.div>
            );
          })}

          {filteredPlans.length === 0 && (
            <div className="col-span-full py-20 text-center border border-dashed border-white/10 rounded-3xl bg-white/[0.02] flex flex-col items-center justify-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
                <Compass size={28} />
              </div>
              <h3 className="text-xl font-serif text-white font-bold mb-1">No Strategic Plans Found</h3>
              <p className="text-zinc-400 text-sm max-w-sm mb-6">
                {searchQuery || typeFilter !== 'All'
                  ? 'No strategies match your active filter or search query.'
                  : 'Your planning matrix is empty. Create your first strategic blueprint to begin!'}
              </p>
              <button
                onClick={handleOpenCreateModal}
                className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 text-white rounded-xl text-xs font-bold transition-all shadow-lg flex items-center gap-2 cursor-pointer"
              >
                <Plus size={16} />
                <span>Create New Strategy</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4. MODAL: ADD / EDIT STRATEGIC PLAN */}
      <AnimatePresence>
        {isPlanModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[#12131d] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl relative my-8 max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                    <Compass size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white">
                      {editingPlan ? 'Edit Strategic Blueprint' : 'Architect New Strategy'}
                    </h3>
                    <p className="text-xs text-zinc-400">Configure roadmaps, milestones, life wheels, or principles</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsPlanModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {formValidationError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold mb-4 shrink-0">
                  {formValidationError}
                </div>
              )}

              <form onSubmit={handleSavePlanSubmit} className="flex flex-col gap-4 overflow-y-auto pr-1 flex-1">
                {/* Title & Subtitle */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                      Strategy Title *
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. 2026 Mastery, Career Acceleration..."
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                      Subtitle / Tag
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. ROADMAP, VISION"
                      value={formSubtitle}
                      onChange={(e) => setFormSubtitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors uppercase font-mono"
                    />
                  </div>
                </div>

                {/* Plan Type Selector */}
                <div>
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                    Strategic Format & Visualization
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'flow', label: 'Flow Roadmap', desc: 'Milestone sequence' },
                      { id: 'text', label: 'Principles', desc: 'Bullet points' },
                      { id: 'radar', label: 'Life Wheel', desc: 'Radar balance' },
                      { id: 'pie', label: 'Distribution', desc: 'Pie allocation' },
                      { id: 'bar', label: 'Metrics Bar', desc: 'Comparisons' },
                      { id: 'histogram', label: 'Histogram', desc: 'Frequency bands' },
                      { id: 'tree', label: 'Hierarchy', desc: 'Branching tree' },
                    ].map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setFormType(fmt.id as PlanType)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          formType === fmt.id 
                            ? 'bg-indigo-500/20 border-indigo-500/60 text-white shadow-md' 
                            : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white hover:border-white/20'
                        }`}
                      >
                        <div className="text-xs font-bold font-mono">{fmt.label}</div>
                        <div className="text-[10px] text-zinc-500 leading-tight mt-0.5">{fmt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Content / Philosophy Description */}
                <div>
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                    Concept / Intent Description
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. Core targets to achieve this year..."
                    value={formContent}
                    onChange={(e) => setFormContent(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>

                {/* Dynamic Builders Depending on Format */}
                {formType === 'flow' && (
                  <div className="border border-white/10 rounded-2xl p-4 bg-black/30">
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-xs font-mono uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                        <ListChecks size={14} />
                        <span>Roadmap Sequence Steps</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setFormFlowNodes(prev => [...prev, { id: String(prev.length + 1), label: '', status: 'todo' }])}
                        className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                      >
                        <Plus size={13} />
                        <span>Add Step</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {formFlowNodes.map((node, nIdx) => (
                        <div key={nIdx} className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-zinc-500 w-5">{nIdx + 1}.</span>
                          <input 
                            type="text"
                            placeholder="Milestone title..."
                            value={node.label}
                            onChange={(e) => {
                              const updated = [...formFlowNodes];
                              updated[nIdx].label = e.target.value;
                              setFormFlowNodes(updated);
                            }}
                            className="flex-1 px-3 py-1.5 bg-black/50 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                          <select
                            value={node.status}
                            onChange={(e) => {
                              const updated = [...formFlowNodes];
                              updated[nIdx].status = e.target.value as any;
                              setFormFlowNodes(updated);
                            }}
                            className="px-2 py-1.5 bg-black/70 border border-white/10 rounded-xl text-[11px] text-zinc-300 font-mono focus:outline-none"
                          >
                            <option value="todo">Todo</option>
                            <option value="active">Active</option>
                            <option value="done">Done</option>
                          </select>
                          {formFlowNodes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setFormFlowNodes(prev => prev.filter((_, i) => i !== nIdx))}
                              className="p-1.5 text-zinc-500 hover:text-rose-400 transition-colors"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {formType === 'text' && (
                  <div className="border border-white/10 rounded-2xl p-4 bg-black/30">
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-xs font-mono uppercase tracking-wider text-indigo-400">
                        Principles / Strategic Bullet Points
                      </label>
                      <button
                        type="button"
                        onClick={() => setFormTextPoints(prev => [...prev, ''])}
                        className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                      >
                        <Plus size={13} />
                        <span>Add Point</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {formTextPoints.map((point, pIdx) => (
                        <div key={pIdx} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                          <input 
                            type="text"
                            placeholder="Write rule or strategic principle..."
                            value={point}
                            onChange={(e) => {
                              const updated = [...formTextPoints];
                              updated[pIdx] = e.target.value;
                              setFormTextPoints(updated);
                            }}
                            className="flex-1 px-3 py-1.5 bg-black/50 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                          />
                          {formTextPoints.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setFormTextPoints(prev => prev.filter((_, i) => i !== pIdx))}
                              className="p-1.5 text-zinc-500 hover:text-rose-400 transition-colors"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {['radar', 'pie', 'bar', 'histogram'].includes(formType) && (
                  <div className="border border-white/10 rounded-2xl p-4 bg-black/30">
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-xs font-mono uppercase tracking-wider text-purple-400">
                        Metric Data Points (Subject & Value)
                      </label>
                      <button
                        type="button"
                        onClick={() => setFormChartData(prev => [...prev, { subject: '', value: 100 }])}
                        className="text-[11px] font-mono text-purple-400 hover:text-purple-300 flex items-center gap-1"
                      >
                        <Plus size={13} />
                        <span>Add Metric</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {formChartData.map((item, cIdx) => (
                        <div key={cIdx} className="flex items-center gap-2">
                          <input 
                            type="text"
                            placeholder="Subject label (e.g. Health, Wealth)"
                            value={item.subject}
                            onChange={(e) => {
                              const updated = [...formChartData];
                              updated[cIdx].subject = e.target.value;
                              setFormChartData(updated);
                            }}
                            className="flex-1 px-3 py-1.5 bg-black/50 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500"
                          />
                          <input 
                            type="number"
                            placeholder="Value"
                            value={item.value}
                            onChange={(e) => {
                              const updated = [...formChartData];
                              updated[cIdx].value = Number(e.target.value) || 0;
                              setFormChartData(updated);
                            }}
                            className="w-24 px-3 py-1.5 bg-black/50 border border-white/10 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-purple-500"
                          />
                          {formChartData.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setFormChartData(prev => prev.filter((_, i) => i !== cIdx))}
                              className="p-1.5 text-zinc-500 hover:text-rose-400 transition-colors"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(formType === 'tree' || formType === 'mindmap') && (
                  <HierarchyTreeBuilder
                    nodes={formTreeNodes}
                    onChange={setFormTreeNodes}
                    defaultRootTitle={formTitle.trim() || 'Core Strategy'}
                  />
                )}

                {/* Footer Buttons */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPlanModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2 cursor-pointer"
                  >
                    <Check size={16} strokeWidth={2.5} />
                    <span>{editingPlan ? 'Save Changes' : 'Architect Strategy'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. MODAL: JSON SYNC & BACKUP */}
      <AnimatePresence>
        {isJsonModalOpen && (
          <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[#121319] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                    <FileCode size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Planning Data Source Sync</h3>
                    <p className="text-xs text-zinc-400 font-mono mt-0.5">Target: data/planning.json</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsJsonModalOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <button 
                  onClick={handleCopyJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  {isCopied ? <Check size={14} strokeWidth={2.8} /> : <Copy size={14} />}
                  {isCopied ? 'COPIED TO CLIPBOARD' : 'COPY JSON'}
                </button>

                <button 
                  onClick={handleDownloadJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10 cursor-pointer"
                >
                  <Download size={14} />
                  DOWNLOAD FILE
                </button>

                <label className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10 cursor-pointer">
                  <Upload size={14} />
                  IMPORT FILE
                  <input 
                    type="file" 
                    accept=".json" 
                    onChange={handleImportJson} 
                    className="hidden" 
                  />
                </label>

                <button 
                  onClick={handleResetToDefault}
                  className="flex items-center gap-2 px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-xl text-xs font-semibold transition-all border border-rose-500/30 ml-auto cursor-pointer"
                  title="Reset to default data/planning.json"
                >
                  <RotateCcw size={14} />
                  RESET DEFAULT
                </button>
              </div>

              <pre className="w-full bg-zinc-950/90 text-indigo-300 font-mono text-xs rounded-2xl p-5 overflow-x-auto max-h-[340px] border border-white/10 leading-relaxed shadow-inner">
                {generateJsonString()}
              </pre>

              <div className="flex items-center justify-between text-zinc-400 text-xs mt-4">
                <p>Changes persist in local browser storage and can be committed to GitHub.</p>
                <a
                  href="https://github.com/atharvahadke/Life-OS/edit/main/data/planning.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Github size={13} />
                  <span>Edit on GitHub</span>
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. EXPANDED FULLSCREEN CANVAS MODAL */}
      <AnimatePresence>
        {expandedPlan && (
          <ExpandedPlan plan={expandedPlan} onClose={() => setExpandedPlan(null)} />
        )}
      </AnimatePresence>
    </>
  );
}
