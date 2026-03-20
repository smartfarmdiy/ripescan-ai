import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  LineChart,
  Line,
  PieChart, 
  Pie, 
  Cell,
  Legend,
  Brush,
  ReferenceLine,
  TooltipProps,
  ScatterChart,
  Scatter,
  ZAxis
} from 'recharts';
import { TrendingUp, PieChart as PieChartIcon, BarChart3, Calendar, Download, Settings2, RotateCcw, X, Info, ArrowRight, Zap, Apple, TrendingDown, Minus, Activity, Columns, Check, Eye, EyeOff, Palette, Layers, ListFilter, ThumbsUp, ThumbsDown } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useHistory } from '../contexts/HistoryContext';
import { FruitDetection } from '../services/gemini';
import { HistoryItem, ChartPoint, ProcessedData } from '../types';

const DEFAULT_COLORS = {
  ripe: '#10b981',
  unripe: '#3b82f6',
  overripe: '#f59e0b',
  damaged: '#ef4444',
  firmRipe: '#059669'
};

const CATEGORY_ICONS: Record<string, string> = {
  ripe: '🍎',
  unripe: '🍏',
  overripe: '🥭',
  damaged: '🥀',
  firmRipe: '🍐',
  score: '✨'
};

const GRAD_CAM_SCHEMES = {
  classic: {
    name: 'Classic',
    colors: ['#ef4444', '#f59e0b', '#eab308', '#22c55e'],
    stops: [0, 25, 50, 75]
  },
  thermal: {
    name: 'Thermal',
    colors: ['#ffffff', '#fef08a', '#f87171', '#7f1d1d'],
    stops: [0, 30, 60, 90]
  },
  plasma: {
    name: 'Plasma',
    colors: ['#fde047', '#f97316', '#a855f7', '#4c1d95'],
    stops: [0, 33, 66, 100]
  },
  magma: {
    name: 'Magma',
    colors: ['#fcfdbf', '#feb078', '#b73779', '#000004'],
    stops: [0, 33, 66, 100]
  },
  inferno: {
    name: 'Inferno',
    colors: ['#fcffa4', '#fac228', '#bb3754', '#000004'],
    stops: [0, 33, 66, 100]
  },
  viridis: {
    name: 'Viridis',
    colors: ['#fde725', '#5dc963', '#21918c', '#440154'],
    stops: [0, 33, 66, 100]
  },
  cool: {
    name: 'Cool',
    colors: ['#22d3ee', '#3b82f6', '#6366f1', '#312e81'],
    stops: [0, 33, 66, 100]
  },
  hot: {
    name: 'Hot',
    colors: ['#000000', '#ff0000', '#ff8000', '#ffff00', '#ffffff'],
    stops: [0, 25, 50, 75, 100]
  },
  'cool-to-warm': {
    name: 'Cool-to-Warm',
    colors: ['#3b82f6', '#60a5fa', '#fde047', '#f97316', '#ef4444'],
    stops: [0, 25, 50, 75, 100]
  }
};

