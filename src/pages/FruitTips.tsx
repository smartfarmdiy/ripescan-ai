import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Info, CheckCircle2, AlertCircle, Clock, Thermometer, Droplets, X, Share2, Zap, Calendar, Heart, Leaf, Activity, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, query, onSnapshot, serverTimestamp, deleteDoc, doc, orderBy } from 'firebase/firestore';
import Toast, { ToastType } from '../components/Toast';

interface RipenessIndicator {
  label: string;
  value: string;
}

interface StorageTip {
  icon: string;
  label: string;
  value: string;
}

interface NutritionInfo {
  calories: string;
  vitamins: string[];
  benefits: string;
}

interface FruitTip {
  id: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  borderColor: string;
  accentColor: string;
  ripeness: RipenessIndicator[];
  storage: StorageTip[];
  season: string;
  peakMonths: number[];
  bestFor: string;
  nutrition: NutritionInfo;
  aiInsights: string;
}

interface CustomTip {
  id: string;
  userId: string;
  fruitName: string;
  category: string;
  ripeness: {
    color: string;
    texture: string;
    aroma: string;
  };
  storage: {
    temperature: string;
    humidity: string;
    shelfLife: string;
  };
  createdAt: any;
}

const ICON_MAP: Record<string, React.ElementType> = {
  Thermometer,
  Droplets,
  Clock,
  Calendar,
  Zap,
  Heart,
  Activity,
  Leaf
};

const CATEGORIES = ['All', 'Berries', 'Tropical', 'Citrus', 'Pome', 'Melons', 'Stone Fruit'];

export default function FruitTips() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [hoveredFruitId, setHoveredFruitId] = useState<string | null>(null);
  const [selectedFruitId, setSelectedFruitId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [fruits, setFruits] = useState<FruitTip[]>([]);
  const [customTips, setCustomTips] = useState<CustomTip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newTip, setNewTip] = useState({
    fruitName: '',
    category: 'Berries',
    ripeness: { color: '', texture: '', aroma: '' },
    storage: { temperature: '', humidity: '', shelfLife: '' }
  });

  const getCategoryLabel = (cat: string) => {
    const key = `cat${cat.split(' ').join('')}`;
    return t(key);
  };

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    const fetchFruits = async () => {
      try {
        const response = await fetch('/src/data/fruits.json');
        if (!response.ok) throw new Error('Failed to fetch fruit data');
        const data = await response.json();
        setFruits(data);
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.error('Error fetching fruit data:', error);
        }
        showToast('Failed to load fruit data. Please try again.', 'error');
      } finally {
        setIsLoading(false);
      }
    };

    fetchFruits();
  }, [showToast]);

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, 'custom_tips'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tips: CustomTip[] = [];
      snapshot.forEach((doc) => {
        tips.push({ id: doc.id, ...doc.data() } as CustomTip);
      });
      setCustomTips(tips);
    }, (error) => {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching custom tips:', error);
      }
      handleFirestoreError(error, OperationType.GET, 'custom_tips');
    });

    return () => unsubscribe();
  }, [user]);

  const handleAddTip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast(t('tipsSignInRequired'), 'error');
      return;
    }

    // Validation
    if (!newTip.fruitName.trim()) {
      showToast(t('tipsNameRequired'), 'error');
      return;
    }

    if (!newTip.category || newTip.category === 'All') {
      showToast(t('tipsCategoryRequired'), 'error');
      return;
    }

    const hasRipeness = newTip.ripeness.color.trim() || 
                        newTip.ripeness.texture.trim() || 
                        newTip.ripeness.aroma.trim();
    if (!hasRipeness) {
      showToast(t('tipsRipenessRequired'), 'error');
      return;
    }

    const hasStorage = newTip.storage.temperature.trim() || 
                       newTip.storage.humidity.trim() || 
                       newTip.storage.shelfLife.trim();
    if (!hasStorage) {
      showToast(t('tipsStorageRequired'), 'error');
      return;
    }

    setIsSubmitting(true);
    const path = 'custom_tips';
    try {
      await addDoc(collection(db, path), {
        userId: user.uid,
        fruitName: newTip.fruitName.trim(),
        category: newTip.category,
        ripeness: {
          color: newTip.ripeness.color.trim(),
          texture: newTip.ripeness.texture.trim(),
          aroma: newTip.ripeness.aroma.trim()
        },
        storage: {
          temperature: newTip.storage.temperature.trim(),
          humidity: newTip.storage.humidity.trim(),
          shelfLife: newTip.storage.shelfLife.trim()
        },
        createdAt: serverTimestamp()
      });
      showToast(t('tipsSuccess'), 'success');
      setShowAddModal(false);
      setNewTip({
        fruitName: '',
        category: 'Berries',
        ripeness: { color: '', texture: '', aroma: '' },
        storage: { temperature: '', humidity: '', shelfLife: '' }
      });
    } catch (error: any) {
      try {
        const errorData = JSON.parse(error.message);
        if (errorData.error.includes('offline')) {
          showToast(t('tipsNetworkError'), 'error');
        } else if (errorData.error.includes('permission-denied')) {
          showToast(t('profilePermissionDenied'), 'error');
        } else {
          showToast(t('tipsErrorSaving'), 'error');
        }
      } catch {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCustomTip = async (id: string) => {
    const path = `custom_tips/${id}`;
    try {
      await deleteDoc(doc(db, 'custom_tips', id));
      showToast(t('tipsDelete'), 'success');
    } catch (error: any) {
      try {
        const errorData = JSON.parse(error.message);
        if (errorData.error.includes('permission-denied')) {
          showToast(t('profilePermissionDenied'), 'error');
        } else {
          showToast(t('tipsErrorDeleting'), 'error');
        }
      } catch {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    }
  };

  const currentMonth = new Date().getMonth();

  const filteredFruits = useMemo(() => {
    return fruits.filter(fruit => {
      const matchesCategory = activeCategory === 'All' || fruit.category === activeCategory;
      const matchesSearch = fruit.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            fruit.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [fruits, activeCategory, searchQuery]);

  const filteredCustomTips = useMemo(() => {
    return customTips.filter(tip => {
      const matchesCategory = activeCategory === 'All' || tip.category === activeCategory;
      const matchesSearch = tip.fruitName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [customTips, activeCategory, searchQuery]);

  const selectedFruit = useMemo(() => fruits.find(f => f.id === selectedFruitId), [fruits, selectedFruitId]);

  const isInSeason = (fruit: FruitTip) => {
    return fruit.peakMonths?.includes(currentMonth);
  };

  const handleShare = async (e: React.MouseEvent, fruit: FruitTip) => {
    e.stopPropagation();
    const shareData = {
      title: `RipeScan Tip: ${fruit.name}`,
      text: `Check out these ripeness and storage tips for ${fruit.name} on RipeScan!`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback: Copy to clipboard
        const summary = `${fruit.name} Tips:\nRipeness: ${fruit.ripeness.map(r => `${r.label}: ${r.value}`).join(', ')}\nStorage: ${fruit.storage.map(s => `${s.label}: ${s.value}`).join(', ')}`;
        await navigator.clipboard.writeText(`${shareData.text}\n\n${summary}\n\n${shareData.url}`);
        showToast('Tip summary copied to clipboard!', 'success');
      }
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error sharing:', err);
      }
    }
  };

  const renderIcon = (icon: string, className?: string) => {
    if (icon.startsWith('http')) {
      return (
        <img 
          src={icon} 
          alt="Fruit Icon" 
          className={className || "w-full h-full object-contain"} 
          referrerPolicy="no-referrer"
        />
      );
    }
    return icon;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#0A0A0A] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
          <p className="text-zinc-500 font-medium animate-pulse">Loading fruit tips...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#0A0A0A] text-zinc-900 dark:text-white pt-32 pb-20 px-6 transition-colors duration-300">
      <div className="max-w-6xl mx-auto">
        <header className="mb-12 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-3 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-500 text-xs font-black uppercase tracking-widest mb-6"
          >
            <BookOpen className="w-4 h-4" />
            {t('tipsKnowledge')}
          </motion.div>
          <h1 className="text-5xl font-bold tracking-tight mb-6 text-zinc-900 dark:text-white">
            {t('tipsTitle')}
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-lg max-w-2xl mx-auto mb-10">
            {t('tipsSubtitle')}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
            {/* Search Bar */}
            <div className="w-full max-w-md relative">
              <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
                <Zap className="w-4 h-4 text-emerald-500" />
              </div>
              <input
                type="text"
                placeholder={t('tipsSearch')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-6 py-4 bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-5 flex items-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-6 py-4 bg-emerald-500 text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-95 transition-all shadow-lg shadow-emerald-500/20"
            >
              <Plus className="w-4 h-4" />
              {t('tipsAddCustom')}
            </button>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap justify-center gap-2 mb-12" role="group" aria-label="Filter fruits by category">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                aria-pressed={activeCategory === category}
                className={`px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all duration-300 border ${
                  activeCategory === category
                    ? 'bg-emerald-500 text-black border-emerald-500 shadow-lg shadow-emerald-500/20'
                    : 'bg-zinc-100 dark:bg-white/5 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-white/10 hover:bg-zinc-200 dark:hover:bg-white/10 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {getCategoryLabel(category)}
              </button>
            ))}
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <AnimatePresence mode="popLayout">
            {filteredCustomTips.length === 0 && filteredFruits.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="col-span-full py-20 text-center"
              >
                <div className="w-20 h-20 bg-zinc-100 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                  <AlertCircle className="w-10 h-10 text-zinc-400" />
                </div>
                <h3 className="text-xl font-bold mb-2">{t('tipsNoResults')}</h3>
                <p className="text-zinc-500">{t('tipsTryDifferentSearch')}</p>
              </motion.div>
            )}
            
            {/* Custom Tips Section */}
            {filteredCustomTips.map((tip) => (
              <motion.div
                key={`custom-${tip.id}`}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="group relative bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-[2.5rem] p-10 backdrop-blur-xl overflow-hidden transition-all duration-300"
              >
                <div className="absolute top-6 right-6 flex items-center gap-2">
                  <div className="px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full flex items-center gap-1.5">
                    <UserIcon className="w-3 h-3 text-blue-500" />
                    <span className="text-[8px] font-black text-blue-500 uppercase tracking-widest">{t('tipsCommunity')}</span>
                  </div>
                  {user?.uid === tip.userId && (
                    <button
                      onClick={() => handleDeleteCustomTip(tip.id)}
                      className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl text-rose-500 transition-all"
                      title={t('delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="relative z-10">
                  <div className="flex items-center gap-6 mb-10">
                    <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl flex items-center justify-center text-4xl shadow-2xl">
                      <Zap className="w-10 h-10 text-emerald-500" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold mb-1 text-zinc-900 dark:text-white">{tip.fruitName}</h2>
                      <p className="text-zinc-500 dark:text-zinc-400 text-xs font-black uppercase tracking-widest">{getCategoryLabel(tip.category)}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-8">
                    <section>
                      <h3 className="text-xs font-black uppercase tracking-widest text-emerald-500 mb-4 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        {t('tipsRipenessSigns')}
                      </h3>
                      <div className="space-y-3">
                        {tip.ripeness.color && (
                          <div className="flex gap-4">
                            <span className="text-zinc-500 dark:text-zinc-500 font-bold text-xs min-w-[80px]">{t('tipsColor')}</span>
                            <p className="text-zinc-700 dark:text-zinc-300 text-sm">{tip.ripeness.color}</p>
                          </div>
                        )}
                        {tip.ripeness.texture && (
                          <div className="flex gap-4">
                            <span className="text-zinc-500 dark:text-zinc-500 font-bold text-xs min-w-[80px]">{t('tipsTexture')}</span>
                            <p className="text-zinc-700 dark:text-zinc-300 text-sm">{tip.ripeness.texture}</p>
                          </div>
                        )}
                        {tip.ripeness.aroma && (
                          <div className="flex gap-4">
                            <span className="text-zinc-500 dark:text-zinc-500 font-bold text-xs min-w-[80px]">{t('tipsAroma')}</span>
                            <p className="text-zinc-700 dark:text-zinc-300 text-sm">{tip.ripeness.aroma}</p>
                          </div>
                        )}
                      </div>
                    </section>

                    <div className="h-px bg-zinc-200 dark:bg-white/5 w-full" />

                    <section>
                      <h3 className="text-xs font-black uppercase tracking-widest text-blue-500 mb-4 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        {t('tipsStorage')}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                        {tip.storage.temperature && (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-zinc-500">
                              <Thermometer className="w-3.5 h-3.5" />
                              <span className="text-[9px] font-black uppercase tracking-widest">{t('tipsTemp')}</span>
                            </div>
                            <p className="text-zinc-700 dark:text-zinc-300 text-xs font-medium">{tip.storage.temperature}</p>
                          </div>
                        )}
                        {tip.storage.humidity && (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-zinc-500">
                              <Droplets className="w-3.5 h-3.5" />
                              <span className="text-[9px] font-black uppercase tracking-widest">{t('tipsHumidity')}</span>
                            </div>
                            <p className="text-zinc-700 dark:text-zinc-300 text-xs font-medium">{tip.storage.humidity}</p>
                          </div>
                        )}
                        {tip.storage.shelfLife && (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-zinc-500">
                              <Clock className="w-3.5 h-3.5" />
                              <span className="text-[9px] font-black uppercase tracking-widest">{t('tipsShelfLife')}</span>
                            </div>
                            <p className="text-zinc-700 dark:text-zinc-300 text-xs font-medium">{tip.storage.shelfLife}</p>
                          </div>
                        )}
                      </div>
                    </section>
                  </div>
                </div>
              </motion.div>
            ))}

            {filteredFruits.map((fruit, index) => {
              const isHighlighted = hoveredFruitId === fruit.id;
              
              return (
                <motion.div
                  key={`fruit-${fruit.id}`}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ 
                    opacity: 1, 
                    scale: isHighlighted ? 1.02 : 1,
                  }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ 
                    type: "spring",
                    stiffness: 300,
                    damping: 20,
                  }}
                  onClick={() => setSelectedFruitId(fruit.id)}
                  role="button"
                  aria-haspopup="dialog"
                  aria-expanded={selectedFruitId === fruit.id}
                  aria-label={`View details for ${fruit.name}`}
                  className={`group relative bg-gradient-to-br ${fruit.color} border ${isHighlighted ? 'border-zinc-400 dark:border-white/40 ring-1 ring-zinc-200 dark:ring-white/10' : fruit.borderColor} rounded-[2.5rem] p-10 backdrop-blur-xl overflow-hidden transition-colors duration-300 cursor-pointer`}
                >
                {/* Decorative Icon Background */}
                <div 
                  className={`absolute -right-10 -top-10 text-[12rem] transition-all duration-700 ${isHighlighted ? 'opacity-10 scale-110 rotate-12' : 'opacity-5'}`}
                  aria-hidden="true"
                >
                  {renderIcon(fruit.icon, "w-48 h-48 object-contain")}
                </div>

                <div className="relative z-10">
                  {/* Season Badge */}
                  {fruit.peakMonths && isInSeason(fruit) && (
                    <div className="absolute top-8 right-8 z-10">
                      <div className="bg-emerald-500/20 backdrop-blur-md border border-emerald-500/30 px-3 py-1.5 rounded-full flex items-center gap-1.5">
                        <Leaf className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">
                          {t('tipsInSeason')}
                        </span>
                      </div>
                    </div>
                  )}
                  <div 
                    className="flex items-center gap-6 mb-10 cursor-pointer"
                    onMouseEnter={() => setHoveredFruitId(fruit.id)}
                    onMouseLeave={() => setHoveredFruitId(null)}
                  >
                    <div className={`w-20 h-20 bg-white/5 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-3xl flex items-center justify-center text-4xl shadow-2xl transition-transform duration-500 ${isHighlighted ? 'scale-110 rotate-3' : ''}`}>
                      {renderIcon(fruit.icon, "w-12 h-12 object-contain")}
                    </div>
                    <div>
                      <h2 className={`text-3xl font-bold mb-1 transition-colors duration-300 ${isHighlighted ? 'text-zinc-900 dark:text-white' : 'text-zinc-800 dark:text-zinc-100'}`}>{fruit.name}</h2>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 text-sm">
                          <Info className="w-4 h-4" />
                          {t('tipsRipenessSigns')}
                        </div>
                        <button
                          onClick={(e) => handleShare(e, fruit)}
                          className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors text-[10px] font-black uppercase tracking-widest"
                          title={t('share')}
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          {t('share')}
                        </button>
                      </div>
                    </div>
                  </div>

                <div className="grid grid-cols-1 gap-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-2">
                    <div className="p-4 bg-white/5 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl">
                      <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
                        <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest">{t('tipsSeason')}</span>
                      </div>
                      <p className="text-zinc-800 dark:text-zinc-200 text-xs font-medium">{fruit.season}</p>
                      <div className="flex flex-wrap gap-1 mt-3">
                        {[
                          t('monthJan'), t('monthFeb'), t('monthMar'), t('monthApr'),
                          t('monthMay'), t('monthJun'), t('monthJul'), t('monthAug'),
                          t('monthSep'), t('monthOct'), t('monthNov'), t('monthDec')
                        ].map((month, i) => (
                          <div 
                            key={`month-${fruit.id}-${i}`}
                            className={`text-[7px] font-black px-1 py-0.5 rounded transition-all ${
                              fruit.peakMonths?.includes(i) 
                                ? 'bg-emerald-500 text-black shadow-sm shadow-emerald-500/20' 
                                : 'bg-zinc-100 dark:bg-white/5 text-zinc-400 dark:text-zinc-600'
                            }`}
                          >
                            {month}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="p-4 bg-white/5 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl">
                      <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
                        <Heart className="w-3.5 h-3.5 text-rose-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest">{t('tipsNutrition')}</span>
                      </div>
                      <p className="text-zinc-800 dark:text-zinc-200 text-xs font-medium line-clamp-1">
                        {typeof fruit.nutrition === 'string' ? fruit.nutrition : `${fruit.nutrition.calories} - ${fruit.nutrition.benefits}`}
                      </p>
                    </div>
                  </div>

                  <section>
                    <h3 className={`text-xs font-black uppercase tracking-widest ${fruit.accentColor} mb-4 flex items-center gap-2`}>
                      <CheckCircle2 className="w-4 h-4" />
                      {t('tipsHowToPick')}
                    </h3>
                    <div className="space-y-4">
                      {fruit.ripeness.map((tip, i) => (
                        <div key={`ripeness-${fruit.id}-${i}`} className="flex gap-4">
                          <span className="text-zinc-500 dark:text-zinc-500 font-bold text-sm min-w-[60px]">{tip.label}</span>
                          <p className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed">{tip.value}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <div className="h-px bg-zinc-200 dark:bg-white/5 w-full" />

                  <section>
                    <h3 className={`text-xs font-black uppercase tracking-widest ${fruit.accentColor} mb-6 flex items-center gap-2`}>
                      <AlertCircle className="w-4 h-4" />
                      {t('tipsStorage')}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      {fruit.storage.map((item, i) => {
                        const Icon = ICON_MAP[item.icon] || Info;
                        return (
                          <div key={`storage-${fruit.id}-${i}`} className="space-y-2">
                            <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-500">
                              <Icon className="w-4 h-4" />
                              <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>
                            </div>
                            <p className="text-zinc-700 dark:text-zinc-300 text-xs font-medium leading-tight">{item.value}</p>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <div className="h-px bg-zinc-200 dark:bg-white/5 w-full" />

                  <section>
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3 flex items-center gap-2">
                      <Zap className="w-3 h-3 text-amber-500" />
                      {t('tipsAIInsights')}
                    </h4>
                    <p className="text-zinc-700 dark:text-zinc-300 text-xs leading-relaxed italic">
                      {fruit.aiInsights}
                    </p>
                  </section>
                </div>
              </div>
            </motion.div>
          );
        })}
        </AnimatePresence>
        </div>

        {/* Add Custom Tip Modal */}
        <AnimatePresence>
          {showAddModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowAddModal(false)}
                className="absolute inset-0 bg-black/80 backdrop-blur-md"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-2xl bg-white dark:bg-[#0A0A0A] border border-zinc-200 dark:border-white/10 rounded-[3rem] p-8 md:p-12 shadow-2xl overflow-hidden"
              >
                <button
                  onClick={() => setShowAddModal(false)}
                  className="absolute top-8 right-8 p-3 bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 border border-zinc-200 dark:border-white/10 rounded-2xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-all z-20"
                >
                  <X className="w-6 h-6" />
                </button>

                <div className="relative z-10">
                  <header className="mb-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-500 text-[10px] font-black uppercase tracking-widest mb-4">
                      <Plus className="w-3 h-3" />
                      {t('tipsNewCustom')}
                    </div>
                    <h2 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">{t('tipsAddInsight')}</h2>
                    <p className="text-zinc-500 dark:text-zinc-400 mt-2">{t('tipsShareKnowledge')}</p>
                  </header>

                  <form onSubmit={handleAddTip} className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">{t('tipsFruitName')}</label>
                        <input
                          type="text"
                          required
                          value={newTip.fruitName}
                          onChange={(e) => setNewTip({ ...newTip, fruitName: e.target.value })}
                          placeholder="e.g. Honeycrisp Apple"
                          className="w-full px-6 py-4 bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                        />
                      </div>
                      <div className="space-y-4">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">{t('category')}</label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {CATEGORIES.filter(c => c !== 'All').map(cat => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setNewTip({ ...newTip, category: cat })}
                              className={`px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                                newTip.category === cat
                                  ? 'bg-emerald-500 text-black border-emerald-500 shadow-lg shadow-emerald-500/20'
                                  : 'bg-zinc-100 dark:bg-white/5 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-white/10 hover:bg-zinc-200 dark:hover:bg-white/10'
                              }`}
                            >
                              {getCategoryLabel(cat)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                      <div className="space-y-8">
                        <h3 className="text-xs font-black uppercase tracking-widest text-emerald-500 flex items-center gap-2 pb-2 border-b border-emerald-500/10">
                          <CheckCircle2 className="w-4 h-4" />
                          {t('tipsRipenessSigns')}
                        </h3>
                        <div className="space-y-6">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-zinc-500 ml-1">
                              <Leaf className="w-3 h-3" />
                              <label className="text-[9px] font-black uppercase tracking-widest">{t('tipsColor')}</label>
                            </div>
                            <input
                              type="text"
                              value={newTip.ripeness.color}
                              onChange={(e) => setNewTip({ ...newTip, ripeness: { ...newTip.ripeness, color: e.target.value } })}
                              placeholder="e.g. Deep red with no green"
                              className="w-full px-5 py-4 bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-zinc-500 ml-1">
                              <Activity className="w-3 h-3" />
                              <label className="text-[9px] font-black uppercase tracking-widest">{t('tipsTexture')}</label>
                            </div>
                            <input
                              type="text"
                              value={newTip.ripeness.texture}
                              onChange={(e) => setNewTip({ ...newTip, ripeness: { ...newTip.ripeness, texture: e.target.value } })}
                              placeholder="e.g. Firm but gives slightly"
                              className="w-full px-5 py-4 bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-zinc-500 ml-1">
                              <Zap className="w-3 h-3" />
                              <label className="text-[9px] font-black uppercase tracking-widest">{t('tipsAroma')}</label>
                            </div>
                            <input
                              type="text"
                              value={newTip.ripeness.aroma}
                              onChange={(e) => setNewTip({ ...newTip, ripeness: { ...newTip.ripeness, aroma: e.target.value } })}
                              placeholder="e.g. Sweet and floral"
                              className="w-full px-5 py-4 bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8">
                        <h3 className="text-xs font-black uppercase tracking-widest text-blue-500 flex items-center gap-2 pb-2 border-b border-blue-500/10">
                          <AlertCircle className="w-4 h-4" />
                          {t('tipsStorage')}
                        </h3>
                        <div className="space-y-6">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-zinc-500 ml-1">
                              <Thermometer className="w-3 h-3" />
                              <label className="text-[9px] font-black uppercase tracking-widest">{t('tipsTemp')}</label>
                            </div>
                            <input
                              type="text"
                              value={newTip.storage.temperature}
                              onChange={(e) => setNewTip({ ...newTip, storage: { ...newTip.storage, temperature: e.target.value } })}
                              placeholder="e.g. Room temp or fridge"
                              className="w-full px-5 py-4 bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-zinc-500 ml-1">
                              <Droplets className="w-3 h-3" />
                              <label className="text-[9px] font-black uppercase tracking-widest">{t('tipsHumidity')}</label>
                            </div>
                            <input
                              type="text"
                              value={newTip.storage.humidity}
                              onChange={(e) => setNewTip({ ...newTip, storage: { ...newTip.storage, humidity: e.target.value } })}
                              placeholder="e.g. High humidity crisper"
                              className="w-full px-5 py-4 bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-zinc-500 ml-1">
                              <Clock className="w-3 h-3" />
                              <label className="text-[9px] font-black uppercase tracking-widest">{t('tipsShelfLife')}</label>
                            </div>
                            <input
                              type="text"
                              value={newTip.storage.shelfLife}
                              onChange={(e) => setNewTip({ ...newTip, storage: { ...newTip.storage, shelfLife: e.target.value } })}
                              placeholder="e.g. 1-2 weeks"
                              className="w-full px-5 py-4 bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-center pt-6">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-12 py-4 bg-emerald-500 text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-95 transition-all shadow-xl shadow-emerald-500/20 disabled:opacity-50"
                      >
                        {isSubmitting ? t('tipsSaving') : t('tipsPublish')}
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Fruit Detail Modal */}
        <AnimatePresence>
          {selectedFruit && (
            <div 
              className="fixed inset-0 z-[100] flex items-center justify-center p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-title"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedFruitId(null)}
                className="absolute inset-0 bg-black/80 backdrop-blur-md"
                aria-hidden="true"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className={`relative w-full max-w-2xl bg-gradient-to-br ${selectedFruit.color} border ${selectedFruit.borderColor} rounded-[3rem] p-8 md:p-12 shadow-2xl overflow-hidden`}
              >
                {/* Decorative Background Icon */}
                <div 
                  className="absolute -right-20 -top-20 text-[24rem] opacity-5 pointer-events-none"
                  aria-hidden="true"
                >
                  {renderIcon(selectedFruit.icon, "w-96 h-96 object-contain")}
                </div>

                <button
                  onClick={() => setSelectedFruitId(null)}
                  aria-label="Close modal"
                  className="absolute top-8 right-8 p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-zinc-400 hover:text-white transition-all z-20"
                >
                  <X className="w-6 h-6" />
                </button>

                <div className="relative z-10">
                  <div className="flex items-center gap-8 mb-12">
                    <div 
                      className="w-24 h-24 bg-white/5 border border-white/10 rounded-[2rem] flex items-center justify-center text-5xl shadow-2xl"
                      aria-hidden="true"
                    >
                      {renderIcon(selectedFruit.icon, "w-16 h-16 object-contain")}
                    </div>
                    <div>
                      <div className={`text-xs font-black uppercase tracking-[0.2em] ${selectedFruit.accentColor} mb-2 flex items-center justify-between`}>
                        <span>{selectedFruit.category}</span>
                        <button
                          onClick={(e) => handleShare(e, selectedFruit)}
                          className="flex items-center gap-2 px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-zinc-400 hover:text-white transition-all"
                          title="Share Tip"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span className="text-[10px] font-black uppercase tracking-widest">Share</span>
                        </button>
                      </div>
                      <h2 id="modal-title" className="text-5xl font-bold tracking-tight text-zinc-900 dark:text-white">{selectedFruit.name}</h2>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <section>
                      <h3 className={`text-sm font-black uppercase tracking-widest ${selectedFruit.accentColor} mb-6 flex items-center gap-2`}>
                        <CheckCircle2 className="w-5 h-5" />
                        {t('tipsRipenessSigns')}
                      </h3>
                      <div className="space-y-6">
                        {selectedFruit.ripeness.map((tip, i) => (
                          <div key={`ripeness-${selectedFruit.id}-${i}`} className="space-y-1">
                            <span className="text-zinc-500 font-black text-[10px] uppercase tracking-widest">{tip.label}</span>
                            <p className="text-zinc-800 dark:text-zinc-200 text-base leading-relaxed">{tip.value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="mt-10 pt-8 border-t border-zinc-200 dark:border-white/5 space-y-6">
                        <div>
                          <span className="text-zinc-500 font-black text-[10px] uppercase tracking-widest block mb-2">{t('tipsPeakMonths')}</span>
                          <p className="text-zinc-800 dark:text-zinc-200 text-sm italic mb-4">{selectedFruit.season}</p>
                          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                            {[
                              t('monthJan'), t('monthFeb'), t('monthMar'), t('monthApr'),
                              t('monthMay'), t('monthJun'), t('monthJul'), t('monthAug'),
                              t('monthSep'), t('monthOct'), t('monthNov'), t('monthDec')
                            ].map((month, i) => (
                              <div 
                                key={`modal-month-${selectedFruit.id}-${i}`}
                                className={`text-[9px] font-black py-2 rounded-xl text-center transition-all border ${
                                  selectedFruit.peakMonths?.includes(i) 
                                    ? 'bg-emerald-500 text-black border-emerald-500 shadow-lg shadow-emerald-500/20' 
                                    : 'bg-white/5 text-zinc-500 border-white/5'
                                }`}
                              >
                                {month}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <span className="text-zinc-500 font-black text-[10px] uppercase tracking-widest block mb-2">{t('tipsBestFor')}</span>
                          <p className="text-zinc-800 dark:text-zinc-200 text-sm">{selectedFruit.bestFor}</p>
                        </div>
                      </div>
                    </section>

                    <section className="space-y-10">
                      <div>
                        <h3 className={`text-sm font-black uppercase tracking-widest ${selectedFruit.accentColor} mb-6 flex items-center gap-2`}>
                          <AlertCircle className="w-5 h-5" />
                          {t('tipsStorage')}
                        </h3>
                        <div className="space-y-6">
                          {selectedFruit.storage.map((item, i) => {
                            const Icon = ICON_MAP[item.icon] || Info;
                            return (
                              <div key={`storage-${selectedFruit.id}-${i}`} className="flex items-start gap-4">
                                <div className="p-2 bg-white/5 rounded-lg" aria-hidden="true">
                                  <Icon className="w-4 h-4 text-zinc-400" />
                                </div>
                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{item.label}</span>
                                  <p className="text-zinc-700 dark:text-zinc-300 text-sm font-medium">{item.value}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="p-6 bg-white/5 rounded-3xl border border-zinc-200 dark:border-white/10">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3 flex items-center gap-2">
                          <Zap className="w-3 h-3 text-amber-500" />
                          {t('tipsAIInsights')}
                        </h4>
                        <p className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed italic mb-6">
                          {selectedFruit.aiInsights}
                        </p>

                        <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3 flex items-center gap-2">
                          <Info className="w-3 h-3 text-emerald-500" />
                          {t('tipsNutrition')}
                        </h4>
                        {typeof selectedFruit.nutrition === 'string' ? (
                          <p className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed">{selectedFruit.nutrition}</p>
                        ) : (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-zinc-500">Energy</span>
                              <span className="text-sm font-bold text-emerald-500">{selectedFruit.nutrition.calories}</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {selectedFruit.nutrition.vitamins.map((v, i) => (
                                <span key={`vitamin-${selectedFruit.id}-${v}-${i}`} className="px-2 py-0.5 bg-zinc-100 dark:bg-white/5 rounded text-[10px] text-zinc-600 dark:text-zinc-400">
                                  {v}
                                </span>
                              ))}
                            </div>
                            <p className="text-xs text-zinc-500 italic">{selectedFruit.nutrition.benefits}</p>
                          </div>
                        )}
                      </div>
                    </section>
                  </div>

                  <div className="mt-12 pt-8 border-t border-zinc-200 dark:border-white/5 flex justify-center">
                    <button
                      onClick={() => setSelectedFruitId(null)}
                      className={`px-10 py-4 bg-zinc-900 dark:bg-white text-white dark:text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-95 transition-all shadow-xl`}
                    >
                      {t('tipsGotIt')}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <footer className="mt-20 text-center">
          <div className="inline-flex items-center gap-2 px-6 py-3 bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-2xl text-zinc-500 text-sm transition-colors duration-300">
            <Info className="w-4 h-4 text-emerald-500" />
            Data provided by RipeScan Agricultural Research Team
          </div>
        </footer>
      </div>
      <AnimatePresence>
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