const CustomTooltip = ({ active, payload, label }: any) => {
  const { t } = useLanguage();
  if (active && payload && payload.length) {
    const displayLabel = label || payload[0].name;
    return (
      <div className="bg-white/95 dark:bg-zinc-900/95 border border-zinc-200 dark:border-white/10 p-3 rounded-xl shadow-2xl backdrop-blur-md min-w-[160px] transition-colors duration-300">
        {displayLabel && (
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2 border-b border-zinc-100 dark:border-white/5 pb-1">
            {displayLabel}
          </p>
        )}
        <div className="space-y-2">
          {payload.map((entry, index: number) => {
            const dataKey = (entry.dataKey as string) || entry.name?.toLowerCase().replace(' ', '') || '';
            const isPercentage = ['ripe', 'unripe', 'overripe', 'value', 'score', 'confidence'].includes(dataKey) || entry.name === 'score' || entry.name === 'confidence';
            const icon = CATEGORY_ICONS[dataKey] || '';
            const categoryName = `${icon} ${entry.name === 'score' ? 'Quality Score' : entry.name}`;
            const fruitCount = (entry.payload as any).fruits;
            
            return (
              <div key={`tooltip-${dataKey || 'item'}-${index}-${entry.name}`} className="space-y-1">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-2 h-2 rounded-full shadow-[0_0_8px_rgba(0,0,0,0.1)] dark:shadow-[0_0_8px_rgba(255,255,255,0.2)]" 
                      style={{ backgroundColor: entry.color || (entry.payload as any).fill }} 
                    />
                    <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 capitalize">
                      {categoryName}:
                    </span>
                  </div>
                  <span className="text-[11px] font-black text-zinc-900 dark:text-white tabular-nums">
                    {entry.value}{isPercentage ? '%' : ''}
                  </span>
                </div>
                {fruitCount !== undefined && (
                  <div className="flex items-center justify-between gap-4 pl-4 opacity-70">
                    <span className="text-[9px] font-medium text-zinc-500 dark:text-zinc-400">
                      {t('trendsFruits')}:
                    </span>
                    <span className="text-[9px] font-bold text-zinc-700 dark:text-zinc-300">
                      {fruitCount}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

const AnimatedBar = (props: { x?: number; y?: number; width?: number; height?: number; fill?: string; fillOpacity?: number; stroke?: string; strokeWidth?: number; index?: number }) => {
  const { x, y, width, height, fill, fillOpacity, stroke, strokeWidth } = props;
  return (
    <motion.rect
      initial={{ opacity: 0, y: (y || 0) + 20 }}
      animate={{ opacity: fillOpacity || 0.8, y: y }}
      transition={{ 
        duration: 0.8, 
        delay: 0.8 + ((props.index || 0) * 0.1),
        ease: "easeOut"
      }}
      x={x}
      y={y}
      width={width}
      height={height}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
      rx={8}
      ry={8}
    />
  );
};

const STATUS_SCORES: Record<string, number> = {
  'Ripe': 100,
  'Soft ripe': 95,
  'Firm ripe': 90,
  'Slightly unripe': 70,
  'Unripe': 40,
  'Overripe': 20,
  'Bruised': 10,
  'Damaged': 0,
  'Manual': 50
};

export default function Trends() {
  const { t, language } = useLanguage();
  const { history, updateFeedback } = useHistory();
  const [colors, setColors] = useState(DEFAULT_COLORS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<{ type: string; data: ChartPoint; index?: number } | null>(null);
  const [isComparisonMode, setIsComparisonMode] = useState(false);
  const [compareIds, setCompareIds] = useState<[string | null, string | null]>([null, null]);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.6);
  const [heatmapScheme, setHeatmapScheme] = useState<keyof typeof GRAD_CAM_SCHEMES>('classic');
  const [heatmapBlur, setHeatmapBlur] = useState(20);
  const [heatmapRadius, setHeatmapRadius] = useState(0.8);
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const [comparisonChartType, setComparisonChartType] = useState<'bar' | 'line' | 'trend'>('bar');
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [batchSelection, setBatchSelection] = useState<string[]>([]);
  const [fruitFilter, setFruitFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [visibleCategories, setVisibleCategories] = useState<string[]>(['ripe', 'unripe', 'overripe', 'damaged']);

  // Extract unique fruit types
  const fruitTypes = useMemo(() => {
    const types = new Set<string>();
    history.forEach(item => {
      item.results.forEach(res => {
        if (res.fruit) types.add(res.fruit.toLowerCase());
      });
    });
    return Array.from(types).sort();
  }, [history]);

  // Process History Data
  const processedData = useMemo<ProcessedData | null>(() => {
    if (history.length === 0) return null;

    // Filter history results by fruit type if filter is active
    let filteredHistory = fruitFilter === 'all' 
      ? history 
      : history.map(item => ({
          ...item,
          results: item.results.filter(res => res.fruit === fruitFilter)
        })).filter(item => item.results.length > 0);

    // Filter by date range
    filteredHistory = filteredHistory.filter(item => {
      if (!item.timestamp) return false;
      const date = new Date(item.timestamp).toISOString().split('T')[0];
      return date >= startDate && date <= endDate;
    });

    if (filteredHistory.length === 0) return null;

    // 1. Group by Date
    const dailyData: Record<string, {
      date: string;
      ripe: number;
      unripe: number;
      overripe: number;
      damaged: number;
      total: number;
      scoreSum: number;
      count: number;
    }> = {};

    const fruitConsistency: Record<string, { scoreSum: number; count: number }> = {};
    const fruitVariety: Record<string, number> = {};
    const confidenceData: Record<string, { sum: number; count: number }> = {};

    // Calculate variety from ALL history for "Overall Distribution"
    history.forEach(item => {
      item.results.forEach(res => {
        const fruitName = res.fruit.toLowerCase();
        fruitVariety[fruitName] = (fruitVariety[fruitName] || 0) + 1;
      });
    });

    filteredHistory.forEach(item => {
      if (!item.timestamp) return;
      const dateObj = new Date(item.timestamp);
      if (isNaN(dateObj.getTime())) return;
      
      const date = dateObj.toISOString().split('T')[0];
      if (!dailyData[date]) {
        dailyData[date] = { date, ripe: 0, unripe: 0, overripe: 0, damaged: 0, total: 0, scoreSum: 0, count: 0 };
      }

      if (!confidenceData[date]) {
        confidenceData[date] = { sum: 0, count: 0 };
      }

      item.results.forEach(res => {
        const status = res.status;
        const score = STATUS_SCORES[status] ?? 50;
        
        dailyData[date].total++;
        dailyData[date].scoreSum += score;
        dailyData[date].count++;

        confidenceData[date].sum += (res.confidence || 0.9) * 100;
        confidenceData[date].count++;

        if (status === 'Ripe' || status === 'Soft ripe' || status === 'Firm ripe') dailyData[date].ripe++;
        else if (status === 'Unripe' || status === 'Slightly unripe') dailyData[date].unripe++;
        else if (status === 'Overripe') dailyData[date].overripe++;
        else if (status === 'Damaged' || status === 'Bruised') dailyData[date].damaged++;

        // Fruit consistency
        if (!fruitConsistency[res.fruit]) {
          fruitConsistency[res.fruit] = { scoreSum: 0, count: 0 };
        }
        fruitConsistency[res.fruit].scoreSum += score;
        fruitConsistency[res.fruit].count++;
      });
    });

    // 2. Format for Charts
    const historicalTrends = Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date)).map(d => ({
      date: d.date,
      ripe: Math.round((d.ripe / d.total) * 100),
      unripe: Math.round((d.unripe / d.total) * 100),
      overripe: Math.round((d.overripe / d.total) * 100),
      damaged: Math.round((d.damaged / d.total) * 100),
      score: Math.round(d.scoreSum / d.count),
      confidence: Math.round(confidenceData[d.date].sum / confidenceData[d.date].count)
    }));

    const qualityScores = historicalTrends.map(d => ({
      date: d.date,
      score: d.score
    }));

    const confidenceTrends = historicalTrends.map(d => ({
      date: d.date,
      confidence: d.confidence
    }));

    // Detailed confidence data for the new chart
    const detailedConfidenceData = filteredHistory
      .slice()
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .map(item => ({
        timestamp: item.timestamp,
        date: new Date(item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        confidence: Math.round(item.results.reduce((acc, r) => acc + (r.confidence * 100), 0) / item.results.length),
        fruits: item.results.length,
        id: item.id
      }));

    // 3. Overall Distribution
    const totalCounts = { ripe: 0, unripe: 0, overripe: 0, damaged: 0, total: 0 };
    Object.values(dailyData).forEach(d => {
      totalCounts.ripe += d.ripe;
      totalCounts.unripe += d.unripe;
      totalCounts.overripe += d.overripe;
      totalCounts.damaged += d.damaged;
      totalCounts.total += d.total;
    });

    const distribution = [
      { name: 'Ripe', value: Math.round((totalCounts.ripe / totalCounts.total) * 100) || 0, color: colors.ripe },
      { name: 'Unripe', value: Math.round((totalCounts.unripe / totalCounts.total) * 100) || 0, color: colors.unripe },
      { name: 'Overripe', value: Math.round((totalCounts.overripe / totalCounts.total) * 100) || 0, color: colors.overripe },
      { name: 'Damaged', value: Math.round((totalCounts.damaged / totalCounts.total) * 100) || 0, color: colors.damaged },
    ];

    const varietyData = Object.entries(fruitVariety).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value
    })).sort((a, b) => b.value - a.value);

    // 4. Insights
    const mostConsistentFruit = Object.entries(fruitConsistency)
      .map(([name, stats]) => ({ name, avg: stats.scoreSum / stats.count }))
      .sort((a, b) => b.avg - a.avg)[0]?.name || 'N/A';

    const trendSummary = historicalTrends.length >= 2 ? (() => {
      const last = historicalTrends[historicalTrends.length - 1];
      const prev = historicalTrends[historicalTrends.length - 2];
      const scoreDiff = last.score - prev.score;
      const overripeDiff = last.overripe - prev.overripe;

      let status = 'stable';
      let message = t('trendsStable');

      if (scoreDiff > 5) {
        status = 'improving';
        message = t('trendsImproving');
      } else if (scoreDiff < -5) {
        status = 'declining';
        message = t('trendsDeclining');
      }

      if (overripeDiff > 10) {
        message += t('trendsOverripeIncrease');
      }

      return { status, message, scoreDiff };
    })() : { status: 'stable', message: t('trendsInsufficientData'), scoreDiff: 0 };

    return {
      historicalTrends,
      qualityScores,
      confidenceTrends,
      distribution,
      varietyData,
      mostConsistentFruit,
      trendSummary,
      detailedConfidenceData,
      avgScore: Math.round(historicalTrends.reduce((acc, curr) => acc + curr.score, 0) / historicalTrends.length) || 0,
      avgConfidence: Math.round(historicalTrends.reduce((acc, curr) => acc + curr.confidence, 0) / historicalTrends.length) || 0,
      ripenessTrendScatter: history
        .filter(item => {
          const itemDate = new Date(item.timestamp);
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          return itemDate >= sevenDaysAgo;
        })
        .flatMap(item => item.results
          .filter(res => fruitFilter === 'all' || res.fruit === fruitFilter)
          .map(res => ({
            timestamp: new Date(item.timestamp).getTime(),
            score: STATUS_SCORES[res.status] ?? 50,
            fruit: res.fruit,
            status: res.status,
            confidence: Math.round(res.confidence * 100)
          }))
        )
        .sort((a, b) => a.timestamp - b.timestamp)
    };
  }, [history, colors, language, fruitFilter, startDate, endDate]);

  const batchAnalysis = useMemo(() => {
    if (batchSelection.length === 0) return null;
    
    const selectedItems = history.filter(h => batchSelection.includes(h.id));
    if (selectedItems.length === 0) return null;

    let totalFruits = 0;
    let scoreSum = 0;
    let fruitCounts: Record<string, number> = {};
    let statusCounts = { ripe: 0, unripe: 0, overripe: 0, damaged: 0 };

    selectedItems.forEach(item => {
      totalFruits += item.results.length;
      item.results.forEach(res => {
        const score = STATUS_SCORES[res.status] ?? 50;
        scoreSum += score;
        
        const fruitName = res.fruit.toLowerCase();
        fruitCounts[fruitName] = (fruitCounts[fruitName] || 0) + 1;
        
        const status = res.status;
        if (status === 'Ripe' || status === 'Soft ripe' || status === 'Firm ripe') statusCounts.ripe++;
        else if (status === 'Unripe' || status === 'Slightly unripe') statusCounts.unripe++;
        else if (status === 'Overripe') statusCounts.overripe++;
        else if (status === 'Damaged' || status === 'Bruised') statusCounts.damaged++;
      });
    });

    const avgScore = Math.round(scoreSum / totalFruits) || 0;
    const commonFruits = Object.entries(fruitCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name);

    let insight = 'mixed';
    if (avgScore > 85) insight = 'excellent';
    else if (avgScore < 60) insight = 'low';

    return {
      avgScore,
      totalFruits,
      commonFruits,
      statusCounts,
      insight
    };
  }, [batchSelection, history]);

  useEffect(() => {
    const savedColors = localStorage.getItem('ripescan_chart_colors');
    if (savedColors) {
      try {
        setColors(JSON.parse(savedColors));
      } catch (e) {
        // Silent fail for color parsing
      }
    }
  }, []);

  const updateColor = (key: keyof typeof DEFAULT_COLORS, value: string) => {
    const newColors = { ...colors, [key]: value };
    setColors(newColors);
    localStorage.setItem('ripescan_chart_colors', JSON.stringify(newColors));
  };

  const resetColors = () => {
    setColors(DEFAULT_COLORS);
    localStorage.removeItem('ripescan_chart_colors');
  };

  const ripenessDistribution = [
    { name: 'Ripe', value: 45, color: colors.ripe },
    { name: 'Unripe', value: 25, color: colors.unripe },
    { name: 'Overripe', value: 15, color: colors.overripe },
    { name: 'Damaged', value: 10, color: colors.damaged },
    { name: 'Firm Ripe', value: 5, color: colors.firmRipe },
  ];

  const renderLegendText = (value: string, entry: any) => {
    const dataKey = entry.dataKey || value.toLowerCase().replace(' ', '');
    const icon = CATEGORY_ICONS[dataKey] || '';
    return <span className="text-[11px] font-bold text-zinc-400 ml-1">{icon} {value}</span>;
  };

  const exportToCSV = () => {
    if (!processedData) return;
    const headers = ['Date', 'Ripe (%)', 'Unripe (%)', 'Overripe (%)', 'Quality Score'];
    const rows = processedData.historicalTrends.map(item => [
      item.date,
      item.ripe,
      item.unripe,
      item.overripe,
      item.score
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `ripescan_trends_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0A0A0A] text-zinc-900 dark:text-white pt-32 pb-20 px-6 transition-colors duration-300">
      <div className="max-w-6xl mx-auto">
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-4 flex items-center gap-3 text-zinc-900 dark:text-white">
              <TrendingUp className="w-10 h-10 text-emerald-500" />
              {t('trendsTitle')}
            </h1>
            <p className="text-zinc-500 dark:text-zinc-400 text-lg max-w-2xl">
              {t('trendsSubtitle')}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                setIsBatchMode(!isBatchMode);
                if (isComparisonMode) setIsComparisonMode(false);
              }}
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all ${
                isBatchMode 
                  ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' 
                  : 'bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              <Layers className="w-5 h-5" />
              {t('scannerAnalyzeBatch')}
            </button>
            <button 
              onClick={() => {
                setIsComparisonMode(!isComparisonMode);
                if (isBatchMode) setIsBatchMode(false);
              }}
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all ${
                isComparisonMode 
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' 
                  : 'bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              <Columns className="w-5 h-5" />
              {language === 'en' ? 'Comparison Mode' : 'โหมดเปรียบเทียบ'}
            </button>
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-2 px-6 py-3 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded-2xl font-bold hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all"
            >
              <Settings2 className="w-5 h-5" />
              {t('trendsCustomize')}
            </button>
            <button 
              onClick={exportToCSV}
              className="flex items-center gap-2 px-6 py-3 bg-emerald-500 text-black rounded-2xl font-bold hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/20"
            >
              <Download className="w-5 h-5" />
              {t('trendsExport')}
            </button>
          </div>
        </header>
        
        {/* Filters Section */}
        <div className="mb-12 space-y-8">
          {/* Fruit Filter */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <ListFilter className="w-5 h-5 text-emerald-500" />
              <h2 className="text-sm font-black uppercase tracking-widest text-zinc-500">
                {language === 'en' ? 'Filter by Fruit Type' : 'กรองตามประเภทผลไม้'}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setFruitFilter('all')}
                className={`px-6 py-2 rounded-xl font-bold text-sm transition-all ${
                  fruitFilter === 'all'
                    ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                    : 'bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {language === 'en' ? 'All Fruits' : 'ผลไม้ทั้งหมด'}
              </button>
              {fruitTypes.map((fruit) => (
                <button
                  key={fruit}
                  onClick={() => setFruitFilter(fruit)}
                  className={`px-6 py-2 rounded-xl font-bold text-sm transition-all capitalize ${
                    fruitFilter === fruit
                      ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                      : 'bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {fruit}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Date Range Filter */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <Calendar className="w-5 h-5 text-blue-500" />
                <h2 className="text-sm font-black uppercase tracking-widest text-zinc-500">
                  {language === 'en' ? 'Date Range' : 'ช่วงวันที่'}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-2 text-sm font-bold focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
                <span className="text-zinc-500 font-bold">to</span>
                <div className="relative flex-1">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-2 text-sm font-bold focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Ripeness Category Toggle */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <Layers className="w-5 h-5 text-amber-500" />
                <h2 className="text-sm font-black uppercase tracking-widest text-zinc-500">
                  {language === 'en' ? 'Visible Categories' : 'หมวดหมู่ที่แสดง'}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {['ripe', 'unripe', 'overripe', 'damaged'].map((cat) => {
                  const isVisible = visibleCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      onClick={() => {
                        if (isVisible) {
                          setVisibleCategories(visibleCategories.filter(c => c !== cat));
                        } else {
                          setVisibleCategories([...visibleCategories, cat]);
                        }
                      }}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
                        isVisible
                          ? 'bg-amber-500/20 text-amber-500 border border-amber-500/50'
                          : 'bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-500'
                      }`}
                    >
                      {isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span className="capitalize">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {isSettingsOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-12 overflow-hidden"
            >
              <div className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl transition-colors duration-300">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <Settings2 className="w-6 h-6 text-emerald-500" />
                    <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">{t('trendsChartSettings')}</h2>
                  </div>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={resetColors}
                      className="flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {t('trendsReset')}
                    </button>
                    <button 
                      onClick={() => setIsSettingsOpen(false)}
                      className="p-2 bg-zinc-200 dark:bg-white/5 hover:bg-zinc-300 dark:hover:bg-white/10 rounded-xl transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                  {(Object.keys(DEFAULT_COLORS) as Array<keyof typeof DEFAULT_COLORS>).map((key) => (
                    <div key={key} className="space-y-3">
                      <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </label>
                      <div className="flex items-center gap-3">
                        <input 
                          type="color" 
                          value={colors[key]}
                          onChange={(e) => updateColor(key, e.target.value)}
                          className="w-12 h-12 rounded-xl bg-transparent border-none cursor-pointer overflow-hidden"
                        />
                        <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 uppercase">{colors[key]}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isBatchMode && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-12 bg-emerald-500/5 border border-emerald-500/20 rounded-[2.5rem] p-8 backdrop-blur-xl"
            >
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
                <div className="flex items-center gap-3">
                  <Layers className="w-6 h-6 text-emerald-500" />
                  <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">{t('scannerBatchSummary')}</h2>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => {
                      const sevenDaysAgo = new Date();
                      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
                      const recentIds = history
                        .filter(h => new Date(h.timestamp) >= sevenDaysAgo)
                        .map(h => h.id);
                      setBatchSelection(recentIds);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-500 rounded-xl font-bold text-xs hover:bg-emerald-500/20 transition-all"
                  >
                    <Calendar className="w-4 h-4" />
                    {language === 'en' ? 'Last 7 Days' : '7 วันล่าสุด'}
                  </button>
                  <button 
                    onClick={() => setBatchSelection([])}
                    className="flex items-center gap-2 px-4 py-2 bg-zinc-200 dark:bg-white/5 text-zinc-500 rounded-xl font-bold text-xs hover:bg-zinc-300 dark:hover:bg-white/10 transition-all"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {t('trendsReset')}
                  </button>
                  <button 
                    onClick={() => setIsBatchMode(false)}
                    className="p-2 bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Selection List */}
                <div className="lg:col-span-4 space-y-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                    {language === 'en' ? 'Select Scans to Analyze' : 'เลือกการสแกนเพื่อวิเคราะห์'} ({batchSelection.length})
                  </p>
                  <div className="max-h-[400px] overflow-y-auto custom-scrollbar bg-black/20 rounded-2xl border border-white/5 p-2 space-y-2">
                    {history.map((item) => {
                      const isSelected = batchSelection.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            if (isSelected) {
                              setBatchSelection(batchSelection.filter(id => id !== item.id));
                            } else {
                              setBatchSelection([...batchSelection, item.id]);
                            }
                          }}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                            isSelected 
                              ? 'bg-emerald-500/20 border-emerald-500/50 border' 
                              : 'hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-white/5 flex-shrink-0">
                            <img src={item.image} className="w-full h-full object-cover" alt="Scan" referrerPolicy="no-referrer" />
                          </div>
                          <div className="text-left flex-1 min-w-0">
                            <p className="text-[10px] font-black text-zinc-500 uppercase truncate">
                              {(() => {
                                const d = new Date(item.timestamp);
                                return isNaN(d.getTime()) ? '---' : `${d.toLocaleDateString()} • ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
                              })()}
                            </p>
                            <p className="text-xs font-bold text-white truncate">
                              {item.results.length} {language === 'en' ? 'Fruits' : 'ผลไม้'}
                            </p>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-emerald-500" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Analysis Results */}
                <div className="lg:col-span-8">
                  {!batchAnalysis ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-white/5 rounded-3xl">
                      <Layers className="w-12 h-12 text-zinc-700 mb-4" />
                      <p className="text-zinc-500 font-bold">
                        {language === 'en' ? 'Select multiple scans to see batch insights' : 'เลือกการสแกนหลายรายการเพื่อดูข้อมูลเชิงลึกของชุด'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">{t('scannerAvgRipeness')}</p>
                          <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-black text-emerald-500">{batchAnalysis.avgScore}</span>
                            <span className="text-zinc-500 font-bold text-xs">/ 100</span>
                          </div>
                        </div>
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">{t('scannerTotalFruits')}</p>
                          <span className="text-3xl font-black text-blue-500">{batchAnalysis.totalFruits}</span>
                        </div>
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">{language === 'en' ? 'Common Types' : 'ประเภทที่พบบ่อย'}</p>
                          <div className="flex flex-wrap gap-1">
                            {batchAnalysis.commonFruits.map(fruit => (
                              <span key={fruit} className="px-2 py-1 bg-white/5 rounded-md text-[10px] font-bold text-zinc-400 capitalize">
                                {fruit}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
                        <div className="flex items-center gap-3 mb-6">
                          <Zap className="w-6 h-6 text-amber-500" />
                          <h3 className="text-xl font-bold">{t('scannerBatchInsights')}</h3>
                        </div>
                        
                        <div className={`p-6 rounded-2xl mb-8 ${
                          batchAnalysis.insight === 'excellent' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-500' :
                          batchAnalysis.insight === 'low' ? 'bg-rose-500/10 border border-rose-500/20 text-rose-500' :
                          'bg-blue-500/10 border border-blue-500/20 text-blue-500'
                        }`}>
                          <p className="font-bold">
                            {batchAnalysis.insight === 'excellent' ? t('scannerBatchInsightExcellent') :
                             batchAnalysis.insight === 'low' ? t('scannerBatchInsightLow') :
                             t('scannerBatchInsightMixed')}
                          </p>
                        </div>

                        <div className="h-[200px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={[
                              { name: 'Ripe', value: batchAnalysis.statusCounts.ripe, fill: colors.ripe },
                              { name: 'Unripe', value: batchAnalysis.statusCounts.unripe, fill: colors.unripe },
                              { name: 'Overripe', value: batchAnalysis.statusCounts.overripe, fill: colors.overripe },
                              { name: 'Damaged', value: batchAnalysis.statusCounts.damaged, fill: colors.damaged },
                            ]}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                              <XAxis dataKey="name" stroke="#52525b" fontSize={10} />
                              <YAxis stroke="#52525b" fontSize={10} />
                              <Tooltip 
                                contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                                itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                              />
                              <Bar dataKey="value" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {isComparisonMode && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-12 bg-blue-500/5 border border-blue-500/20 rounded-[2.5rem] p-8 backdrop-blur-xl"
            >
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
                <div>
                  <h2 className="text-2xl font-bold flex items-center gap-3 text-blue-500">
                    <Columns className="w-6 h-6" />
                    {language === 'en' ? 'Select Scans to Compare' : 'เลือกรายการที่ต้องการเปรียบเทียบ'}
                  </h2>
                  <p className="text-zinc-500 text-sm mt-1">
                    {language === 'en' ? 'Choose two different scan reports from your history to see a side-by-side analysis.' : 'เลือกรายงานการสแกนสองรายการจากประวัติของคุณเพื่อดูการวิเคราะห์แบบเปรียบเทียบ'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setShowHeatmap(!showHeatmap)}
                    className={`p-2 rounded-xl transition-all ${showHeatmap ? 'bg-blue-500/20 text-blue-500' : 'bg-zinc-800 text-zinc-500'}`}
                    title={showHeatmap ? 'Hide Heatmap' : 'Show Heatmap'}
                  >
                    {showHeatmap ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                  </button>
                  <button 
                    onClick={() => setCompareIds([null, null])}
                    className="px-4 py-2 text-xs font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
                  >
                    {t('trendsReset')}
                  </button>
                  <button 
                    onClick={() => setIsComparisonMode(false)}
                    className="p-2 bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {showHeatmap && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mb-8 p-8 bg-zinc-900/50 rounded-[2rem] border border-white/10 space-y-8 backdrop-blur-md"
                >
                  <div className="flex flex-col lg:flex-row gap-10">
                    {/* Left Side: Sliders */}
                    <div className="flex-1 space-y-6">
                      <div className="flex items-center gap-3 mb-2">
                        <Layers className="w-5 h-5 text-blue-400" />
                        <h3 className="text-sm font-bold text-zinc-300">Visualization Controls</h3>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Opacity */}
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Opacity</span>
                            <span className="text-xs font-mono text-blue-500 font-bold">{Math.round(heatmapOpacity * 100)}%</span>
                          </div>
                          <input 
                            type="range" 
                            min="0" 
                            max="1" 
                            step="0.05" 
                            value={heatmapOpacity}
                            onChange={(e) => setHeatmapOpacity(parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-blue-500"
                          />
                        </div>

                        {/* Blur */}
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Blur Intensity</span>
                            <span className="text-xs font-mono text-blue-500 font-bold">{heatmapBlur}px</span>
                          </div>
                          <input 
                            type="range" 
                            min="0" 
                            max="50" 
                            step="1" 
                            value={heatmapBlur}
                            onChange={(e) => setHeatmapBlur(parseInt(e.target.value))}
                            className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-blue-500"
                          />
                        </div>

                        {/* Radius */}
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Heat Radius</span>
                            <span className="text-xs font-mono text-blue-500 font-bold">{Math.round(heatmapRadius * 100)}%</span>
                          </div>
                          <input 
                            type="range" 
                            min="0.2" 
                            max="1.5" 
                            step="0.05" 
                            value={heatmapRadius}
                            onChange={(e) => setHeatmapRadius(parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-blue-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Right Side: Color Schemes */}
                    <div className="lg:w-1/3 space-y-4">
                      <div className="flex items-center gap-3">
                        <Palette className="w-5 h-5 text-purple-400" />
                        <h3 className="text-sm font-bold text-zinc-300">Color Scheme</h3>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {Object.entries(GRAD_CAM_SCHEMES).map(([id, scheme]) => (
                          <button
                            key={id}
                            onClick={() => setHeatmapScheme(id as any)}
                            className={`group relative p-2 rounded-xl border transition-all ${
                              heatmapScheme === id 
                                ? 'bg-white/10 border-blue-500/50 shadow-lg shadow-blue-500/10' 
                                : 'bg-white/5 border-transparent hover:bg-white/10'
                            }`}
                          >
                            <div className="flex h-2 w-full rounded-full overflow-hidden mb-2">
                              {scheme.colors.map((color, i) => (
                                <div key={`scheme-color-${id}-${i}`} className="flex-1" style={{ backgroundColor: color }} />
                              ))}
                            </div>
                            <span className={`text-[9px] font-black uppercase tracking-tighter truncate block ${
                              heatmapScheme === id ? 'text-blue-400' : 'text-zinc-500'
                            }`}>
                              {scheme.name}
                            </span>
                            {heatmapScheme === id && (
                              <motion.div 
                                layoutId="activeScheme"
                                className="absolute -inset-px border border-blue-500 rounded-xl pointer-events-none"
                              />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[0, 1].map((index) => {
                  const selectedItem = history.find(h => h.id === compareIds[index]);
                  return (
                    <div key={`compare-slot-${index}`} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                          {language === 'en' ? `Scan ${index + 1}` : `การสแกนที่ ${index + 1}`}
                        </span>
                        {selectedItem && (
                          <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            {language === 'en' ? 'Selected' : 'เลือกแล้ว'}
                          </span>
                        )}
                      </div>
                      
                      <div className="relative group">
                        <div className="max-h-[200px] overflow-y-auto custom-scrollbar bg-black/20 rounded-2xl border border-white/5 p-2 space-y-2">
                          {history.length === 0 ? (
                            <div className="py-8 text-center text-zinc-500 text-xs">
                              {t('trendsNoData')}
                            </div>
                          ) : (
                            history.map((item) => (
                              <button
                                key={`compare-slot-${index}-item-${item.id}`}
                                onClick={() => {
                                  const newIds = [...compareIds] as [string | null, string | null];
                                  newIds[index] = item.id;
                                  setCompareIds(newIds);
                                }}
                                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                                  compareIds[index] === item.id 
                                    ? 'bg-blue-500/20 border-blue-500/50 border' 
                                    : 'hover:bg-white/5 border border-transparent'
                                }`}
                              >
                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-white/5 flex-shrink-0">
                                  <img src={item.image} className="w-full h-full object-cover" alt="Scan" referrerPolicy="no-referrer" />
                                </div>
                                <div className="text-left flex-1 min-w-0">
                                  <p className="text-[10px] font-black text-zinc-500 uppercase truncate">
                                    {(() => {
                                      const d = new Date(item.timestamp);
                                      return isNaN(d.getTime()) ? '---' : `${d.toLocaleDateString()} • ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
                                    })()}
                                  </p>
                                  <p className="text-xs font-bold text-white truncate">
                                    {item.results.length} {language === 'en' ? 'Fruits Detected' : 'ผลไม้ที่ตรวจพบ'}
                                  </p>
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Large Preview with Heatmap */}
                      {selectedItem && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="relative aspect-square rounded-3xl overflow-hidden bg-black/40 border border-white/10 shadow-2xl"
                        >
                          <img 
                            src={selectedItem.image} 
                            className="w-full h-full object-cover" 
                            alt="Scan Preview" 
                            referrerPolicy="no-referrer"
                          />
                          
                          {showHeatmap && (
                            <svg 
                              className="absolute inset-0 w-full h-full pointer-events-none"
                              viewBox="0 0 1000 1000"
                              preserveAspectRatio="none"
                              style={{ opacity: heatmapOpacity }}
                            >
                              <defs>
                                <filter id={`gradcam-blur-${index}`} x="-50%" y="-50%" width="200%" height="200%">
                                  <feGaussianBlur stdDeviation={heatmapBlur} result="blur" />
                                  <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="gooey" />
                                  <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
                                </filter>
                                <radialGradient id={`gradcam-heat-${index}`} cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                                  {GRAD_CAM_SCHEMES[heatmapScheme].colors.map((color, i) => (
                                    <stop 
                                      key={`stop-${index}-${i}`} 
                                      offset={`${GRAD_CAM_SCHEMES[heatmapScheme].stops[i]}%`} 
                                      stopColor={color} 
                                      stopOpacity={0.9 - (i * 0.2)} 
                                    />
                                  ))}
                                  <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                                </radialGradient>
                              </defs>
                              {selectedItem.results.map((result, rIdx) => {
                                if (!result.box_2d) return null;
                                const [ymin, xmin, ymax, xmax] = result.box_2d;
                                const width = xmax - xmin;
                                const height = ymax - ymin;
                                const cx = xmin + width / 2;
                                const cy = ymin + height / 2;
                                const r = Math.max(width, height) * heatmapRadius;

                                return (
                                  <rect
                                    key={`heatmap-rect-${index}-${result.id || rIdx}`}
                                    x={cx - r}
                                    y={cy - r}
                                    width={r * 2}
                                    height={r * 2}
                                    fill={`url(#gradcam-heat-${index})`}
                                    filter={`url(#gradcam-blur-${index})`}
                                  />
                                );
                              })}
                            </svg>
                          )}
                          
                          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                            <div className="px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-lg border border-white/10">
                              <span className="text-[10px] font-black text-white uppercase tracking-widest">
                                {selectedItem.results.length} Objects
                              </span>
                            </div>
                            <div className="px-3 py-1.5 bg-emerald-500/20 backdrop-blur-md rounded-lg border border-emerald-500/20">
                              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">
                                {Math.round(selectedItem.results.reduce((acc, r) => acc + (r.confidence * 100), 0) / selectedItem.results.length)}% Confidence
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  );
                })}
              </div>

              {compareIds[0] && compareIds[1] && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-12 pt-12 border-t border-white/5"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* Comparison Chart */}
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold flex items-center gap-2">
                          {comparisonChartType === 'bar' ? <BarChart3 className="w-5 h-5 text-blue-500" /> : <TrendingUp className="w-5 h-5 text-blue-500" />}
                          {language === 'en' ? 'Ripeness Comparison' : 'การเปรียบเทียบความสุก'}
                        </h3>
                        <div className="flex bg-zinc-900 rounded-lg p-1 border border-white/5">
                          <button 
                            onClick={() => setComparisonChartType('bar')}
                            className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${comparisonChartType === 'bar' ? 'bg-blue-500 text-white' : 'text-zinc-500 hover:text-white'}`}
                          >
                            BAR
                          </button>
                          <button 
                            onClick={() => setComparisonChartType('line')}
                            className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${comparisonChartType === 'line' ? 'bg-blue-500 text-white' : 'text-zinc-500 hover:text-white'}`}
                          >
                            LINE
                          </button>
                          <button 
                            onClick={() => setComparisonChartType('trend')}
                            className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${comparisonChartType === 'trend' ? 'bg-blue-500 text-white' : 'text-zinc-500 hover:text-white'}`}
                          >
                            TREND
                          </button>
                        </div>
                      </div>
                      <div className="h-[300px] w-full bg-black/20 rounded-3xl p-6 border border-white/5">
                        <ResponsiveContainer width="100%" height="100%">
                          {(() => {
                            const item1 = history.find(h => h.id === compareIds[0]);
                            const item2 = history.find(h => h.id === compareIds[1]);
                            if (!item1 || !item2) return <div className="flex items-center justify-center h-full text-zinc-500">Select two scans</div>;

                            const getStats = (results: FruitDetection[]) => {
                              const total = results.length;
                              const ripe = results.filter(r => ['Ripe', 'Soft ripe', 'Firm ripe'].includes(r.status)).length;
                              const unripe = results.filter(r => ['Unripe', 'Slightly unripe'].includes(r.status)).length;
                              const overripe = results.filter(r => r.status === 'Overripe').length;
                              const damaged = results.filter(r => ['Damaged', 'Bruised'].includes(r.status)).length;
                              return {
                                ripe: Math.round((ripe / total) * 100) || 0,
                                unripe: Math.round((unripe / total) * 100) || 0,
                                overripe: Math.round((overripe / total) * 100) || 0,
                                damaged: Math.round((damaged / total) * 100) || 0,
                              };
                            };

                            const stats1 = getStats(item1.results);
                            const stats2 = getStats(item2.results);

                            const score1 = Math.round(item1.results.reduce((acc, r) => acc + (STATUS_SCORES[r.status] ?? 50), 0) / item1.results.length);
                            const score2 = Math.round(item2.results.reduce((acc, r) => acc + (STATUS_SCORES[r.status] ?? 50), 0) / item2.results.length);

                            if (comparisonChartType === 'trend') {
                              const trendData = [
                                { 
                                  date: new Date(item1.timestamp).toLocaleDateString(), 
                                  score1: score1,
                                  timestamp: new Date(item1.timestamp).getTime(),
                                  name: 'Scan 1'
                                },
                                { 
                                  date: new Date(item2.timestamp).toLocaleDateString(), 
                                  score2: score2,
                                  timestamp: new Date(item2.timestamp).getTime(),
                                  name: 'Scan 2'
                                }
                              ].sort((a, b) => a.timestamp - b.timestamp);

                              return (
                                <LineChart data={trendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                  <XAxis dataKey="date" stroke="#52525b" fontSize={10} />
                                  <YAxis stroke="#52525b" fontSize={10} domain={[0, 100]} />
                                  <Tooltip 
                                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                                    itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                                  />
                                  <Legend />
                                  <Line name="Scan 1" type="monotone" dataKey="score1" stroke="#3b82f6" strokeWidth={4} dot={{ r: 8, fill: '#3b82f6' }} activeDot={{ r: 10 }} connectNulls />
                                  <Line name="Scan 2" type="monotone" dataKey="score2" stroke="#10b981" strokeWidth={4} dot={{ r: 8, fill: '#10b981' }} activeDot={{ r: 10 }} connectNulls />
                                </LineChart>
                              );
                            }

                            const comparisonData = [
                              { name: 'Ripe', scan1: stats1.ripe, scan2: stats2.ripe },
                              { name: 'Unripe', scan1: stats1.unripe, scan2: stats2.unripe },
                              { name: 'Overripe', scan1: stats1.overripe, scan2: stats2.overripe },
                              { name: 'Damaged', scan1: stats1.damaged, scan2: stats2.damaged },
                            ];

                            if (comparisonChartType === 'bar') {
                              return (
                                <BarChart data={comparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                  <XAxis dataKey="name" stroke="#52525b" fontSize={10} />
                                  <YAxis stroke="#52525b" fontSize={10} unit="%" />
                                  <Tooltip 
                                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                                    itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                                  />
                                  <Legend />
                                  <Bar name="Scan 1" dataKey="scan1" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                  <Bar name="Scan 2" dataKey="scan2" fill="#10b981" radius={[4, 4, 0, 0]} />
                                </BarChart>
                              );
                            } else {
                              return (
                                <LineChart data={comparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                  <XAxis dataKey="name" stroke="#52525b" fontSize={10} />
                                  <YAxis stroke="#52525b" fontSize={10} unit="%" />
                                  <Tooltip 
                                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                                    itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                                  />
                                  <Legend />
                                  <Line name="Scan 1" type="monotone" dataKey="scan1" stroke="#3b82f6" strokeWidth={3} dot={{ r: 6 }} activeDot={{ r: 8 }} />
                                  <Line name="Scan 2" type="monotone" dataKey="scan2" stroke="#10b981" strokeWidth={3} dot={{ r: 6 }} activeDot={{ r: 8 }} />
                                </LineChart>
                              );
                            }
                          })()}
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Comparison Insights */}
                    <div className="space-y-6">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        <Zap className="w-5 h-5 text-amber-500" />
                        {language === 'en' ? 'Comparative Insights' : 'ข้อมูลเชิงลึกเปรียบเทียบ'}
                      </h3>
                      <div className="grid grid-cols-1 gap-4">
                        {(() => {
                          const item1 = history.find(h => h.id === compareIds[0]);
                          const item2 = history.find(h => h.id === compareIds[1]);
                          if (!item1 || !item2) return null;

                          const score1 = Math.round(item1.results.reduce((acc, r) => acc + (STATUS_SCORES[r.status] ?? 50), 0) / item1.results.length);
                          const score2 = Math.round(item2.results.reduce((acc, r) => acc + (STATUS_SCORES[r.status] ?? 50), 0) / item2.results.length);
                          const diff = score2 - score1;

                          return (
                            <>
                              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                                <p className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-4">
                                  {language === 'en' ? 'Quality Score Delta' : 'ส่วนต่างคะแนนคุณภาพ'}
                                </p>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-baseline gap-2">
                                    <span className={`text-4xl font-black ${diff >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                      {diff > 0 ? '+' : ''}{diff}
                                    </span>
                                    <span className="text-zinc-500 font-bold">Points</span>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-[10px] font-bold text-zinc-500 uppercase">{language === 'en' ? 'Scan 1' : 'การสแกน 1'}: {score1}</p>
                                    <p className="text-[10px] font-bold text-zinc-500 uppercase">{language === 'en' ? 'Scan 2' : 'การสแกน 2'}: {score2}</p>
                                  </div>
                                </div>
                              </div>

                              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                                <p className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-4">
                                  {language === 'en' ? 'Key Differences' : 'ความแตกต่างที่สำคัญ'}
                                </p>
                                <ul className="space-y-3">
                                  <li className="flex items-start gap-3 text-sm">
                                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5" />
                                    <span className="text-zinc-300">
                                      {language === 'en' 
                                        ? `Scan 2 has ${Math.abs(item2.results.length - item1.results.length)} ${item2.results.length > item1.results.length ? 'more' : 'fewer'} fruits detected than Scan 1.`
                                        : `การสแกน 2 มีผลไม้ที่ตรวจพบ ${item2.results.length > item1.results.length ? 'มากกว่า' : 'น้อยกว่า'} การสแกน 1 อยู่ ${Math.abs(item2.results.length - item1.results.length)} ผล`}
                                    </span>
                                  </li>
                                  <li className="flex items-start gap-3 text-sm">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5" />
                                    <span className="text-zinc-300">
                                      {diff > 0 
                                        ? (language === 'en' ? 'Scan 2 shows a higher overall quality score, indicating better ripeness uniformity.' : 'การสแกน 2 แสดงคะแนนคุณภาพโดยรวมที่สูงกว่า บ่งบอกถึงความสม่ำเสมอของความสุกที่ดีกว่า')
                                        : (language === 'en' ? 'Scan 1 shows a higher overall quality score compared to Scan 2.' : 'การสแกน 1 แสดงคะแนนคุณภาพโดยรวมที่สูงกว่าเมื่อเทียบกับการสแกน 2')}
                                    </span>
                                  </li>
                                </ul>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {!processedData ? (
          <div className="flex flex-col items-center justify-center py-20 bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-[3rem] text-center">
            <div className="w-20 h-20 bg-zinc-200 dark:bg-white/5 rounded-full flex items-center justify-center mb-6">
              <Activity className="w-10 h-10 text-zinc-400" />
            </div>
            <h2 className="text-2xl font-bold mb-2">{t('trendsNoData')}</h2>
            <p className="text-zinc-500 max-w-xs mx-auto">
              {t('trendsNoDataDesc')}
            </p>
          </div>
        ) : (
          <>
            {/* Trend Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-6 backdrop-blur-xl"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    processedData.trendSummary.status === 'improving' ? 'bg-emerald-500/20 text-emerald-500' :
                    processedData.trendSummary.status === 'declining' ? 'bg-red-500/20 text-red-500' :
                    'bg-blue-500/20 text-blue-500'
                  }`}>
                    {processedData.trendSummary.status === 'improving' ? <TrendingUp className="w-6 h-6" /> :
                     processedData.trendSummary.status === 'declining' ? <TrendingDown className="w-6 h-6" /> :
                     <Minus className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-zinc-500">
                      {t('trendsSummary')}
                    </h3>
                  </div>
                </div>
                <p className="text-lg font-bold leading-tight">
                  {processedData.trendSummary.message}
                </p>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-6 backdrop-blur-xl"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-500 flex items-center justify-center">
                    <Activity className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-zinc-500">
                      {t('trendsAvgQuality')}
                    </h3>
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-purple-500">{processedData.avgScore}</span>
                  <span className="text-zinc-500 font-bold">/ 100</span>
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-6 backdrop-blur-xl"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-500 flex items-center justify-center">
                    <Apple className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-zinc-500">
                      {t('trendsMostConsistent')}
                    </h3>
                  </div>
                </div>
                <p className="text-2xl font-black text-amber-500 capitalize">
                  {processedData.mostConsistentFruit}
                </p>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-6 backdrop-blur-xl"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                    <Zap className="w-6 h-6 fill-emerald-500" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-zinc-500">
                      {t('trendsConfidence')}
                    </h3>
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-emerald-500">{processedData.avgConfidence}%</span>
                  <span className="text-zinc-500 font-bold">Avg</span>
                </div>
              </motion.div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Ripeness Distribution - Stacked Bar Chart */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="lg:col-span-12 bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-[2.5rem] p-8 backdrop-blur-xl"
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500/10 rounded-2xl flex items-center justify-center">
                      <BarChart3 className="w-6 h-6 text-blue-500" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{t('trendsRipenessDistribution')}</h2>
                      <p className="text-xs text-zinc-500 font-medium uppercase tracking-widest">{t('trendsGranular')}</p>
                    </div>
                  </div>
                </div>

                <div className="h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={processedData.historicalTrends} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          stroke="#3f3f46" 
                          fontSize={10} 
                          tickFormatter={(value) => {
                            const date = new Date(value);
                            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                          }}
                        />
                        <YAxis stroke="#3f3f46" fontSize={10} unit="%" />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        {visibleCategories.includes('ripe') && <Bar dataKey="ripe" stackId="a" fill={colors.ripe} radius={[0, 0, 0, 0]} />}
                        {visibleCategories.includes('unripe') && <Bar dataKey="unripe" stackId="a" fill={colors.unripe} />}
                        {visibleCategories.includes('overripe') && <Bar dataKey="overripe" stackId="a" fill={colors.overripe} />}
                        {visibleCategories.includes('damaged') && <Bar dataKey="damaged" stackId="a" fill={colors.damaged} radius={[4, 4, 0, 0]} />}
                      </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
              {/* Ripeness Distribution - Pie Chart */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="lg:col-span-5 bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl transition-colors duration-300"
              >
                <div className="flex items-center gap-2 mb-8">
                  <PieChartIcon className="w-5 h-5 text-emerald-500" />
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{t('trendsDistribution')}</h2>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={processedData.distribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                        animationDuration={1500}
                        animationBegin={200}
                        animationEasing="ease-in-out"
                        onMouseEnter={(_, index) => {
                          const category = processedData.distribution[index].name.toLowerCase().replace(' ', '');
                          setHoveredCategory(category);
                        }}
                        onMouseLeave={() => setHoveredCategory(null)}
                      >
                        {processedData.distribution.map((entry, index) => {
                          const category = entry.name.toLowerCase().replace(' ', '');
                          const isHovered = hoveredCategory === category;
                          return (
                            <Cell 
                              key={`dist-${entry.name}-${index}`} 
                              fill={entry.color} 
                              stroke={isHovered ? '#fff' : 'none'}
                              strokeWidth={isHovered ? 2 : 0}
                              opacity={hoveredCategory && !isHovered ? 0.3 : 1}
                              style={{ transition: 'all 0.2s ease' }}
                            />
                          );
                        })}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend 
                        verticalAlign="bottom" 
                        height={36}
                        formatter={renderLegendText}
                        onMouseEnter={(o) => {
                          const category = String(o.value).toLowerCase().replace(' ', '');
                          setHoveredCategory(category);
                        }}
                        onMouseLeave={() => setHoveredCategory(null)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Historical Trends - Line Chart */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="lg:col-span-7 bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl transition-colors duration-300"
              >
                <div className="flex items-center gap-2 mb-8">
                  <Calendar className="w-5 h-5 text-blue-500" />
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{t('trendsTrend')}</h2>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart 
                      data={processedData.historicalTrends}
                      syncId="trends-sync"
                      onMouseMove={(state) => {
                        if (state && typeof state.activeTooltipIndex === 'number') {
                          setHoveredIndex(state.activeTooltipIndex);
                        }
                      }}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onClick={(state: any) => {
                        if (state && state.activePayload) {
                          setSelectedPoint({
                            type: 'trend',
                            data: state.activePayload[0].payload
                          });
                        }
                      }}
                    >
                      <defs>
                        <linearGradient id="colorRipe" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={colors.ripe} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={colors.ripe} stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorUnripe" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={colors.unripe} stopOpacity={0.2}/>
                          <stop offset="95%" stopColor={colors.unripe} stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorOverripe" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={colors.overripe} stopOpacity={0.2}/>
                          <stop offset="95%" stopColor={colors.overripe} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis 
                        dataKey="date" 
                        stroke="#52525b" 
                        fontSize={10} 
                        tickFormatter={(value) => value.split('-').slice(1).join('/')}
                      />
                      <YAxis stroke="#52525b" fontSize={10} />
                      <Tooltip 
                        content={<CustomTooltip />} 
                        cursor={{ stroke: '#52525b', strokeWidth: 1, strokeDasharray: '5 5' }}
                      />
                      <Legend 
                        formatter={renderLegendText}
                        onMouseEnter={(o) => setHoveredCategory(String(o.dataKey))}
                        onMouseLeave={() => setHoveredCategory(null)}
                      />
                      {visibleCategories.includes('ripe') && (
                        <Area 
                          type="monotone" 
                          dataKey="ripe" 
                          stroke={colors.ripe} 
                          strokeWidth={hoveredCategory === 'ripe' ? 5 : 3} 
                          fillOpacity={hoveredCategory && hoveredCategory !== 'ripe' ? 0.05 : 1} 
                          fill="url(#colorRipe)" 
                          animationDuration={1200}
                          animationBegin={400}
                          animationEasing="ease-in-out"
                          style={{ transition: 'all 0.3s ease' }}
                          activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }}
                        />
                      )}
                      {visibleCategories.includes('unripe') && (
                        <Area 
                          type="monotone" 
                          dataKey="unripe" 
                          stroke={colors.unripe} 
                          strokeWidth={hoveredCategory === 'unripe' ? 4 : 2} 
                          fillOpacity={hoveredCategory && hoveredCategory !== 'unripe' ? 0.05 : 1} 
                          fill="url(#colorUnripe)" 
                          animationDuration={1200}
                          animationBegin={500}
                          animationEasing="ease-in-out"
                          style={{ transition: 'all 0.3s ease' }}
                          activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }}
                        />
                      )}
                      {visibleCategories.includes('overripe') && (
                        <Area 
                          type="monotone" 
                          dataKey="overripe" 
                          stroke={colors.overripe} 
                          strokeWidth={hoveredCategory === 'overripe' ? 4 : 2} 
                          fillOpacity={hoveredCategory && hoveredCategory !== 'overripe' ? 0.05 : 1} 
                          fill="url(#colorOverripe)" 
                          animationDuration={1200}
                          animationBegin={600}
                          animationEasing="ease-in-out"
                          style={{ transition: 'all 0.3s ease' }}
                          activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }}
                        />
                      )}
                      <Brush 
                        dataKey="date" 
                        height={30} 
                        stroke="#27272a" 
                        fill="#09090b"
                        tickFormatter={(value) => value.split('-').slice(2).join('')}
                        travellerWidth={10}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* 7-Day Ripeness Trend - Scatter Chart */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="lg:col-span-12 bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-[2.5rem] p-8 backdrop-blur-xl transition-colors duration-300"
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-emerald-500" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                        {language === 'en' ? '7-Day Ripeness Trend' : 'แนวโน้มความสุกใน 7 วัน'}
                      </h2>
                      <p className="text-xs text-zinc-500 font-medium uppercase tracking-widest">
                        {language === 'en' ? 'Individual Scan Results' : 'ผลการสแกนรายชิ้น'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="h-[400px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis 
                        type="number" 
                        dataKey="timestamp" 
                        name="Time" 
                        domain={['auto', 'auto']}
                        stroke="#52525b"
                        fontSize={10}
                        tickFormatter={(unixTime) => new Date(unixTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      />
                      <YAxis 
                        type="number" 
                        dataKey="score" 
                        name="Ripeness Score" 
                        domain={[0, 100]}
                        stroke="#52525b"
                        fontSize={10}
                        unit="%"
                      />
                      <ZAxis type="number" dataKey="confidence" range={[50, 400]} name="Confidence" />
                      <Tooltip 
                        content={({ active, payload }: any) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white/95 dark:bg-zinc-900/95 border border-zinc-200 dark:border-white/10 p-3 rounded-xl shadow-2xl backdrop-blur-md min-w-[160px]">
                                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">
                                  {new Date(data.timestamp).toLocaleString()}
                                </p>
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between gap-4">
                                    <span className="text-xs font-bold text-zinc-400">{language === 'en' ? 'Fruit' : 'ผลไม้'}</span>
                                    <span className="text-xs font-black text-zinc-900 dark:text-white capitalize">{data.fruit}</span>
                                  </div>
                                  <div className="flex items-center justify-between gap-4">
                                    <span className="text-xs font-bold text-zinc-400">{language === 'en' ? 'Status' : 'สถานะ'}</span>
                                    <span className="text-xs font-black text-emerald-500">{data.status}</span>
                                  </div>
                                  <div className="flex items-center justify-between gap-4">
                                    <span className="text-xs font-bold text-zinc-400">{language === 'en' ? 'Score' : 'คะแนน'}</span>
                                    <span className="text-xs font-black text-zinc-900 dark:text-white">{data.score}%</span>
                                  </div>
                                  <div className="flex items-center justify-between gap-4">
                                    <span className="text-xs font-bold text-zinc-400">{language === 'en' ? 'Confidence' : 'ความมั่นใจ'}</span>
                                    <span className="text-xs font-black text-blue-500">{data.confidence}%</span>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend />
                      <Scatter 
                        name={language === 'en' ? 'Ripeness' : 'ความสุก'} 
                        data={processedData.ripenessTrendScatter} 
                        fill={colors.ripe}
                        fillOpacity={0.6}
                        stroke={colors.ripe}
                        strokeWidth={1}
                      />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Selection Detail Card */}
              <AnimatePresence>
                {selectedPoint && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="lg:col-span-12 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl p-8 backdrop-blur-xl relative overflow-hidden transition-colors duration-300"
                  >
                    <div className="absolute top-0 right-0 p-4">
                      <button 
                        onClick={() => setSelectedPoint(null)}
                        className="p-2 bg-zinc-900/5 dark:bg-white/5 hover:bg-zinc-900/10 dark:hover:bg-white/10 rounded-xl transition-colors"
                      >
                        <X className="w-5 h-5 text-zinc-900 dark:text-white" />
                      </button>
                    </div>
                    
                    <div className="flex flex-col lg:flex-row gap-8">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
                            <Zap className="w-6 h-6 text-emerald-500" />
                          </div>
                          <div>
                            <h3 className="text-2xl font-black text-zinc-900 dark:text-white">{t('trendsGranular')}</h3>
                            <p className="text-zinc-500 font-bold uppercase tracking-[0.2em] text-[10px]">
                              {selectedPoint.data.date}
                            </p>
                          </div>
                        </div>
                        <p className="text-zinc-600 dark:text-zinc-400 max-w-xl mb-8">
                          {t('trendsBreakdown')}
                        </p>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {Object.entries(selectedPoint.data).map(([key, value]: [string, any]) => {
                            if (key === 'date' || key === 'name') return null;
                            const icon = CATEGORY_ICONS[key] || '📊';
                            return (
                              <div key={key} className="bg-white/40 dark:bg-black/40 border border-zinc-200 dark:border-white/5 p-4 rounded-2xl transition-colors duration-300">
                                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-1">
                                  {key}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="text-lg">{icon}</span>
                                  <span className="text-xl font-black text-zinc-900 dark:text-white">
                                    {value}{['ripe', 'unripe', 'overripe', 'score'].includes(key) ? '%' : ''}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Scans for this date */}
                        <div className="mt-8">
                          <h4 className="text-sm font-black text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            {language === 'en' ? 'Scans for this period' : 'การสแกนในช่วงเวลานี้'}
                          </h4>
                          <div className="flex flex-wrap gap-3">
                            {history
                              .filter(item => {
                                if (!item.timestamp) return false;
                                const dateObj = new Date(item.timestamp);
                                if (isNaN(dateObj.getTime())) return false;
                                const itemDate = dateObj.toISOString().split('T')[0];
                                return itemDate === selectedPoint.data.date;
                              })
                              .map(item => (
                                <button
                                  key={item.id}
                                  onClick={() => setSelectedScanId(selectedScanId === item.id ? null : item.id)}
                                  className={`group relative w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                                    selectedScanId === item.id 
                                      ? 'border-emerald-500 scale-105 shadow-lg shadow-emerald-500/20' 
                                      : 'border-transparent hover:border-white/20'
                                  }`}
                                >
                                  <img src={item.image} className="w-full h-full object-cover" alt="Scan" referrerPolicy="no-referrer" />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Eye className="w-5 h-5 text-white" />
                                  </div>
                                </button>
                              ))}
                          </div>
                        </div>
                      </div>

                      {/* Scan Detail Preview */}
                      <AnimatePresence>
                        {selectedScanId && (
                          <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="w-full lg:w-[400px] space-y-4"
                          >
                            <div className="relative aspect-square rounded-3xl overflow-hidden bg-black/40 border border-white/10 shadow-2xl">
                              {(() => {
                                const scan = history.find(h => h.id === selectedScanId);
                                if (!scan) return null;
                                return (
                                  <>
                                    <img 
                                      src={scan.image} 
                                      className="w-full h-full object-cover" 
                                      alt="Scan Detail" 
                                      referrerPolicy="no-referrer"
                                    />
                                    
                                    {showHeatmap && (
                                      <svg 
                                        className="absolute inset-0 w-full h-full pointer-events-none"
                                        viewBox="0 0 1000 1000"
                                        preserveAspectRatio="none"
                                        style={{ opacity: heatmapOpacity }}
                                      >
                                        <defs>
                                          <filter id="gradcam-blur-detail" x="-50%" y="-50%" width="200%" height="200%">
                                            <feGaussianBlur stdDeviation="20" result="blur" />
                                            <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="gooey" />
                                            <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
                                          </filter>
                                          <radialGradient id="gradcam-heat-detail" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                                            {GRAD_CAM_SCHEMES[heatmapScheme].colors.map((color, i) => (
                                              <stop 
                                                key={`stop-detail-${i}`} 
                                                offset={`${GRAD_CAM_SCHEMES[heatmapScheme].stops[i]}%`} 
                                                stopColor={color} 
                                                stopOpacity={0.9 - (i * 0.2)} 
                                              />
                                            ))}
                                            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                                          </radialGradient>
                                        </defs>
                                        {scan.results.map((result, rIdx) => {
                                          if (!result.box_2d) return null;
                                          const [ymin, xmin, ymax, xmax] = result.box_2d;
                                          const width = xmax - xmin;
                                          const height = ymax - ymin;
                                          const cx = xmin + width / 2;
                                          const cy = ymin + height / 2;
                                          const r = Math.max(width, height) * 0.8;

                                          return (
                                            <rect
                                              key={`heatmap-rect-detail-${result.id || rIdx}`}
                                              x={cx - r}
                                              y={cy - r}
                                              width={r * 2}
                                              height={r * 2}
                                              fill="url(#gradcam-heat-detail)"
                                              filter="url(#gradcam-blur-detail)"
                                            />
                                          );
                                        })}
                                      </svg>
                                    )}
                                  </>
                                );
                              })()}
                            </div>

                            <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <button 
                                    onClick={() => setShowHeatmap(!showHeatmap)}
                                    className={`p-1.5 rounded-lg transition-all ${showHeatmap ? 'bg-blue-500/20 text-blue-500' : 'bg-zinc-800 text-zinc-500'}`}
                                  >
                                    {showHeatmap ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                  </button>
                                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Heatmap</span>
                                </div>
                                <select 
                                  value={heatmapScheme}
                                  onChange={(e) => setHeatmapScheme(e.target.value as any)}
                                  className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-[10px] font-bold text-zinc-300 focus:outline-none focus:border-blue-500 transition-colors"
                                >
                                  {Object.entries(GRAD_CAM_SCHEMES).map(([id, scheme]) => (
                                    <option key={id} value={id}>{scheme.name}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Opacity</span>
                                <input 
                                  type="range" 
                                  min="0" 
                                  max="1" 
                                  step="0.1" 
                                  value={heatmapOpacity}
                                  onChange={(e) => setHeatmapOpacity(parseFloat(e.target.value))}
                                  className="flex-1 accent-blue-500 h-1"
                                />
                              </div>
                            </div>

                            {/* Feedback Mechanism */}
                            <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-4">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                                  {language === 'en' ? 'Analysis Accuracy' : 'ความแม่นยำของการวิเคราะห์'}
                                </span>
                                {(() => {
                                  const scan = history.find(h => h.id === selectedScanId);
                                  if (!scan?.feedback) return null;
                                  return (
                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${scan.feedback === 'accurate' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-red-500/20 text-red-500'}`}>
                                      {scan.feedback === 'accurate' ? (language === 'en' ? 'Rated Accurate' : 'ประเมินว่าแม่นยำ') : (language === 'en' ? 'Rated Inaccurate' : 'ประเมินว่าไม่แม่นยำ')}
                                    </span>
                                  );
                                })()}
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => selectedScanId && updateFeedback(selectedScanId, 'accurate')}
                                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all ${
                                    history.find(h => h.id === selectedScanId)?.feedback === 'accurate'
                                      ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                                      : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'
                                  }`}
                                >
                                  <ThumbsUp className="w-4 h-4" />
                                  {language === 'en' ? 'Accurate' : 'แม่นยำ'}
                                </button>
                                <button
                                  onClick={() => selectedScanId && updateFeedback(selectedScanId, 'inaccurate')}
                                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all ${
                                    history.find(h => h.id === selectedScanId)?.feedback === 'inaccurate'
                                      ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
                                      : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'
                                  }`}
                                >
                                  <ThumbsDown className="w-4 h-4" />
                                  {language === 'en' ? 'Inaccurate' : 'ไม่แม่นยำ'}
                                </button>
                              </div>
                              <p className="text-[9px] text-zinc-500 italic text-center">
                                {language === 'en' ? 'Your feedback helps improve our AI models.' : 'ความคิดเห็นของคุณช่วยปรับปรุงโมเดล AI ของเรา'}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Ripe Fruit Trend - Line Chart */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="lg:col-span-12 bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl relative overflow-hidden group transition-colors duration-300"
              >
                <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-96 h-96 bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none group-hover:bg-emerald-500/10 transition-colors duration-700" />
                
                <div className="flex items-center justify-between mb-8 relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-500/10 rounded-2xl flex items-center justify-center">
                      <Apple className="w-6 h-6 text-emerald-500" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{t('trendsConsistency')}</h2>
                      <p className="text-xs text-zinc-500 font-medium uppercase tracking-widest">{t('trendsStability')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">{t('trendsAvg')}</div>
                      <div className="text-2xl font-black text-emerald-500">
                        {processedData.avgScore}%
                      </div>
                    </div>
                  </div>
                </div>

                <div className="h-[300px] w-full relative z-10">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={processedData.historicalTrends}>
                      <defs>
                        <filter id="line-glow" x="-20%" y="-20%" width="140%" height="140%">
                          <feGaussianBlur stdDeviation="4" result="blur" />
                          <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                      <XAxis 
                        dataKey="date" 
                        stroke="#3f3f46" 
                        fontSize={10} 
                        tickFormatter={(value) => {
                          const date = new Date(value);
                          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        }}
                        axisLine={false}
                        tickLine={false}
                        dy={10}
                      />
                      <YAxis 
                        stroke="#3f3f46" 
                        fontSize={10} 
                        axisLine={false}
                        tickLine={false}
                        dx={-10}
                        domain={[0, 100]}
                      />
                      <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2 }} />
                      <ReferenceLine 
                        y={50} 
                        stroke="#10b981" 
                        strokeDasharray="5 5" 
                        strokeOpacity={0.2}
                        label={{ position: 'right', value: `${t('trendsTarget')} 50%`, fill: '#10b981', fontSize: 10, opacity: 0.5 }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="ripe" 
                        stroke={colors.ripe} 
                        strokeWidth={4} 
                        dot={{ r: 4, fill: colors.ripe, strokeWidth: 2, stroke: '#0A0A0A' }}
                        activeDot={{ r: 8, fill: '#fff', strokeWidth: 0, filter: 'drop-shadow(0 0 8px #10b981)' }}
                        animationDuration={2000}
                        style={{ filter: 'url(#line-glow)' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Quality Score - Line Chart */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="lg:col-span-12 bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl transition-colors duration-300"
              >
                <div className="flex items-center gap-2 mb-8">
                  <TrendingUp className="w-5 h-5 text-purple-500" />
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{t('trendsQualityScore')}</h2>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart 
                      data={processedData.qualityScores}
                      syncId="trends-sync"
                      onMouseMove={(state) => {
                        if (state && typeof state.activeTooltipIndex === 'number') {
                          setHoveredIndex(state.activeTooltipIndex);
                        }
                      }}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onClick={(state: any) => {
                        if (state && state.activePayload) {
                          setSelectedPoint({
                            type: 'score',
                            data: state.activePayload[0].payload
                          });
                        }
                      }}
                    >
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis 
                        dataKey="date" 
                        stroke="#52525b" 
                        fontSize={10} 
                        tickFormatter={(value) => {
                          const date = new Date(value);
                          return date.toLocaleDateString('en-US', { weekday: 'short' });
                        }}
                      />
                      <YAxis stroke="#52525b" fontSize={12} domain={[0, 100]} />
                      <Tooltip 
                        cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2 }}
                        content={<CustomTooltip />}
                      />
                      <ReferenceLine y={85} label={{ position: 'right', value: t('trendsTarget'), fill: '#10b981', fontSize: 10, fontWeight: 900 }} stroke="#10b981" strokeDasharray="3 3" />
                      <Area 
                        type="monotone" 
                        dataKey="score" 
                        stroke="#8b5cf6" 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#colorScore)" 
                        animationDuration={1500}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Advanced Analytics Row */}
              <div className="lg:col-span-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Fruit Variety Distribution */}
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl"
                >
                  <div className="flex items-center gap-2 mb-8">
                    <PieChartIcon className="w-5 h-5 text-blue-500" />
                    <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{t('trendsVariety')}</h2>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={processedData.varietyData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                          animationDuration={1500}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {processedData.varietyData.map((entry, index) => (
                            <Cell key={`cell-${entry.name}-${index}`} fill={['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'][index % 5]} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>

                {/* Confidence Trend */}
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl"
                >
                  <div className="flex items-center gap-2 mb-8">
                    <Zap className="w-5 h-5 text-amber-500" />
                    <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{t('trendsConfidence')}</h2>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={processedData.detailedConfidenceData}>
                        <defs>
                          <linearGradient id="colorConfidence" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          stroke="#52525b" 
                          fontSize={10} 
                          tickFormatter={(value) => value.split(',')[0]}
                        />
                        <YAxis stroke="#52525b" fontSize={12} domain={[0, 100]} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area 
                          type="monotone" 
                          dataKey="confidence" 
                          stroke="#f59e0b" 
                          strokeWidth={3} 
                          fillOpacity={1} 
                          fill="url(#colorConfidence)" 
                          animationDuration={2000}
                        />
                        <Brush 
                          dataKey="date" 
                          height={30} 
                          stroke="#27272a" 
                          fill="#09090b"
                          tickFormatter={(value) => value.split(',')[0]}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
