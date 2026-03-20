import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  Camera, 
  Upload, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Check,
  Clock,
  AlertTriangle,
  XCircle,
  Info,
  ChevronRight,
  ChevronLeft,
  Scan,
  History,
  Settings,
  Apple,
  Zap,
  Columns,
  Square,
  Download,
  HelpCircle,
  FileText,
  BookOpen,
  Eye,
  EyeOff,
  ArrowRight,
  Sun,
  Moon,
  X,
  Plus,
  MapPin,
  Edit3,
  ThumbsUp,
  ThumbsDown,
  Activity,
  Undo2,
  Redo2,
  Trash2,
  Lock,
  WifiOff,
  ShieldAlert,
  Copy,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { detectFruitRipeness, FruitDetection, generateBatchSummary } from '../services/gemini';
import { useHistory, HistoryItem } from '../contexts/HistoryContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useSettings, CORE_FRUITS, ALL_FRUITS } from '../contexts/SettingsContext';
import ReactCrop, { Crop, PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import Toast, { ToastType } from '../components/Toast';

const FRUIT_TYPES = [
  { id: 'strawberry', name: 'Strawberry', icon: '🍓', color: 'bg-red-500' },
  { id: 'mango', name: 'Mango', icon: '🥭', color: 'bg-yellow-500' },
  { id: 'orange', name: 'Orange', icon: '🍊', color: 'bg-orange-500' },
  { id: 'melon', name: 'Melon', icon: '🍈', color: 'bg-green-400' },
  { id: 'apple', name: 'Apple', icon: '🍎', color: 'bg-red-600' },
  { id: 'banana', name: 'Banana', icon: '🍌', color: 'bg-yellow-400' },
  { id: 'grapes', name: 'Grapes', icon: '🍇', color: 'bg-purple-500' },
  { id: 'avocado', name: 'Avocado', icon: '🥑', color: 'bg-green-700' },
  { id: 'pineapple', name: 'Pineapple', icon: '🍍', color: 'bg-yellow-600' },
  { id: 'peach', name: 'Peach', icon: '🍑', color: 'bg-orange-400' },
  { id: 'pear', name: 'Pear', icon: '🍐', color: 'bg-green-500' },
  { id: 'lemon', name: 'Lemon', icon: '🍋', color: 'bg-yellow-300' },
  { id: 'lime', name: 'Lime', icon: '🍋', color: 'bg-lime-500' },
  { id: 'kiwi', name: 'Kiwi', icon: '🥝', color: 'bg-green-600' },
  { id: 'watermelon', name: 'Watermelon', icon: '🍉', color: 'bg-red-500' },
  { id: 'blueberry', name: 'Blueberry', icon: '🫐', color: 'bg-blue-600' },
  { id: 'raspberry', name: 'Raspberry', icon: '🍓', color: 'bg-rose-500' },
  { id: 'blackberry', name: 'Blackberry', icon: '🫐', color: 'bg-indigo-900' },
  { id: 'cherry', name: 'Cherry', icon: '🍒', color: 'bg-red-700' },
  { id: 'papaya', name: 'Papaya', icon: '🥭', color: 'bg-orange-500' },
  { id: 'dragonfruit', name: 'Dragon Fruit', icon: '🌵', color: 'bg-pink-500' },
  { id: 'passionfruit', name: 'Passion Fruit', icon: '🟣', color: 'bg-purple-700' },
  { id: 'lychee', name: 'Lychee', icon: '🔴', color: 'bg-red-400' },
  { id: 'durian', name: 'Durian', icon: 'https://img.icons8.com/color/96/durian.png', color: 'bg-[#A4C639]' },
];

const STATUS_EXPLANATIONS: Record<string, Record<string, string>> = {
  en: {
    'Ripe': 'Perfect for eating now.',
    'Firm ripe': 'Ready but firm, good for storage or transport.',
    'Soft ripe': 'Very ready, best for immediate consumption.',
    'Unripe': 'Needs more time to ripen.',
    'Slightly unripe': 'Almost ready, will be ripe soon.',
    'Overripe': 'Past its peak, may be mushy.',
    'Damaged': 'Shows signs of physical harm or decay.',
    'Bruised': 'Has soft spots from impact.',
    'Manual': 'User-added annotation with custom notes.'
  },
  th: {
    'Ripe': 'สุกพอดี ทานได้ทันที',
    'Firm ripe': 'สุกแต่ยังแข็ง เหมาะสำหรับการเก็บรักษาหรือขนส่ง',
    'Soft ripe': 'สุกมาก ควรทานทันที',
    'Unripe': 'ยังไม่สุก ต้องรออีกสักพัก',
    'Slightly unripe': 'เกือบสุกแล้ว อีกไม่นานจะทานได้',
    'Overripe': 'สุกเกินไป อาจจะเริ่มนิ่มหรือเละ',
    'Damaged': 'มีร่องรอยความเสียหายหรือการเน่าเสีย',
    'Bruised': 'มีรอยช้ำจากการกระแทก',
    'Manual': 'บันทึกเพิ่มเติมโดยผู้ใช้'
  }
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
    colors: ['#0000ff', '#00ffff', '#ffffff', '#ffff00', '#ff0000'],
    stops: [0, 25, 50, 75, 100]
  }
};

import { useOnboarding } from '../contexts/OnboardingContext';
import { OnboardingTour } from '../components/OnboardingTour';

export default function Scanner() {
  const { language, setLanguage, t: translate } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { detectedFruits, setDetectedFruits } = useSettings();
  const { startTour } = useOnboarding();
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    setToast({ message, type });
  }, []);

  const [showRipenessGuide, setShowRipenessGuide] = useState(false);

  const t = useMemo(() => ({
    title: translate('scannerTitle'),
    subtitle: translate('scannerSubtitle'),
    upload: translate('scannerUpload'),
    camera: translate('scannerCamera'),
    compare: translate('scannerCompare'),
    masks: translate('scannerMasks'),
    history: translate('scannerHistory'),
    analyze: translate('scannerAnalyze'),
    analyzing: translate('scannerAnalyzing'),
    report: translate('scannerReport'),
    detected: translate('scannerDetected'),
    qualityScore: translate('scannerQualityScore'),
    distribution: translate('scannerDistribution'),
    realtimeGrade: translate('scannerRealtimeGrade'),
    confidence: translate('scannerConfidence'),
    explanation: translate('scannerExplanation'),
    properties: translate('scannerProperties'),
    recommendation: translate('scannerRecommendation'),
    learnMore: translate('scannerLearnMore'),
    close: translate('scannerClose'),
    clearHistory: translate('scannerClearHistory'),
    noHistory: translate('scannerNoHistory'),
    addAnnotation: translate('scannerAddAnnotation'),
    fruitType: translate('scannerFruitType'),
    notes: translate('scannerNotes'),
    saveNote: translate('scannerSaveNote'),
    cancel: translate('scannerCancel'),
    tryAgain: translate('scannerTryAgain'),
    error: translate('scannerError'),
    noData: translate('scannerNoData'),
    export: translate('scannerExport'),
    gradCAM: translate('scannerGradCAM'),
    gradCAMOpacity: translate('scannerGradCAMOpacity'),
    historyStored: translate('scannerHistoryStored'),
    surface: translate('scannerSurface'),
    color: translate('scannerColor'),
    smooth: translate('scannerSmooth'),
    irregular: translate('scannerIrregular'),
    greenish: translate('scannerGreenish'),
    vibrant: translate('scannerVibrant'),
    ready: translate('scannerReady'),
    monitor: translate('scannerMonitor'),
    ripe: translate('scannerRipe'),
    unripe: translate('scannerUnripe'),
    overripe: translate('scannerOverripe'),
    damaged: translate('scannerDamaged'),
    analyzeBatch: translate('scannerAnalyzeBatch'),
    batchSummary: translate('scannerBatchSummary'),
    avgRipeness: translate('scannerAvgRipeness'),
    fruitComparison: translate('scannerFruitComparison'),
    batchInsights: translate('scannerBatchInsights'),
    totalFruits: translate('scannerTotalFruits'),
    singleView: translate('scannerSingleView'),
    select: translate('scannerSelect'),
    selected: translate('scannerSelected'),
    insightExcellent: translate('scannerBatchInsightExcellent'),
    insightMixed: translate('scannerBatchInsightMixed'),
    insightLow: translate('scannerBatchInsightLow'),
    errorInvalidFormat: translate('scannerErrorInvalidFormat'),
    errorInvalidFormatTitle: translate('scannerErrorInvalidFormatTitle'),
    errorInvalidFormatSugg: translate('scannerErrorInvalidFormatSugg'),
    errorTooLarge: translate('scannerErrorTooLarge'),
    errorTooLargeTitle: translate('scannerErrorTooLargeTitle'),
    errorTooLargeSugg: translate('scannerErrorTooLargeSugg'),
    errorNoFruit: translate('scannerErrorNoFruit'),
    errorNoFruitTitle: translate('scannerErrorNoFruitTitle'),
    errorNoFruitSugg: translate('scannerErrorNoFruitSugg'),
    errorAPI: translate('scannerErrorAPI'),
    errorAPITitle: translate('scannerErrorAPITitle'),
    errorAPISugg: translate('scannerErrorAPISugg'),
    errorTimeout: translate('scannerErrorTimeout'),
    errorTimeoutTitle: translate('scannerErrorTimeoutTitle'),
    errorTimeoutSugg: translate('scannerErrorTimeoutSugg'),
    errorSafety: translate('scannerErrorSafety'),
    errorSafetyTitle: translate('scannerErrorSafetyTitle'),
    errorSafetySugg: translate('scannerErrorSafetySugg'),
    errorQuota: translate('scannerErrorQuota'),
    errorQuotaTitle: translate('scannerErrorQuotaTitle'),
    errorQuotaSugg: translate('scannerErrorQuotaSugg'),
    errorNetwork: translate('scannerErrorNetwork'),
    errorNetworkTitle: translate('scannerErrorNetworkTitle'),
    errorNetworkSugg: translate('scannerErrorNetworkSugg'),
    errorImage: translate('scannerErrorImage'),
    errorImageTitle: translate('scannerErrorImageTitle'),
    errorImageSugg: translate('scannerErrorImageSugg'),
    errorAuth: translate('scannerErrorAuth'),
    errorAuthTitle: translate('scannerErrorAuthTitle'),
    errorAuthSugg: translate('scannerErrorAuthSugg'),
    errorModel: translate('scannerErrorModel'),
    errorModelTitle: translate('scannerErrorModelTitle'),
    errorModelSugg: translate('scannerErrorModelSugg'),
    errorCameraPermission: translate('scannerErrorCameraPermission'),
    errorCameraPermissionTitle: translate('scannerErrorCameraPermissionTitle'),
    errorCameraPermissionSugg: translate('scannerErrorCameraPermissionSugg'),
    errorCameraGeneral: translate('scannerErrorCameraGeneral'),
    errorCameraGeneralTitle: translate('scannerErrorCameraGeneralTitle'),
    errorCameraGeneralSugg: translate('scannerErrorCameraGeneralSugg'),
    errorGeoPermission: translate('scannerErrorGeoPermission'),
    errorGeoPermissionTitle: translate('scannerErrorGeoPermissionTitle'),
    errorGeoPermissionSugg: translate('scannerErrorGeoPermissionSugg'),
    errorGeoUnavailable: translate('scannerErrorGeoUnavailable'),
    errorGeoUnavailableTitle: translate('scannerErrorGeoUnavailableTitle'),
    errorGeoUnavailableSugg: translate('scannerErrorGeoUnavailableSugg'),
    errorGeoTimeout: translate('scannerErrorGeoTimeout'),
    errorGeoTimeoutTitle: translate('scannerErrorGeoTimeoutTitle'),
    errorGeoTimeoutSugg: translate('scannerErrorGeoTimeoutSugg'),
    errorFileRead: translate('scannerErrorFileRead'),
    errorFileReadTitle: translate('scannerErrorFileReadTitle'),
    errorFileReadSugg: translate('scannerErrorFileReadSugg'),
    cropTitle: language === 'en' ? 'Crop Image' : 'ครอบตัดรูปภาพ',
    cropSubtitle: language === 'en' ? 'Select the area with fruit for better analysis' : 'เลือกพื้นที่ที่มีผลไม้เพื่อการวิเคราะห์ที่แม่นยำยิ่งขึ้น',
    cropConfirm: language === 'en' ? 'Analyze Selected Area' : 'วิเคราะห์พื้นที่ที่เลือก',
    cropCancel: language === 'en' ? 'Cancel' : 'ยกเลิก',
    cropReset: language === 'en' ? 'Reset Crop' : 'รีเซ็ตการครอบตัด'
  }), [translate, language]);

  const getErrorDetails = useCallback((code: string | null) => {
    if (!code) return null;
    
    switch (code) {
      case 'ERR_AUTH':
        return { title: t.errorAuthTitle, message: t.errorAuth, sugg: t.errorAuthSugg, icon: Lock };
      case 'ERR_NETWORK':
        return { title: t.errorNetworkTitle, message: t.errorNetwork, sugg: t.errorNetworkSugg, icon: WifiOff };
      case 'ERR_QUOTA':
        return { title: t.errorQuotaTitle, message: t.errorQuota, sugg: t.errorQuotaSugg, icon: Clock };
      case 'ERR_SAFETY':
        return { title: t.errorSafetyTitle, message: t.errorSafety, sugg: t.errorSafetySugg, icon: ShieldAlert };
      case 'ERR_TIMEOUT':
        return { title: t.errorTimeoutTitle, message: t.errorTimeout, sugg: t.errorTimeoutSugg, icon: Clock };
      case 'ERR_IMAGE':
        return { title: t.errorImageTitle, message: t.errorImage, sugg: t.errorImageSugg, icon: AlertCircle };
      case 'ERR_MODEL':
        return { title: t.errorModelTitle, message: t.errorModel, sugg: t.errorModelSugg, icon: AlertCircle };
      case 'ERR_NO_FRUIT':
        return { title: t.errorNoFruitTitle, message: t.errorNoFruit, sugg: t.errorNoFruitSugg, icon: Info };
      case 'ERR_INVALID_FORMAT':
        return { title: t.errorInvalidFormatTitle, message: t.errorInvalidFormat, sugg: t.errorInvalidFormatSugg, icon: AlertCircle };
      case 'ERR_TOO_LARGE':
        return { title: t.errorTooLargeTitle, message: t.errorTooLarge, sugg: t.errorTooLargeSugg, icon: AlertCircle };
      case 'ERR_FILE_READ':
        return { title: t.errorFileReadTitle, message: t.errorFileRead, sugg: t.errorFileReadSugg, icon: AlertCircle };
      case 'ERR_CAMERA_PERMISSION':
        return { title: t.errorCameraPermissionTitle, message: t.errorCameraPermission, sugg: t.errorCameraPermissionSugg, icon: Lock };
      case 'ERR_CAMERA_GENERAL':
        return { title: t.errorCameraGeneralTitle, message: t.errorCameraGeneral, sugg: t.errorCameraGeneralSugg, icon: AlertCircle };
      case 'ERR_GEO_PERMISSION':
        return { title: t.errorGeoPermissionTitle, message: t.errorGeoPermission, sugg: t.errorGeoPermissionSugg, icon: Lock };
      case 'ERR_GEO_UNAVAILABLE':
        return { title: t.errorGeoUnavailableTitle, message: t.errorGeoUnavailable, sugg: t.errorGeoUnavailableSugg, icon: AlertCircle };
      case 'ERR_GEO_TIMEOUT':
        return { title: t.errorGeoTimeoutTitle, message: t.errorGeoTimeout, sugg: t.errorGeoTimeoutSugg, icon: Clock };
      case 'ERR_API':
        return { title: t.errorAPITitle, message: t.errorAPI, sugg: t.errorAPISugg, icon: AlertCircle };
      default:
        return { title: t.error, message: code, sugg: null, icon: AlertCircle };
    }
  }, [t]);

  const [images, setImages] = useState<(string | null)[]>([null, null]);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean[]>([false, false]);
  const [errors, setErrors] = useState<(string | null)[]>([null, null]);
  const [results, setResults] = useState<FruitDetection[][]>([[], []]);
  const [hoveredIdx, setHoveredIdx] = useState<{ imgIdx: number, itemIdx: number } | null>(null);
  const [selectedFruit, setSelectedFruit] = useState<FruitDetection | null>(null);
  const [showQuickView, setShowQuickView] = useState(true);
  const [expandedIdxs, setExpandedIdxs] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<'upload' | 'camera'>('upload');
  const [isComparisonMode, setIsComparisonMode] = useState(false);
  const [showMasks, setShowMasks] = useState(true);
  const [maskOpacity, setMaskOpacity] = useState(0.4);
  const [showGradCAM, setShowGradCAM] = useState(false);
  const [gradCAMOpacity, setGradCAMOpacity] = useState(0.5);
  const [gradCAMSchemes, setGradCAMSchemes] = useState<(keyof typeof GRAD_CAM_SCHEMES)[]>(['classic']);
  const [analysisQueue, setAnalysisQueue] = useState<{ image: string, slotIdx: number }[]>([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const [resultsSort, setResultsSort] = useState<'confidence' | 'fruit' | 'status'>('confidence');
  const [resultsFilter, setResultsFilter] = useState<string>('all');
  const [resultsGrouping, setResultsGrouping] = useState<'none' | 'fruit' | 'status'>('none');
  const [lastScanIds, setLastScanIds] = useState<(string | null)[]>([null, null]);

  // Cropping State
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const [activeCropSlot, setActiveCropSlot] = useState<number>(0);
  const imgRef = useRef<HTMLImageElement>(null);

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    const initialCrop = centerCrop(
      makeAspectCrop(
        {
          unit: '%',
          width: 90,
        },
        1,
        width,
        height
      ),
      width,
      height
    );
    setCrop(initialCrop);
  };

  const getCroppedImg = useCallback(async () => {
    if (!imgRef.current || !completedCrop) return null;

    const canvas = document.createElement('canvas');
    const scaleX = imgRef.current.naturalWidth / imgRef.current.width;
    const scaleY = imgRef.current.naturalHeight / imgRef.current.height;
    const ctx = canvas.getContext('2d');

    if (!ctx) return null;

    const pixelRatio = window.devicePixelRatio;
    canvas.width = completedCrop.width * pixelRatio * scaleX;
    canvas.height = completedCrop.height * pixelRatio * scaleY;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(
      imgRef.current,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY
    );

    return canvas.toDataURL('image/jpeg');
  }, [completedCrop]);

  const handleCropComplete = async () => {
    const croppedDataUrl = await getCroppedImg();
    if (croppedDataUrl) {
      const newImages = [...images];
      newImages[activeCropSlot] = croppedDataUrl;
      setImages(newImages);
      enqueueAnalysis(croppedDataUrl, activeCropSlot);
      setImageToCrop(null);
      setCompletedCrop(null);
    }
  };

  const toggleScheme = (scheme: keyof typeof GRAD_CAM_SCHEMES) => {
    setGradCAMSchemes(prev => 
      prev.includes(scheme) 
        ? (prev.length > 1 ? prev.filter(s => s !== scheme) : prev) 
        : [...prev, scheme]
    );
  };
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<string>('all');
  const [historySort, setHistorySort] = useState<'newest' | 'oldest' | 'count'>('newest');
  const [batchSelection, setBatchSelection] = useState<string[]>([]);
  const [feedbackStatus, setFeedbackStatus] = useState<Record<number, 'accurate' | 'inaccurate' | null>>({});
  const [activeCameraSlot, setActiveCameraSlot] = useState<number>(0);
  const [isDrawMode, setIsDrawMode] = useState(false);
  const [drawTool, setDrawTool] = useState<'box' | 'polygon'>('box');
  const [drawingBox, setDrawingBox] = useState<{ start: { x: number, y: number }, end: { x: number, y: number } } | null>(null);
  const [drawingPolygon, setDrawingPolygon] = useState<{ x: number, y: number }[]>([]);

  const [resultsHistory, setResultsHistory] = useState<FruitDetection[][][]>([[[], []]]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const pushToHistory = useCallback((newResults: FruitDetection[][]) => {
    setResultsHistory(prev => {
      const next = prev.slice(0, historyIndex + 1);
      next.push(newResults);
      // Limit history to 20 steps
      if (next.length > 20) next.shift();
      return next;
    });
    setHistoryIndex(prev => Math.min(prev + 1, 19));
    setResults(newResults);
  }, [historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevResults = resultsHistory[historyIndex - 1];
      setResults(prevResults);
      setHistoryIndex(historyIndex - 1);
      showToast(language === 'en' ? 'Action undone' : 'เลิกทำแล้ว', 'info');
    } else if (isDrawMode && drawingPolygon.length > 0) {
      setDrawingPolygon(prev => prev.slice(0, -1));
      showToast(language === 'en' ? 'Last point removed' : 'ลบจุดล่าสุดแล้ว', 'info');
    }
  }, [historyIndex, resultsHistory, isDrawMode, drawingPolygon.length, language, showToast]);

  const redo = useCallback(() => {
    if (historyIndex < resultsHistory.length - 1) {
      const nextResults = resultsHistory[historyIndex + 1];
      setResults(nextResults);
      setHistoryIndex(historyIndex + 1);
      showToast(language === 'en' ? 'Action redone' : 'ทำซ้ำแล้ว', 'info');
    }
  }, [historyIndex, resultsHistory, language, showToast]);

  const deleteAnnotation = useCallback((slotIdx: number, itemId: string) => {
    const next = [...results];
    next[slotIdx] = next[slotIdx].filter((item) => item.id !== itemId);
    pushToHistory(next);
    showToast(language === 'en' ? 'Annotation removed' : 'ลบการบันทึกแล้ว', 'info');
  }, [results, pushToHistory, language, showToast]);

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);
  const [showAnnotationModal, setShowAnnotationModal] = useState<{ slotIdx: number, box?: [number, number, number, number], mask?: [number, number][] } | null>(null);
  const [newAnnotation, setNewAnnotation] = useState({ fruit: 'Apple', note: '' });
  const [snapGuides, setSnapGuides] = useState<{ x: number | null, y: number | null }>({ x: null, y: null });
  const [mousePos, setMousePos] = useState<{ x: number, y: number, snappedBoxIdx: number | null } | null>(null);
  const [batchSummary, setBatchSummary] = useState<{
    avgScore: number;
    totalFruits: number;
    comparison: { fruit: string, count1: number, count2: number }[];
    insights: string;
  } | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const containerRefs = useRef<(HTMLDivElement | null)[]>([null, null]);
  const isMounted = useRef(true);
  const { history, addToHistory, removeFromHistory, clearHistory, updateFeedback } = useHistory();

  const SNAP_THRESHOLD = 25; // Normalized units (0-1000)

  const getSnappedPoint = (x: number, y: number, slotIdx: number) => {
    let snappedX = x;
    let snappedY = y;
    let guideX: number | null = null;
    let guideY: number | null = null;
    let snappedBoxIdx: number | null = null;

    let minVertexDist = SNAP_THRESHOLD;
    let minEdgeXDist = SNAP_THRESHOLD;
    let minEdgeYDist = SNAP_THRESHOLD;

    results[slotIdx].forEach((result, idx) => {
      // 1. Check for Vertex Snapping (Prioritize)
      const vertices: [number, number][] = [];
      if (result.box_2d) {
        const [ymin, xmin, ymax, xmax] = result.box_2d;
        vertices.push([ymin, xmin], [ymin, xmax], [ymax, xmin], [ymax, xmax]);
      }
      if (result.mask_2d) {
        vertices.push(...result.mask_2d);
      }

      vertices.forEach(([vy, vx]) => {
        const dist = Math.sqrt(Math.pow(x - vx, 2) + Math.pow(y - vy, 2));
        if (dist < minVertexDist) {
          minVertexDist = dist;
          snappedX = vx;
          snappedY = vy;
          guideX = vx;
          guideY = vy;
          snappedBoxIdx = idx;
        }
      });

      // 2. Check for Edge Snapping (Only if no vertex is already snapped)
      if (minVertexDist === SNAP_THRESHOLD) {
        if (result.box_2d) {
          const [ymin, xmin, ymax, xmax] = result.box_2d;
          
          // X-edge snapping
          const distXmin = Math.abs(x - xmin);
          const distXmax = Math.abs(x - xmax);
          if (distXmin < minEdgeXDist) {
            minEdgeXDist = distXmin;
            snappedX = xmin;
            guideX = xmin;
            snappedBoxIdx = idx;
          } else if (distXmax < minEdgeXDist) {
            minEdgeXDist = distXmax;
            snappedX = xmax;
            guideX = xmax;
            snappedBoxIdx = idx;
          }

          // Y-edge snapping
          const distYmin = Math.abs(y - ymin);
          const distYmax = Math.abs(y - ymax);
          if (distYmin < minEdgeYDist) {
            minEdgeYDist = distYmin;
            snappedY = ymin;
            guideY = ymin;
            snappedBoxIdx = idx;
          } else if (distYmax < minEdgeYDist) {
            minEdgeYDist = distYmax;
            snappedY = ymax;
            guideY = ymax;
            snappedBoxIdx = idx;
          }
        }
      }
    });

    return { x: snappedX, y: snappedY, guideX, guideY, snappedBoxIdx };
  };

  const handleMouseDown = (e: React.MouseEvent, slotIdx: number) => {
    if (!isDrawMode || !images[slotIdx]) return;
    const rect = containerRefs.current[slotIdx]?.getBoundingClientRect();
    if (!rect) return;
    
    const rawX = ((e.clientX - rect.left) / rect.width) * 1000;
    const rawY = ((e.clientY - rect.top) / rect.height) * 1000;
    
    const { x, y, guideX, guideY } = getSnappedPoint(rawX, rawY, slotIdx);
    setSnapGuides({ x: guideX, y: guideY });

    if (drawTool === 'box') {
      setDrawingBox({ start: { x, y }, end: { x, y } });
    } else {
      // Polygon mode: check if we're closing the polygon
      if (drawingPolygon.length > 2) {
        const firstPoint = drawingPolygon[0];
        const dist = Math.sqrt(Math.pow(x - firstPoint.x, 2) + Math.pow(y - firstPoint.y, 2));
        if (dist < SNAP_THRESHOLD) {
          // Close polygon
          const mask: [number, number][] = drawingPolygon.map(p => [p.y, p.x]);
          // Calculate bounding box for the mask
          const ys = mask.map(p => p[0]);
          const xs = mask.map(p => p[1]);
          const box: [number, number, number, number] = [Math.min(...ys), Math.min(...xs), Math.max(...ys), Math.max(...xs)];
          setShowAnnotationModal({ slotIdx, box, mask });
          setDrawingPolygon([]);
          return;
        }
      }
      setDrawingPolygon(prev => [...prev, { x, y }]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent, slotIdx: number) => {
    if (!isDrawMode) return;
    const rect = containerRefs.current[slotIdx]?.getBoundingClientRect();
    if (!rect) return;
    
    const rawX = ((e.clientX - rect.left) / rect.width) * 1000;
    const rawY = ((e.clientY - rect.top) / rect.height) * 1000;
    
    const { x, y, guideX, guideY, snappedBoxIdx } = getSnappedPoint(rawX, rawY, slotIdx);
    setSnapGuides({ x: guideX, y: guideY });
    
    if (drawingBox) {
      setDrawingBox(prev => prev ? { ...prev, end: { x, y } } : null);
    } else {
      // Update potential snap indicator position
      setMousePos({ x, y, snappedBoxIdx });
    }
  };

  const handleMouseUp = (slotIdx: number) => {
    if (!isDrawMode || drawTool !== 'box' || !drawingBox) return;
    
    const ymin = Math.min(drawingBox.start.y, drawingBox.end.y);
    const xmin = Math.min(drawingBox.start.x, drawingBox.end.x);
    const ymax = Math.max(drawingBox.start.y, drawingBox.end.y);
    const xmax = Math.max(drawingBox.start.x, drawingBox.end.x);
    
    // Only show modal if box has some size
    if (Math.abs(xmax - xmin) > 10 && Math.abs(ymax - ymin) > 10) {
      setShowAnnotationModal({ slotIdx, box: [ymin, xmin, ymax, xmax] });
    }
    
    setDrawingBox(null);
    setSnapGuides({ x: null, y: null });
  };

  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  const analyzeBatch = async (slotIdx?: number, customResults?: FruitDetection[][]) => {
    // If slotIdx is provided, analyze only that slot. Otherwise analyze both (comparison mode).
    const isComparison = slotIdx === undefined && (isComparisonMode || (customResults && customResults.length > 1));
    
    let allResults: FruitDetection[] = [];
    if (customResults) {
      allResults = customResults.flat();
    } else if (isComparison) {
      if (results[0].length === 0 || results[1].length === 0) return;
      allResults = [...results[0], ...results[1]];
    } else {
      const targetIdx = slotIdx ?? 0;
      if (results[targetIdx].length === 0) return;
      allResults = results[targetIdx];
    }

    const totalFruits = allResults.length;
    if (totalFruits === 0) return;
    
    // Calculate average ripeness score
    const scoreMap: Record<string, number> = {
      'Ripe': 100,
      'Firm ripe': 80,
      'Soft ripe': 60,
      'Slightly unripe': 40,
      'Unripe': 20,
      'Overripe': 30,
      'Damaged': 0,
      'Bruised': 10
    };

    const totalScore = allResults.reduce((acc, curr) => acc + (scoreMap[curr.status] || 50), 0);
    const avgScore = Math.round(totalScore / totalFruits);

    // Comparison (only relevant if isComparison)
    let comparison: { fruit: string, count1: number, count2: number }[] = [];
    if (isComparison) {
      const fruitCounts1: Record<string, number> = {};
      const fruitCounts2: Record<string, number> = {};
      
      const res1 = customResults ? customResults[0] : results[0];
      const res2 = customResults ? customResults[1] : results[1];

      res1.forEach(r => fruitCounts1[r.fruit] = (fruitCounts1[r.fruit] || 0) + 1);
      res2.forEach(r => fruitCounts2[r.fruit] = (fruitCounts2[r.fruit] || 0) + 1);

      const allFruitNames = Array.from(new Set([...Object.keys(fruitCounts1), ...Object.keys(fruitCounts2)]));
      comparison = allFruitNames.map(name => ({
        fruit: name,
        count1: fruitCounts1[name] || 0,
        count2: fruitCounts2[name] || 0
      }));
    }

    // AI Insights
    setIsGeneratingSummary(true);
    try {
      const aiInsights = await generateBatchSummary(allResults, language);
      
      setBatchSummary({
        avgScore,
        totalFruits,
        comparison,
        insights: aiInsights
      });
    } catch (error) {
      // Fallback to basic insights
      let insights = '';
      if (avgScore > 70) insights = t.insightExcellent;
      else if (avgScore > 40) insights = t.insightMixed;
      else insights = t.insightLow;

      setBatchSummary({
        avgScore,
        totalFruits,
        comparison,
        insights
      });
    } finally {
      setIsGeneratingSummary(false);
    }
    
    // Scroll to top to see summary
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addAnnotation = () => {
    if (!showAnnotationModal) return;
    
    const { slotIdx, box, mask } = showAnnotationModal;
    const annotation: FruitDetection = {
      id: `manual-${Date.now()}-${slotIdx}`,
      fruit: newAnnotation.fruit,
      status: 'Manual',
      confidence: 1,
      explanation: newAnnotation.note || 'Manual annotation',
      box_2d: box,
      mask_2d: mask,
      isManual: true
    };
    
    const next = [...results];
    next[slotIdx] = [...next[slotIdx], annotation];
    pushToHistory(next);
    
    setShowAnnotationModal(null);
    setNewAnnotation({ fruit: 'Apple', note: '' });
    setIsDrawMode(false);
    showToast(language === 'en' ? 'Annotation added successfully' : 'เพิ่มการบันทึกสำเร็จแล้ว', 'success');
  };

  const exportToCSV = (slotIdx: number) => {
    const data = results[slotIdx];
    if (data.length === 0) return;

    const timestamp = new Date().toLocaleString();
    const headers = ['Fruit', 'Status', 'Confidence', 'Type', 'Explanation', 'Timestamp'];
    const rows = data.map(item => [
      item.fruit,
      item.status,
      `${(item.confidence * 100).toFixed(0)}%`,
      item.isManual ? 'Manual' : 'AI',
      `"${item.explanation.replace(/"/g, '""')}"`,
      `"${timestamp}"`
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `ripescan-report-${new Date().getTime()}-${slotIdx + 1}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      } else {
        // Stop the stream if the component unmounted or ref is lost
        stream.getTracks().forEach(track => track.stop());
      }
    } catch (err) {
      setErrors(prev => {
        const newErrors = [...prev];
        if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
          newErrors[0] = "ERR_CAMERA_PERMISSION";
        } else {
          newErrors[0] = "ERR_CAMERA_GENERAL";
        }
        return newErrors;
      });
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      stopCamera();
    };
  }, [stopCamera]);

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        
        // Instead of direct analysis, open cropping tool
        setImageToCrop(dataUrl);
        setActiveCropSlot(activeCameraSlot);
        stopCamera();
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement> | { target: HTMLInputElement }, slotIdx: number) => {
    const file = e.target.files?.[0];
    if (file) {
      // 1. Validate File Type
      if (!file.type.startsWith('image/')) {
        setErrors(prev => {
          const next = [...prev];
          next[slotIdx] = "ERR_INVALID_FORMAT";
          return next;
        });
        return;
      }

      // 2. Validate File Size (Max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => {
          const next = [...prev];
          next[slotIdx] = "ERR_TOO_LARGE";
          return next;
        });
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        // Instead of direct analysis, open cropping tool
        setImageToCrop(base64);
        setActiveCropSlot(slotIdx);
      };
      reader.onerror = () => {
        setErrors(prev => {
          const next = [...prev];
          next[slotIdx] = "ERR_FILE_READ";
          return next;
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const [currentLocation, setCurrentLocation] = useState<HistoryItem['location']>(undefined);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [manualLocation, setManualLocation] = useState({ lat: '', lng: '', address: '' });

  useEffect(() => {
    // Auto-fetch location on mount if possible
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!isMounted.current) return;
          const { latitude, longitude } = position.coords;
          setCurrentLocation({ lat: latitude, lng: longitude });
        },
        () => {
          // Auto-location fetch failed or denied
        }
      );
    }
  }, []);

  const getLocation = () => {
    if (!navigator.geolocation) {
      showToast(language === 'en' ? "Geolocation is not supported by your browser" : "เบราว์เซอร์ของคุณไม่รองรับการระบุตำแหน่ง", "error");
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCurrentLocation({ lat: latitude, lng: longitude });
        setIsGettingLocation(false);
      },
      (error) => {
        setIsGettingLocation(false);
        setErrors(prev => {
          const newErrors = [...prev];
          if (error.code === error.PERMISSION_DENIED) {
            newErrors[0] = "ERR_GEO_PERMISSION";
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            newErrors[0] = "ERR_GEO_UNAVAILABLE";
          } else if (error.code === error.TIMEOUT) {
            newErrors[0] = "ERR_GEO_TIMEOUT";
          } else {
            newErrors[0] = "ERR_API";
          }
          return newErrors;
        });
      }
    );
  };

  const handleManualLocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(manualLocation.lat);
    const lng = parseFloat(manualLocation.lng);
    
    if (isNaN(lat) || isNaN(lng)) {
      showToast(language === 'en' ? "Please enter valid coordinates" : "โปรดระบุพิกัดที่ถูกต้อง", "warning");
      return;
    }

    setCurrentLocation({
      lat,
      lng,
      address: manualLocation.address || undefined
    });
    setShowLocationModal(false);
  };

  const enqueueAnalysis = useCallback((image: string, slotIdx: number) => {
    setAnalysisQueue(prev => [...prev, { image, slotIdx }]);
  }, []);

  const handleAnalyze = useCallback(async (image: string, slotIdx: number) => {
    setIsAnalyzing(prev => {
      if (!isMounted.current) return prev;
      const next = [...prev];
      next[slotIdx] = true;
      return next;
    });
    
    setResults(prev => {
      if (!isMounted.current) return prev;
      const next = [...prev];
      next[slotIdx] = [];
      return next;
    });

    setErrors(prev => {
      if (!isMounted.current) return prev;
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });

    if (isMounted.current) {
      setBatchSummary(null);
      setFeedbackStatus(prev => ({ ...prev, [slotIdx]: null }));
    }

    const startTime = Date.now();
    const TIMEOUT_MS = 30000; // 30 seconds timeout
    let timeoutId: any;

    try {
      // Create a promise that rejects after a timeout
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error("TIMEOUT_ERROR")), TIMEOUT_MS);
      });

      // Race the analysis against the timeout
      const detections = (await Promise.race([
        detectFruitRipeness(image, detectedFruits),
        timeoutPromise
      ]) as FruitDetection[]).map((d, i) => ({ ...d, id: d.id || `det-${Date.now()}-${slotIdx}-${i}` }));
      
      if (timeoutId) clearTimeout(timeoutId);

      const duration = (Date.now() - startTime) / 1000;
      
      if (!isMounted.current) return;

      if (detections.length === 0) {
        setErrors(prev => {
          const next = [...prev];
          next[slotIdx] = "ERR_NO_FRUIT";
          return next;
        });
        return;
      }

      const next = [...results];
      next[slotIdx] = detections;
      pushToHistory(next);

      // Save to history with location if available
      const scanId = await addToHistory(image, detections, currentLocation);
      if (scanId) {
        setLastScanIds(prev => {
          const next = [...prev];
          next[slotIdx] = scanId;
          return next;
        });
      }
    } catch (err: unknown) {
      if (timeoutId) clearTimeout(timeoutId);
      if (!isMounted.current) return;
      const error = err as Error;
      let errorMessage = "ERR_API";

      // Refined error messages with suggestions
      if (error.message?.includes("SAFETY_ERROR")) {
        errorMessage = "ERR_SAFETY";
      } else if (error.message?.includes("QUOTA_ERROR")) {
        errorMessage = "ERR_QUOTA";
      } else if (error.message?.includes("NETWORK_ERROR")) {
        errorMessage = "ERR_NETWORK";
      } else if (error.message?.includes("IMAGE_ERROR")) {
        errorMessage = "ERR_IMAGE";
      } else if (error.message?.includes("AUTH_ERROR")) {
        errorMessage = "ERR_AUTH";
      } else if (error.message?.includes("MODEL_ERROR")) {
        errorMessage = "ERR_MODEL";
      } else if (error.message?.includes("TIMEOUT_ERROR")) {
        errorMessage = "ERR_TIMEOUT";
      } else if (error.message?.includes("EMPTY_RESPONSE")) {
        errorMessage = "ERR_NO_FRUIT";
      } else if (error.message?.includes("format") || error.message?.includes("parse")) {
        errorMessage = "ERR_IMAGE";
      }

      setErrors(prev => {
        if (!isMounted.current) return prev;
        const next = [...prev];
        next[slotIdx] = errorMessage;
        return next;
      });
    } finally {
      setIsAnalyzing(prev => {
        if (!isMounted.current) return prev;
        const next = [...prev];
        next[slotIdx] = false;
        return next;
      });
    }
  }, [detectedFruits, t, addToHistory, currentLocation, language, pushToHistory, results, showToast]);

  React.useEffect(() => {
    const processQueue = async () => {
      if (isProcessingQueue || analysisQueue.length === 0) return;
      
      setIsProcessingQueue(true);
      const task = analysisQueue[0];
      
      try {
        await handleAnalyze(task.image, task.slotIdx);
      } finally {
        setAnalysisQueue(prev => prev.slice(1));
        setIsProcessingQueue(false);
      }
    };

    processQueue();
  }, [analysisQueue, isProcessingQueue, handleAnalyze]);

  const reset = (slotIdx?: number) => {
    if (slotIdx !== undefined) {
      const newImages = [...images];
      newImages[slotIdx] = null;
      setImages(newImages);
      
      const newResults = [...results];
      newResults[slotIdx] = [];
      pushToHistory(newResults);
      
      if (mode === 'camera') {
        setActiveCameraSlot(slotIdx);
        startCamera();
      }
      setBatchSummary(null);
      setFeedbackStatus(prev => ({ ...prev, [slotIdx]: null }));
    } else {
      setImages([null, null]);
      pushToHistory([[], []]);
      setIsAnalyzing([false, false]);
      setBatchSummary(null);
      if (mode === 'camera') startCamera();
    }
  };

  const saveImage = (slotIdx: number) => {
    const imageUrl = images[slotIdx];
    if (!imageUrl) return;
    
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `ripescan-${new Date().getTime()}-${slotIdx + 1}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Ripe':
      case 'Firm ripe':
      case 'Soft ripe':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Unripe':
      case 'Slightly unripe':
        return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
      case 'Overripe':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'Damaged':
      case 'Bruised':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'Manual':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      default:
        return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
    }
  };

  const getStatusDotColor = (status: string) => {
    switch (status) {
      case 'Ripe':
      case 'Firm ripe':
      case 'Soft ripe':
        return 'bg-emerald-500';
      case 'Unripe':
      case 'Slightly unripe':
        return 'bg-sky-500';
      case 'Overripe':
        return 'bg-amber-500';
      case 'Damaged':
      case 'Bruised':
        return 'bg-red-500';
      case 'Manual':
        return 'bg-purple-500';
      default:
        return 'bg-zinc-500';
    }
  };

  const getRipenessColor = (status: string, isManual?: boolean) => {
    if (isManual) return '#a855f7'; // Purple
    switch (status) {
      case 'Ripe':
      case 'Firm ripe':
      case 'Soft ripe':
        return '#10b981'; // Emerald
      case 'Unripe':
      case 'Slightly unripe':
        return '#0ea5e9'; // Sky
      case 'Overripe':
        return '#f59e0b'; // Amber
      case 'Damaged':
      case 'Bruised':
        return '#ef4444'; // Red
      default:
        return '#71717a'; // Zinc
    }
  };

  const isPositiveStatus = (status: string) => {
    return ['Ripe', 'Firm ripe', 'Soft ripe', 'Manual'].includes(status);
  };

  const calculateQualityScore = (imgResults: FruitDetection[]) => {
    if (imgResults.length === 0) return 0;
    
    const scores = imgResults.map(r => {
      let baseScore = r.confidence * 100;
      
      // Adjust based on status
      if (['Ripe', 'Firm ripe', 'Soft ripe'].includes(r.status)) baseScore *= 1.0;
      else if (['Slightly unripe', 'Unripe'].includes(r.status)) baseScore *= 0.8;
      else if (r.status === 'Overripe') baseScore *= 0.6;
      else if (['Damaged', 'Bruised'].includes(r.status)) baseScore *= 0.3;
      
      return baseScore;
    });
    
    return Math.round(scores.reduce((a, b) => a + b, 0) / imgResults.length);
  };

  const getChartData = (imgResults: FruitDetection[]) => {
    const counts: Record<string, number> = {};
    imgResults.forEach(r => {
      counts[r.status] = (counts[r.status] || 0) + 1;
    });
    
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: getRipenessColor(name)
    }));
  };

  const toggleExpand = (imgIdx: number, itemIdx: number) => {
    const key = `${imgIdx}-${itemIdx}`;
    setExpandedIdxs(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const checkDifference = (imgIdx: number, result: FruitDetection) => {
    if (!isComparisonMode || results[0].length === 0 || results[1].length === 0) return false;
    const otherImgIdx = 1 - imgIdx;
    const otherResults = results[otherImgIdx];
    
    // Check if same fruit exists but with different status
    return otherResults.some(other => 
      other.fruit.toLowerCase() === result.fruit.toLowerCase() && 
      other.status !== result.status
    );
  };

  const isUniqueToImage = (imgIdx: number, result: FruitDetection) => {
    if (!isComparisonMode || (results[0].length === 0 && results[1].length === 0)) return false;
    const otherImgIdx = 1 - imgIdx;
    const otherResults = results[otherImgIdx];
    return !otherResults.some(other => other.fruit.toLowerCase() === result.fruit.toLowerCase());
  };

  const getConfidenceLevel = (confidence: number) => {
    if (confidence >= 0.9) return { label: language === 'en' ? 'High' : 'สูง', color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' };
    if (confidence >= 0.7) return { label: language === 'en' ? 'Medium' : 'กลาง', color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' };
    return { label: language === 'en' ? 'Low' : 'ต่ำ', color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20' };
  };

  const getSortedResults = (imgResults: FruitDetection[]) => {
    let filtered = imgResults.map((r, i) => ({ ...r, originalIdx: i }));
    if (resultsFilter !== 'all') {
      filtered = filtered.filter(r => r.fruit.toLowerCase() === resultsFilter.toLowerCase());
    }

    return [...filtered].sort((a, b) => {
      if (resultsSort === 'confidence') return b.confidence - a.confidence;
      if (resultsSort === 'fruit') return a.fruit.localeCompare(b.fruit);
      if (resultsSort === 'status') return a.status.localeCompare(b.status);
      return 0;
    });
  };

  const getGroupedResults = (imgResults: FruitDetection[]) => {
    const sorted = getSortedResults(imgResults);
    if (resultsGrouping === 'none') return [{ name: '', items: sorted }];

    const groups: Record<string, (FruitDetection & { originalIdx: number })[]> = {};
    sorted.forEach(r => {
      const key = resultsGrouping === 'fruit' ? r.fruit : r.status;
      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    });

    return Object.entries(groups).map(([name, items]) => ({ name, items }));
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans selection:bg-emerald-500/30 transition-colors duration-300">
      <OnboardingTour />
      {/* Background Atmosphere */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/5 dark:bg-emerald-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/5 dark:bg-blue-500/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 pt-32 pb-12">
        {/* Header */}
        <header id="scanner-header" className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Zap className="text-black w-6 h-6 fill-current" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">{t.title}</h1>
              <p className="text-zinc-400 text-sm font-medium">{t.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {/* Language Toggle */}
            <div className="flex items-center bg-white/5 rounded-xl p-1 border border-white/10">
              <button 
                onClick={() => setLanguage('en')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${language === 'en' ? 'bg-emerald-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                EN
              </button>
              <button 
                onClick={() => setLanguage('th')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${language === 'th' ? 'bg-emerald-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                TH
              </button>
            </div>
            
            <button 
              onClick={startTour}
              className="p-2 hover:bg-white/5 rounded-full transition-colors group"
              title={language === 'en' ? 'Help Tour' : 'แนะนำการใช้งาน'}
            >
              <HelpCircle className="w-5 h-5 text-zinc-400 group-hover:text-emerald-500" />
            </button>
            {(isDrawMode || historyIndex > 0 || resultsHistory.length > 1) && (
              <div className="flex items-center gap-1 bg-white/5 rounded-xl p-1 border border-white/10">
                <button 
                  onClick={undo}
                  disabled={historyIndex === 0 && drawingPolygon.length === 0}
                  className={`p-1.5 rounded-lg transition-all ${historyIndex > 0 || drawingPolygon.length > 0 ? 'text-zinc-400 hover:text-white hover:bg-white/5' : 'text-zinc-600 cursor-not-allowed'}`}
                  title={language === 'en' ? 'Undo (Ctrl+Z)' : 'เลิกทำ (Ctrl+Z)'}
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={redo}
                  disabled={historyIndex >= resultsHistory.length - 1}
                  className={`p-1.5 rounded-lg transition-all ${historyIndex < resultsHistory.length - 1 ? 'text-zinc-400 hover:text-white hover:bg-white/5' : 'text-zinc-600 cursor-not-allowed'}`}
                  title={language === 'en' ? 'Redo (Ctrl+Y)' : 'ทำซ้ำ (Ctrl+Y)'}
                >
                  <Redo2 className="w-4 h-4" />
                </button>
                {isDrawMode && (
                  <>
                    <div className="w-px h-4 bg-white/10 mx-1" />
                    <button 
                      onClick={() => { setDrawTool('box'); setDrawingPolygon([]); }}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${drawTool === 'box' ? 'bg-purple-500 text-white' : 'text-zinc-400 hover:text-white'}`}
                    >
                      {language === 'en' ? 'Box' : 'กล่อง'}
                    </button>
                    <button 
                      onClick={() => { setDrawTool('polygon'); setDrawingBox(null); }}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${drawTool === 'polygon' ? 'bg-purple-500 text-white' : 'text-zinc-400 hover:text-white'}`}
                    >
                      {language === 'en' ? 'Mask' : 'มาสก์'}
                    </button>
                  </>
                )}
              </div>
            )}
            <div className="flex items-center gap-1">
              <button 
                onClick={getLocation}
                disabled={isGettingLocation}
                className={`flex items-center gap-2 px-4 py-2 rounded-l-xl text-sm font-bold transition-all ${currentLocation ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
                title="Get Farm Location"
              >
                <MapPin className={`w-4 h-4 ${isGettingLocation ? 'animate-pulse' : ''}`} />
                {isGettingLocation ? (language === 'en' ? 'Locating...' : 'กำลังค้นหา...') : (currentLocation ? (language === 'en' ? 'Location Set' : 'ตั้งค่าตำแหน่งแล้ว') : (language === 'en' ? 'Set Farm' : 'ตั้งค่าฟาร์ม'))}
              </button>
              <button
                onClick={() => {
                  setManualLocation({
                    lat: currentLocation?.lat.toString() || '',
                    lng: currentLocation?.lng.toString() || '',
                    address: currentLocation?.address || ''
                  });
                  setShowLocationModal(true);
                }}
                className={`px-3 py-2 rounded-r-xl text-sm font-bold transition-all ${currentLocation ? 'bg-blue-600 text-white border-l border-blue-400/50' : 'bg-white/5 text-zinc-400 hover:bg-white/10 border-l border-white/5'}`}
                title="Manual Location Input"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
            <button 
              onClick={() => setShowSettingsModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 text-zinc-400 hover:bg-white/10 rounded-xl text-sm font-bold transition-all border border-white/10"
              title="Detection Settings"
            >
              <Settings className="w-4 h-4" />
              {language === 'en' ? 'Detection' : 'การตรวจจับ'}
            </button>
            <button 
              onClick={() => {
                setIsDrawMode(!isDrawMode);
                if (isDrawMode) {
                  setDrawingBox(null);
                  setDrawingPolygon([]);
                }
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${isDrawMode ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/20' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
              title="Manual Annotation"
            >
              <Scan className="w-4 h-4" />
              {isDrawMode ? (language === 'en' ? 'Drawing...' : 'กำลังวาด...') : (language === 'en' ? 'Annotate' : 'เพิ่มบันทึก')}
            </button>
            <button 
              onClick={() => setShowMasks(!showMasks)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${showMasks ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
              title={t.masks}
            >
              {showMasks ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              {t.masks}
            </button>
            {showMasks && (
              <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 whitespace-nowrap">
                  {language === 'en' ? 'Mask Opacity' : 'ความโปร่งใสของมาสก์'}
                </span>
                <input 
                  type="range" 
                  min="0.1" 
                  max="0.9" 
                  step="0.1" 
                  value={maskOpacity}
                  onChange={(e) => setMaskOpacity(parseFloat(e.target.value))}
                  className="w-24 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <span className="text-[10px] font-bold text-emerald-500 w-6">
                  {Math.round(maskOpacity * 100)}%
                </span>
              </div>
            )}
            <button 
              onClick={() => setShowGradCAM(!showGradCAM)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${showGradCAM ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
              title={t.gradCAM}
            >
              <Zap className={`w-4 h-4 ${showGradCAM ? 'fill-amber-500' : ''}`} />
              {t.gradCAM}
            </button>
            {showGradCAM && (
              <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
                <div className="flex items-center gap-2 border-r border-white/10 pr-3">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Scheme</span>
                  <div className="flex flex-wrap gap-1.5 max-w-[120px] md:max-w-none">
                    {Object.entries(GRAD_CAM_SCHEMES).map(([key, scheme]) => (
                      <button
                        key={key}
                        onClick={() => toggleScheme(key as keyof typeof GRAD_CAM_SCHEMES)}
                        className={`w-4.5 h-4.5 rounded-full border-2 transition-all ${gradCAMSchemes.includes(key as keyof typeof GRAD_CAM_SCHEMES) ? 'border-amber-500 scale-110' : 'border-transparent opacity-50 hover:opacity-100'}`}
                        style={{ background: `linear-gradient(135deg, ${scheme.colors[0]}, ${scheme.colors[scheme.colors.length-1]})` }}
                        title={scheme.name}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 whitespace-nowrap">
                    {t.gradCAMOpacity}
                  </span>
                  <input 
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={gradCAMOpacity}
                    onChange={(e) => setGradCAMOpacity(parseFloat(e.target.value))}
                    className="w-24 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                  <span className="text-[10px] font-mono text-amber-500 w-8">
                    {(gradCAMOpacity * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            )}
            <button 
              id="comparison-toggle"
              onClick={() => {
                setIsComparisonMode(!isComparisonMode);
                if (!isComparisonMode) {
                  // Entering comparison mode, ensure we have space for 2
                  setImages([images[0], null]);
                  const next = [...results];
                  next[1] = [];
                  pushToHistory(next);
                  setIsAnalyzing([isAnalyzing[0], false]);
                  setBatchSummary(null);
                }
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${isComparisonMode ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
            >
              {isComparisonMode ? <Square className="w-4 h-4" /> : <Columns className="w-4 h-4" />}
              {isComparisonMode ? t.singleView : t.compare}
            </button>
            {isComparisonMode && results[0].length > 0 && results[1].length > 0 && (
              <button 
                onClick={() => analyzeBatch()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-lg shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-all"
              >
                <Zap className="w-4 h-4 fill-black" />
                {t.analyzeBatch}
              </button>
            )}
            <button 
              id="history-button"
              onClick={() => setShowHistoryModal(true)}
              className="p-2 hover:bg-white/5 rounded-full transition-colors"
              title="Scan History"
            >
              <History className="w-5 h-5 text-zinc-400" />
            </button>
            <Link to="/profile" className="p-2 hover:bg-white/5 rounded-full transition-colors">
              <Settings className="w-5 h-5 text-zinc-400" />
            </Link>
          </div>
        </header>

        <main className={`grid gap-8 ${isComparisonMode ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
          {/* Batch Analysis Summary */}
          {batchSummary && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="col-span-full bg-zinc-900/80 border border-emerald-500/30 rounded-[2.5rem] p-8 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative overflow-hidden group"
            >
              {/* Background Glow */}
              <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-[100px] group-hover:bg-emerald-500/20 transition-colors duration-700" />
              <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px] group-hover:bg-blue-500/20 transition-colors duration-700" />

              <button 
                onClick={() => setBatchSummary(null)}
                className="absolute top-6 right-6 p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-zinc-400 hover:text-white z-10"
              >
                <XCircle className="w-5 h-5" />
              </button>

              <div className="relative z-10">
                <div className="flex flex-col md:flex-row gap-8 items-start">
                  <div className="flex-1 space-y-6">
                    <div className="space-y-2">
                      <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                        <Zap className="w-6 h-6 text-emerald-500 fill-emerald-500" />
                        {t.batchSummary}
                      </h2>
                      <p className="text-[10px] text-zinc-400 font-black uppercase tracking-[0.3em]">{t.batchInsights}</p>
                    </div>

                    {/* Quick Summary Card */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-3xl p-5 flex items-center gap-4 group/card hover:bg-emerald-500/10 transition-all duration-300">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center group-hover/card:scale-110 transition-transform duration-500">
                          <Activity className="w-6 h-6 text-emerald-500" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-end mb-2">
                            <span className="text-[10px] font-black text-emerald-500/70 uppercase tracking-widest">{t.avgRipeness}</span>
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-black text-white">{batchSummary.avgScore}</span>
                              <span className="text-[10px] font-bold text-zinc-500">/100</span>
                            </div>
                          </div>
                          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${batchSummary.avgScore}%` }}
                              transition={{ duration: 1.5, ease: "circOut" }}
                              className={`h-full rounded-full ${
                                batchSummary.avgScore > 70 ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 
                                batchSummary.avgScore > 40 ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 
                                'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                              }`}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="bg-blue-500/5 border border-blue-500/20 rounded-3xl p-5 flex items-center gap-4 group/card hover:bg-blue-500/10 transition-all duration-300">
                        <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center group-hover/card:scale-110 transition-transform duration-500">
                          <Apple className="w-6 h-6 text-blue-500" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-end mb-2">
                            <span className="text-[10px] font-black text-blue-500/70 uppercase tracking-widest">{t.totalFruits}</span>
                            <span className="text-2xl font-black text-white">{batchSummary.totalFruits}</span>
                          </div>
                          <div className="flex gap-1">
                            {Array.from({ length: Math.min(batchSummary.totalFruits, 10) }).map((_, i) => (
                              <div key={`batch-fruit-dot-${i}`} className="flex-1 h-1.5 rounded-full bg-blue-500/30" />
                            ))}
                            {batchSummary.totalFruits > 10 && <div className="text-[8px] font-black text-zinc-500 ml-1">+</div>}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 relative group/insight">
                      <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover/insight:opacity-100 transition-opacity rounded-3xl" />
                      <p className="text-lg text-zinc-200 leading-relaxed italic font-medium relative">
                        "{batchSummary.insights}"
                      </p>
                    </div>
                  </div>

                  {batchSummary.comparison.length > 0 && (
                    <div className="w-full md:w-80 space-y-4">
                      <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                        <Columns className="w-3 h-3" />
                        {t.fruitComparison}
                      </h3>
                      <div className="space-y-3">
                        {batchSummary.comparison.map((item) => (
                          <div key={`${item.fruit}-${item.count1}-${item.count2}`} className="bg-white/5 border border-white/10 rounded-2xl p-4 hover:bg-white/10 transition-colors">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-sm font-bold text-white">{item.fruit}</span>
                              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-wider">
                                {item.count1 + item.count2} {t.detected}
                              </span>
                            </div>
                            <div className="flex gap-2">
                              <div className="flex-1 space-y-1">
                                <div className="flex justify-between text-[8px] font-black text-zinc-500 uppercase">
                                  <span>Slot 1</span>
                                  <span>{item.count1}</span>
                                </div>
                                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                  <motion.div 
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(item.count1 / (item.count1 + item.count2)) * 100}%` }}
                                    className="h-full bg-emerald-500"
                                  />
                                </div>
                              </div>
                              <div className="flex-1 space-y-1">
                                <div className="flex justify-between text-[8px] font-black text-zinc-500 uppercase">
                                  <span>Slot 2</span>
                                  <span>{item.count2}</span>
                                </div>
                                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                  <motion.div 
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(item.count2 / (item.count1 + item.count2)) * 100}%` }}
                                    className="h-full bg-blue-500"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* Input Section */}
          <div className={`${isComparisonMode ? 'grid grid-cols-1 md:grid-cols-2 gap-8' : 'lg:col-span-7'} space-y-8`}>
            {images.map((img, slotIdx) => {
              if (!isComparisonMode && slotIdx > 0) return null;
              
              return (
                <div key={slotIdx} className="space-y-4">
                  {isComparisonMode && (
                    <div className="flex items-center justify-between px-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${slotIdx === 0 ? 'bg-emerald-500' : 'bg-blue-500'}`} />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">
                          Slot {slotIdx + 1}
                        </span>
                      </div>
                      {img && (
                        <button 
                          onClick={() => reset(slotIdx)}
                          className="text-[10px] font-black uppercase tracking-widest text-emerald-500 hover:text-emerald-400 transition-colors flex items-center gap-1.5 group"
                        >
                          <XCircle className="w-3 h-3 transition-transform group-hover:rotate-90" />
                          {language === 'en' ? 'Clear' : 'ล้าง'}
                        </button>
                      )}
                    </div>
                  )}
                  
                  <div 
                    id="analysis-results"
                    ref={el => { containerRefs.current[slotIdx] = el; }}
                    className="bg-zinc-900/40 border border-white/5 rounded-[2.5rem] overflow-hidden backdrop-blur-2xl relative transition-all duration-500 shadow-xl shadow-black/5"
                    onMouseDown={(e) => handleMouseDown(e, slotIdx)}
                    onMouseMove={(e) => handleMouseMove(e, slotIdx)}
                    onMouseUp={() => handleMouseUp(slotIdx)}
                    onMouseLeave={() => { setSnapGuides({ x: null, y: null }); setMousePos(null); }}
                  >
                    {!img && (
                      <div className="p-5 border-b border-white/5 flex gap-3">
                        <button 
                          id="upload-button"
                          onClick={() => { setMode('upload'); stopCamera(); }}
                          className={`flex-1 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${mode === 'upload' ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-zinc-300'}`}
                        >
                          {t.upload}
                        </button>
                        <button 
                          id="camera-button"
                          onClick={() => { setMode('camera'); setActiveCameraSlot(slotIdx); startCamera(); }}
                          className={`flex-1 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${mode === 'camera' && activeCameraSlot === slotIdx ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-zinc-300'}`}
                        >
                          {t.camera}
                        </button>
                      </div>
                    )}

                    <div className="aspect-[4/3] relative bg-black/20 group/container">
                      <AnimatePresence mode="wait">
                        {/* Analysis Loading Overlay */}
                        {isAnalyzing[slotIdx] && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md"
                          >
                            <div className="relative mb-6">
                              <motion.div 
                                animate={{ rotate: 360 }}
                                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                className="w-24 h-24 border-4 border-emerald-500/10 border-t-emerald-500 rounded-full"
                              />
                              <motion.div 
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 2, repeat: Infinity }}
                                className="absolute inset-0 m-auto w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center"
                              >
                                <Zap className="w-6 h-6 text-emerald-500 fill-emerald-500" />
                              </motion.div>
                              
                              {/* Scanning Line Animation */}
                              <motion.div 
                                animate={{ top: ['0%', '100%', '0%'] }}
                                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                                className="absolute left-[-20%] right-[-20%] h-px bg-gradient-to-r from-transparent via-emerald-500 to-transparent shadow-[0_0_15px_rgba(16,185,129,0.5)] z-10"
                              />
                            </div>
                            <div className="text-center space-y-2">
                              <h3 className="text-lg font-black text-white uppercase tracking-[0.3em] animate-pulse">
                                {t.analyzing}
                              </h3>
                              <p className="text-[10px] font-medium text-zinc-400 uppercase tracking-widest">
                                {language === 'en' ? 'Processing with Gemini AI' : 'กำลังประมวลผลด้วย Gemini AI'}
                              </p>
                            </div>
                            
                            {/* Progress Dots */}
                            <div className="mt-8 flex gap-2">
                              {[0, 1, 2].map(i => (
                                <motion.div
                                  key={`progress-dot-${slotIdx}-${i}`}
                                  animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                                  className="w-1.5 h-1.5 bg-emerald-500 rounded-full"
                                />
                              ))}
                            </div>
                          </motion.div>
                        )}

                        {!img && mode === 'upload' && (
                          <motion.div 
                            key="upload-prompt"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center cursor-pointer group/upload"
                            onClick={() => {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = 'image/*';
                              input.onchange = (e: Event) => {
                                const target = e.target as HTMLInputElement;
                                if (target.files) {
                                  handleImageUpload({ target }, slotIdx);
                                }
                              };
                              input.click();
                            }}
                          >
                            <div className="absolute inset-6 border-2 border-dashed border-white/10 rounded-[2rem] group-hover/upload:border-emerald-500/50 group-hover/upload:bg-emerald-500/[0.02] transition-all duration-500" />
                            
                            <div className="relative">
                              <div className="w-24 h-24 bg-emerald-500/10 rounded-[2rem] flex items-center justify-center mb-6 group-hover/upload:scale-110 group-hover/upload:bg-emerald-500/20 transition-all duration-700 shadow-inner">
                                <Upload className="w-10 h-10 text-emerald-500" />
                              </div>
                              <motion.div 
                                animate={{ y: [0, -5, 0] }}
                                transition={{ duration: 2, repeat: Infinity }}
                                className="absolute -top-2 -right-2 w-8 h-8 bg-zinc-800 rounded-full shadow-lg flex items-center justify-center border border-white/10"
                              >
                                <Plus className="w-4 h-4 text-emerald-500" />
                              </motion.div>
                            </div>
                            
                            <h3 className="text-xl font-black mb-2 text-white uppercase tracking-wider">{t.upload}</h3>
                            <p className="text-zinc-400 text-xs font-bold uppercase tracking-[0.2em] mb-4">Slot {slotIdx + 1}</p>
                            <p className="text-[10px] text-zinc-500 max-w-[240px] leading-relaxed font-medium">
                              {language === 'en' 
                                ? 'Drag and drop or click to select a fruit image for instant ripeness analysis' 
                                : 'ลากและวางหรือคลิกเพื่อเลือกรูปภาพผลไม้เพื่อวิเคราะห์ความสุกทันที'}
                            </p>
                          </motion.div>
                        )}

                        {!img && mode === 'camera' && activeCameraSlot === slotIdx && (
                          <motion.div 
                            key="camera-view"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black"
                          >
                            <video 
                              ref={videoRef} 
                              autoPlay 
                              playsInline 
                              className="w-full h-full object-cover opacity-80"
                            />
                            
                            {/* Professional Viewfinder */}
                            <div className="absolute inset-0 pointer-events-none">
                              <div className="absolute inset-8 border border-white/20 rounded-3xl" />
                              
                              {/* Corner Brackets */}
                              <div className="absolute top-8 left-8 w-12 h-12 border-t-4 border-l-4 border-emerald-500 rounded-tl-2xl" />
                              <div className="absolute top-8 right-8 w-12 h-12 border-t-4 border-r-4 border-emerald-500 rounded-tr-2xl" />
                              <div className="absolute bottom-8 left-8 w-12 h-12 border-b-4 border-l-4 border-emerald-500 rounded-bl-2xl" />
                              <div className="absolute bottom-8 right-8 w-12 h-12 border-b-4 border-r-4 border-emerald-500 rounded-br-2xl" />
                              
                              {/* Scanning Line */}
                              <motion.div 
                                animate={{ top: ['10%', '90%', '10%'] }}
                                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                className="absolute left-8 right-8 h-px bg-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.5)]"
                              />
                              
                              {/* Center Crosshair */}
                              <div className="absolute inset-0 m-auto w-8 h-8 flex items-center justify-center opacity-40">
                                <div className="w-full h-px bg-white" />
                                <div className="h-full w-px bg-white absolute" />
                              </div>
                            </div>
                            
                            {/* Camera Controls */}
                            <div className="absolute bottom-10 left-0 right-0 flex items-center justify-center gap-12">
                              <button 
                                onClick={stopCamera}
                                className="p-4 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-colors text-white"
                              >
                                <X className="w-6 h-6" />
                              </button>
                              
                              <button 
                                onClick={capturePhoto}
                                className="group relative w-20 h-20 flex items-center justify-center"
                              >
                                <div className="absolute inset-0 bg-white/20 rounded-full scale-125 group-active:scale-100 transition-transform" />
                                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-2xl group-active:scale-90 transition-transform">
                                  <div className="w-14 h-14 border-2 border-white/20 rounded-full" />
                                </div>
                                <Camera className="absolute w-6 h-6 text-black opacity-0 group-hover:opacity-100 transition-opacity" />
                              </button>
                              
                              <div className="w-14 h-14" /> {/* Spacer */}
                            </div>
                          </motion.div>
                        )}

                        {img && (
                          <motion.div 
                            key="preview"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className={`absolute inset-0 flex items-center justify-center p-2 ${isDrawMode ? 'cursor-crosshair' : ''}`}
                          >
                            <div className="relative inline-block max-w-full max-h-full select-none">
                              <img 
                                src={img} 
                                className="max-w-full max-h-full block rounded-lg shadow-2xl pointer-events-none" 
                                alt="Preview" 
                                referrerPolicy="no-referrer"
                              />
                              
                              {/* Segmentation Masks */}
                              <svg 
                                className="absolute inset-0 w-full h-full pointer-events-none z-10"
                                viewBox="0 0 1000 1000"
                                preserveAspectRatio="none"
                              >
                                <defs>
                                  <filter id={`glow-emerald-${slotIdx}`} x="-20%" y="-20%" width="140%" height="140%">
                                    <feGaussianBlur stdDeviation="4" result="blur" />
                                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                  </filter>
                                  <filter id={`glow-blue-${slotIdx}`} x="-20%" y="-20%" width="140%" height="140%">
                                    <feGaussianBlur stdDeviation="4" result="blur" />
                                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                  </filter>
                                  <filter id={`glow-amber-${slotIdx}`} x="-20%" y="-20%" width="140%" height="140%">
                                    <feGaussianBlur stdDeviation="4" result="blur" />
                                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                  </filter>
                                  <filter id={`glow-red-${slotIdx}`} x="-20%" y="-20%" width="140%" height="140%">
                                    <feGaussianBlur stdDeviation="4" result="blur" />
                                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                  </filter>
                                  <filter id={`glow-purple-${slotIdx}`} x="-20%" y="-20%" width="140%" height="140%">
                                    <feGaussianBlur stdDeviation="4" result="blur" />
                                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                  </filter>
                                  <filter id={`gradcam-blur-${slotIdx}`} x="-50%" y="-50%" width="200%" height="200%">
                                    <feGaussianBlur stdDeviation="15" result="blur" />
                                    <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="gooey" />
                                    <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
                                  </filter>
                                  <radialGradient id={`gradcam-heat-${slotIdx}`} cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                                    {GRAD_CAM_SCHEMES[gradCAMSchemes[0]].colors.map((color, i) => (
                                      <stop 
                                        key={`stop-${slotIdx}-${i}`} 
                                        offset={`${GRAD_CAM_SCHEMES[gradCAMSchemes[0]].stops[i]}%`} 
                                        stopColor={color} 
                                        stopOpacity={0.9 - (i * 0.2)} 
                                      />
                                    ))}
                                    <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                                  </radialGradient>
                                </defs>
                                {showMasks && !isAnalyzing[slotIdx] && results[slotIdx].map((result, idx) => {
                                  if (!result.mask_2d) return null;
                                  const isHovered = hoveredIdx?.imgIdx === slotIdx && hoveredIdx?.itemIdx === idx;
                                  const isSelected = selectedFruit === result;
                                  const points = result.mask_2d.map(([y, x]) => `${x},${y}`).join(' ');
                                  const color = getRipenessColor(result.status, result.isManual);
                                  
                                  let filterId = 'none';
                                  if (isHovered) {
                                    if (result.isManual) filterId = `url(#glow-purple-${slotIdx})`;
                                    else if (['Ripe', 'Firm ripe', 'Soft ripe'].includes(result.status)) filterId = `url(#glow-emerald-${slotIdx})`;
                                    else if (['Unripe', 'Slightly unripe'].includes(result.status)) filterId = `url(#glow-blue-${slotIdx})`;
                                    else if (result.status === 'Overripe') filterId = `url(#glow-amber-${slotIdx})`;
                                    else filterId = `url(#glow-red-${slotIdx})`;
                                  }

                                  return (
                                    <motion.polygon
                                      key={`mask-${slotIdx}-${result.id || idx}`}
                                      points={points}
                                      initial={{ opacity: 0, scale: 0.95 }}
                                      animate={{ 
                                        opacity: isSelected ? Math.min(maskOpacity + 0.4, 1) : (isHovered ? Math.min(maskOpacity + 0.3, 0.9) : maskOpacity),
                                        fill: color,
                                        stroke: color,
                                        strokeWidth: isSelected ? 5 : (isHovered ? 4 : 2),
                                        filter: isSelected ? `url(#glow-emerald-${slotIdx})` : filterId,
                                        scale: isSelected ? [1, 1.03, 1] : (isHovered ? 1.02 : 1)
                                      }}
                                      transition={{ 
                                        opacity: { duration: 0.4 },
                                        scale: isSelected ? { duration: 2, repeat: Infinity, ease: "easeInOut" } : { duration: 0.4 },
                                        strokeWidth: { duration: 0.3 }
                                      }}
                                    />
                                  );
                                })}

                                {/* Grad-CAM Heatmap Overlay */}
                                {showGradCAM && !isAnalyzing[slotIdx] && results[slotIdx].map((result, idx) => {
                                  if (!result.box_2d) return null;
                                  
                                  // If a fruit is selected, only show Grad-CAM for that specific fruit
                                  // If no fruit is selected, show for all to give a global overview
                                  const isSelected = selectedFruit === result;
                                  if (selectedFruit && !isSelected) return null;

                                  const [ymin, xmin, ymax, xmax] = result.box_2d;
                                  const centerX = (xmin + xmax) / 2;
                                  const centerY = (ymin + ymax) / 2;
                                  const width = xmax - xmin;
                                  const height = ymax - ymin;
                                  const radius = Math.max(width, height) * 0.8;
                                  
                                  const clipId = `clip-gradcam-${slotIdx}-${idx}`;

                                  return (
                                    <React.Fragment key={`gradcam-group-${slotIdx}-${result.id || idx}`}>
                                      <defs>
                                        <clipPath id={clipId}>
                                          {result.mask_2d ? (
                                            <polygon points={result.mask_2d.map(([y, x]) => `${x},${y}`).join(' ')} />
                                          ) : (
                                            <rect x={xmin} y={ymin} width={width} height={height} />
                                          )}
                                        </clipPath>
                                      </defs>
                                      <motion.circle
                                        cx={centerX}
                                        cy={centerY}
                                        r={radius}
                                        fill={`url(#gradcam-heat-${slotIdx})`}
                                        clipPath={`url(#${clipId})`}
                                        filter={`url(#gradcam-blur-${slotIdx})`}
                                        initial={{ opacity: 0, scale: 0.5 }}
                                        animate={{ 
                                          opacity: isSelected ? gradCAMOpacity * 1.2 : gradCAMOpacity, 
                                          scale: isSelected ? 1.05 : 1 
                                        }}
                                        exit={{ opacity: 0, scale: 0.5 }}
                                        transition={{ 
                                          duration: 0.5,
                                          delay: isSelected ? 0 : idx * 0.1,
                                          ease: "easeOut"
                                        }}
                                        style={{ mixBlendMode: 'screen' }}
                                      />
                                    </React.Fragment>
                                  );
                                })}
                              </svg>

                              {/* Bounding Boxes */}
                              {!isAnalyzing[slotIdx] && results[slotIdx].map((result, idx) => {
                                if (!result.box_2d) return null;
                                const [ymin, xmin, ymax, xmax] = result.box_2d;
                                const isHovered = hoveredIdx?.imgIdx === slotIdx && hoveredIdx?.itemIdx === idx;
                                const isSnapped = isDrawMode && mousePos?.snappedBoxIdx === idx;
                                const hasDiff = checkDifference(slotIdx, result);
                                const isUnique = isUniqueToImage(slotIdx, result);
                                const color = getRipenessColor(result.status, result.isManual);
                                
                                return (
                                  <motion.div
                                    key={`box-${slotIdx}-${result.id || idx}`}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ 
                                      opacity: 1, 
                                      scale: 1,
                                      borderColor: isHovered || isSnapped ? (isSnapped ? '#a855f7' : color) : (result.isManual ? '#a855f7' : (hasDiff ? '#f59e0b' : (isUnique ? '#60a5fa' : `${color}80`))),
                                      borderWidth: isHovered || isSnapped || hasDiff || isUnique || result.isManual ? 3 : 2,
                                      zIndex: isHovered || isSnapped ? 20 : 10,
                                      boxShadow: isHovered || isSnapped ? `0 0 25px ${isSnapped ? '#a855f7' : color}66` : (hasDiff ? '0 0 15px rgba(245, 158, 11, 0.3)' : (result.isManual ? '0 0 15px rgba(168, 85, 247, 0.3)' : 'none'))
                                    }}
                                    className={`absolute pointer-events-none rounded-sm ${hasDiff ? 'border-dashed' : ''} ${result.isManual ? 'border-double' : ''}`}
                                    style={{
                                      top: `${ymin / 10}%`,
                                      left: `${xmin / 10}%`,
                                      height: `${(ymax - ymin) / 10}%`,
                                      width: `${(xmax - xmin) / 10}%`,
                                    }}
                                  >
                                    <div className="absolute -top-7 left-0 flex items-center gap-1">
                                      <div className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider whitespace-nowrap flex items-center gap-1.5 shadow-lg ${
                                        isHovered ? 'bg-white text-black' : (result.isManual ? 'bg-purple-500 text-white' : (hasDiff ? 'bg-amber-500 text-black' : (isUnique ? 'bg-blue-500 text-white' : (isPositiveStatus(result.status) ? 'bg-emerald-500 text-black' : 'bg-red-500 text-white'))))
                                      }`}>
                                        {result.isManual && <Scan className="w-2.5 h-2.5" />}
                                        {result.fruit}
                                        <span className="opacity-50">•</span>
                                        {result.status}
                                        {hasDiff && <RefreshCw className="w-2.5 h-2.5 animate-spin-slow" />}
                                      </div>
                                      {!result.isManual && (
                                        <div className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-black/80 backdrop-blur-sm border border-white/10 ${isPositiveStatus(result.status) ? 'text-emerald-400' : 'text-red-400'}`}>
                                          {(result.confidence * 100).toFixed(0)}%
                                        </div>
                                      )}
                                    </div>

                                    {/* Hover Tooltip */}
                                    <AnimatePresence>
                                      {isHovered && (
                                        <motion.div
                                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                          animate={{ opacity: 1, y: 0, scale: 1 }}
                                          exit={{ opacity: 0, y: 5, scale: 0.95 }}
                                          className="absolute top-full left-0 mt-2 w-48 p-3 bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl backdrop-blur-md z-[100] pointer-events-none"
                                        >
                                          <div className="flex items-center gap-2 mb-1.5">
                                            <div className={`w-1.5 h-1.5 rounded-full ${result.isManual ? 'bg-purple-500' : 'bg-emerald-500'}`} />
                                            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
                                              {result.isManual ? (language === 'en' ? 'Manual Note' : 'บันทึกเพิ่มเติม') : (language === 'en' ? 'AI Reasoning' : 'การวิเคราะห์โดย AI')}
                                            </span>
                                          </div>
                                          <div className="flex items-center justify-between mb-1">
                                            <p className="text-xs font-bold text-white capitalize flex items-center gap-1.5">
                                              {(() => {
                                                const fruit = FRUIT_TYPES.find(f => f.id === result.fruit.toLowerCase());
                                                if (fruit?.icon.startsWith('http') || fruit?.icon.startsWith('/')) {
                                                  return <img src={fruit.icon} alt={fruit.name} className="w-4 h-4 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" referrerPolicy="no-referrer" />;
                                                }
                                                return <span>{fruit?.icon}</span>;
                                              })()}
                                              {result.fruit}
                                            </p>
                                            <span className="text-[10px] font-bold text-zinc-500">
                                              {(result.confidence * 100).toFixed(0)}%
                                            </span>
                                          </div>
                                          <div className="mb-2">
                                            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider ${getStatusColor(result.status)}`}>
                                              {result.status}
                                            </span>
                                          </div>
                                          <p className="text-[10px] text-zinc-400 leading-relaxed italic">
                                            "{result.explanation}"
                                          </p>
                                          <div className="absolute -top-1 left-4 w-2 h-2 bg-zinc-900 border-t border-l border-white/10 rotate-45" />
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </motion.div>
                                );
                              })}

                              {/* Drawing Box */}
                              {drawingBox && (
                                <div 
                                  className="absolute border-2 border-purple-500 bg-purple-500/20 pointer-events-none z-40"
                                  style={{
                                    top: `${Math.min(drawingBox.start.y, drawingBox.end.y) / 10}%`,
                                    left: `${Math.min(drawingBox.start.x, drawingBox.end.x) / 10}%`,
                                    height: `${Math.abs(drawingBox.end.y - drawingBox.start.y) / 10}%`,
                                    width: `${Math.abs(drawingBox.end.x - drawingBox.start.x) / 10}%`
                                  }}
                                />
                              )}

                              {/* Drawing Polygon */}
                              {drawingPolygon.length > 0 && (
                                <svg className="absolute inset-0 w-full h-full pointer-events-none z-40" viewBox="0 0 1000 1000" preserveAspectRatio="none">
                                  <polyline
                                    points={drawingPolygon.map(p => `${p.x},${p.y}`).join(' ')}
                                    fill="none"
                                    stroke="#a855f7"
                                    strokeWidth="3"
                                    strokeDasharray="5,5"
                                  />
                                  {/* Line to current mouse pos */}
                                  {mousePos && (
                                    <line 
                                      x1={drawingPolygon[drawingPolygon.length - 1].x}
                                      y1={drawingPolygon[drawingPolygon.length - 1].y}
                                      x2={mousePos.x}
                                      y2={mousePos.y}
                                      stroke="#a855f7"
                                      strokeWidth="2"
                                      strokeDasharray="5,5"
                                      opacity="0.5"
                                    />
                                  )}
                                  {drawingPolygon.map((p, i) => (
                                    <circle key={`drawing-point-${slotIdx}-${i}-${p.x}-${p.y}`} cx={p.x} cy={p.y} r="4" fill="#a855f7" />
                                  ))}
                                </svg>
                              )}

                              {/* Snap Guides & Indicators */}
                              {isDrawMode && (
                                <>
                                  {snapGuides.x !== null && (
                                    <div 
                                      className="absolute top-0 bottom-0 w-px bg-purple-400/50 border-l border-dashed border-purple-400/50 pointer-events-none z-50"
                                      style={{ left: `${snapGuides.x / 10}%` }}
                                    />
                                  )}
                                  {snapGuides.y !== null && (
                                    <div 
                                      className="absolute left-0 right-0 h-px bg-purple-400/50 border-t border-dashed border-purple-400/50 pointer-events-none z-50"
                                      style={{ top: `${snapGuides.y / 10}%` }}
                                    />
                                  )}
                                  
                                  {/* Snap Point Indicator */}
                                  {(snapGuides.x !== null || snapGuides.y !== null || (isDrawMode && mousePos)) && (
                                    <div 
                                      className={`absolute w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[60] transition-transform duration-75 ${
                                        snapGuides.x !== null || snapGuides.y !== null 
                                          ? 'bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.8)] scale-125' 
                                          : 'bg-white/30 border border-white/20'
                                      }`}
                                      style={{ 
                                        left: `${(snapGuides.x ?? (drawingBox?.end.x ?? mousePos?.x ?? 0)) / 10}%`, 
                                        top: `${(snapGuides.y ?? (drawingBox?.end.y ?? mousePos?.y ?? 0)) / 10}%` 
                                      }}
                                    />
                                  )}
                                </>
                              )}
                            </div>

                           {isAnalyzing[slotIdx] && (
                              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center rounded-3xl z-50">
                                <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin mb-2" />
                                <p className="text-sm font-medium animate-pulse">{t.analyzing}</p>
                                {analysisQueue.length > 0 && analysisQueue[0].slotIdx !== slotIdx && (
                                  <p className="text-[10px] text-zinc-400 mt-2 uppercase tracking-widest font-black">
                                    {language === 'en' ? 'In Queue...' : 'รอคิว...'}
                                  </p>
                                )}
                              </div>
                            )}

                            {!isAnalyzing[slotIdx] && analysisQueue.some(task => task.slotIdx === slotIdx) && (
                              <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center rounded-3xl z-50">
                                <Clock className="w-8 h-8 text-amber-500 animate-pulse mb-2" />
                                <p className="text-sm font-medium text-amber-500">{language === 'en' ? 'Queued' : 'อยู่ในคิว'}</p>
                                <p className="text-[10px] text-zinc-400 mt-1 uppercase tracking-widest font-black">
                                  {language === 'en' ? 'Waiting for previous task' : 'กำลังรอคิวก่อนหน้า'}
                                </p>
                              </div>
                            )}
                            
                            {!isComparisonMode && (
                              <div className="absolute top-4 right-4 flex gap-2 z-30">
                                <button 
                                  onClick={() => saveImage(slotIdx)}
                                  className="p-2 bg-black/60 hover:bg-black/80 rounded-full backdrop-blur-md transition-colors text-emerald-500"
                                  title="Save to Gallery"
                                >
                                  <Download className="w-5 h-5" />
                                </button>
                                <button 
                                  onClick={() => reset(slotIdx)}
                                  className="p-2 bg-black/60 hover:bg-black/80 rounded-full backdrop-blur-md transition-colors"
                                >
                                  <RefreshCw className="w-5 h-5" />
                                </button>
                              </div>
                            )}

                            {isComparisonMode && (
                              <button 
                                onClick={() => saveImage(slotIdx)}
                                className="absolute top-4 right-4 p-2 bg-black/60 hover:bg-black/80 rounded-full backdrop-blur-md transition-colors text-emerald-500 z-30"
                                title="Save to Gallery"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Fruit Types Grid */}
            {!isComparisonMode && (
              <div className="grid grid-cols-5 gap-3">
                {FRUIT_TYPES.map((fruit) => (
                  <div key={fruit.id} className="bg-zinc-900/50 border border-white/5 p-3 rounded-2xl flex flex-col items-center gap-2 group hover:bg-zinc-800/50 transition-colors">
                    <div className="w-8 h-8 flex items-center justify-center group-hover:scale-110 transition-transform">
                      {fruit.icon.startsWith('http') || fruit.icon.startsWith('/') ? (
                        <img src={fruit.icon} alt={fruit.name} className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="text-2xl">{fruit.icon}</span>
                      )}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">{fruit.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className={`${isComparisonMode ? 'grid grid-cols-1 md:grid-cols-2 gap-6' : 'lg:col-span-5'} space-y-6`}>
            {results.map((imgResults, imgIdx) => {
              if (!isComparisonMode && imgIdx > 0) return null;
              
              return (
                <div key={imgIdx} className="bg-zinc-900/50 border border-white/5 rounded-3xl p-6 h-full min-h-[400px] backdrop-blur-xl transition-colors duration-300">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                      <Scan className="w-5 h-5 text-emerald-500" />
                      {isComparisonMode ? `${t.report} Slot ${imgIdx + 1}` : t.report}
                    </h2>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => setShowQuickView(!showQuickView)}
                        className={`p-1.5 rounded-lg transition-colors ${showQuickView ? 'bg-emerald-500/20 text-emerald-500' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
                        title={showQuickView ? "Hide Quick View" : "Show Quick View"}
                      >
                        <Info className="w-4 h-4" />
                      </button>
                      {imgResults.length > 1 && (
                        <button 
                          onClick={() => analyzeBatch(imgIdx)}
                          disabled={isGeneratingSummary}
                          className="flex items-center gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider transition-all border border-emerald-500/20 disabled:opacity-50"
                        >
                          {isGeneratingSummary ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Zap className="w-3 h-3" />
                          )}
                          {t.analyzeBatch}
                        </button>
                      )}
                      {imgResults.length > 0 && (
                        <button 
                          onClick={() => exportToCSV(imgIdx)}
                          className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider transition-all border border-white/5"
                          title="Export to CSV"
                        >
                          <FileText className="w-3 h-3" />
                          {t.export}
                        </button>
                      )}
                      {imgResults.length > 0 && (
                        <span className="bg-emerald-500/10 text-emerald-500 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                          {imgResults.length} {t.detected}
                        </span>
                      )}
                    </div>
                  </div>

                  {imgResults.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                      {/* Quality Score Card */}
                      <div className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col items-center justify-center relative overflow-hidden group">
                        <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-4">{t.qualityScore}</span>
                        <div className="relative">
                          <svg className="w-32 h-32 transform -rotate-90">
                            <circle
                              cx="64"
                              cy="64"
                              r="58"
                              stroke="currentColor"
                              strokeWidth="8"
                              fill="transparent"
                              className="text-white/5"
                            />
                            <motion.circle
                              cx="64"
                              cy="64"
                              r="58"
                              stroke="currentColor"
                              strokeWidth="8"
                              fill="transparent"
                              strokeDasharray={364}
                              initial={{ strokeDashoffset: 364 }}
                              animate={{ strokeDashoffset: 364 - (364 * calculateQualityScore(imgResults)) / 100 }}
                              transition={{ duration: 1.5, ease: "easeOut" }}
                              className="text-emerald-500"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-3xl font-black text-white">{calculateQualityScore(imgResults)}</span>
                            <span className="text-[10px] font-bold text-emerald-500/70">/ 100</span>
                          </div>
                        </div>
                        <div className="mt-4 flex items-center gap-2">
                          <Zap className="w-3 h-3 text-emerald-500" />
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{t.realtimeGrade}</span>
                        </div>
                      </div>

                      {/* Distribution Chart Card */}
                      <div className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col relative overflow-hidden">
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-4">{t.distribution}</span>
                        <div className="h-40 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={getChartData(imgResults)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                              <XAxis 
                                dataKey="name" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fill: '#71717a', fontSize: 9, fontWeight: 700 }}
                                interval={0}
                              />
                              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 9 }} />
                              <Tooltip 
                                contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '10px' }}
                                itemStyle={{ color: '#fff' }}
                                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                              />
                              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                {getChartData(imgResults).map((entry) => (
                                  <Cell key={`cell-${entry.name}`} fill={entry.color} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-4 relative">
                    {imgResults.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {(() => {
                          const counts = imgResults.reduce((acc, curr) => {
                            const status = curr.status;
                            if (status === 'Ripe' || status === 'Firm ripe' || status === 'Soft ripe') acc.ripe++;
                            else if (status === 'Unripe' || status === 'Slightly unripe') acc.unripe++;
                            else if (status === 'Overripe') acc.overripe++;
                            else if (status === 'Damaged' || status === 'Bruised') acc.damaged++;
                            return acc;
                          }, { ripe: 0, unripe: 0, overripe: 0, damaged: 0 });

                          const summaryItems = [
                            { id: 'ripe', label: t.ripe, count: counts.ripe, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                            { id: 'unripe', label: t.unripe, count: counts.unripe, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                            { id: 'overripe', label: t.overripe, count: counts.overripe, color: 'text-amber-500', bg: 'bg-amber-500/10' },
                            { id: 'damaged', label: t.damaged, count: counts.damaged, color: 'text-red-500', bg: 'bg-red-500/10' }
                          ];

                          return summaryItems.map((item) => (
                            <div key={item.id} className={`flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/5 ${item.bg}`}>
                              <span className={`text-[10px] font-black uppercase tracking-widest ${item.color}`}>{item.label}</span>
                              <span className="text-xs font-bold text-white">{item.count}</span>
                            </div>
                          ));
                        })()}
                        <div className="flex-1" />
                        <button 
                          onClick={() => setShowRipenessGuide(true)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/5 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:bg-white/10 transition-colors"
                        >
                          <Info className="w-3 h-3" />
                          {language === 'en' ? 'Ripeness Guide' : 'คู่มือความสุก'}
                        </button>
                      </div>
                    )}
                    <AnimatePresence mode="popLayout">
                      {imgResults.length === 0 && !isAnalyzing[imgIdx] && !errors[imgIdx] && (
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex flex-col items-center justify-center py-20 text-center"
                        >
                          <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
                            <Info className="w-10 h-10 text-zinc-600" />
                          </div>
                          <p className="text-zinc-400 font-bold text-lg">{t.noData}</p>
                          <p className="text-zinc-500 text-sm mt-2 max-w-xs">{language === 'en' ? 'Upload or capture an image to start the analysis.' : 'อัปโหลดหรือถ่ายภาพเพื่อเริ่มการวิเคราะห์'}</p>
                        </motion.div>
                      )}

                      {errors[imgIdx] && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex flex-col items-center justify-center py-12 px-6 bg-red-500/10 border border-red-500/20 rounded-[2rem] text-center relative overflow-hidden"
                        >
                          {(() => {
                            const errorDetails = getErrorDetails(errors[imgIdx]);
                            if (!errorDetails) return null;
                            const { title, message, sugg, icon: Icon } = errorDetails;

                            return (
                              <>
                                <div className="absolute top-0 right-0 p-4">
                                  <button 
                                    onClick={() => {
                                      navigator.clipboard.writeText(`${title}: ${message}${sugg ? `\nSuggestion: ${sugg}` : ''}`);
                                      showToast(language === 'en' ? 'Error copied to clipboard' : 'คัดลอกข้อผิดพลาดแล้ว', 'info');
                                    }}
                                    className="p-2 bg-white/5 hover:bg-white/10 rounded-xl transition-colors text-zinc-500 hover:text-white"
                                    title={language === 'en' ? 'Copy Error' : 'คัดลอกข้อผิดพลาด'}
                                  >
                                    <Copy className="w-4 h-4" />
                                  </button>
                                </div>
                                <div className="w-16 h-16 bg-red-500/20 rounded-2xl flex items-center justify-center mb-4">
                                  <Icon className="w-8 h-8 text-red-500" />
                                </div>
                                <h3 className="text-lg font-black text-white mb-2">
                                  {title}
                                </h3>
                                <div className="space-y-2 mb-6 max-w-xs">
                                  <p className="text-red-400 text-sm font-bold">{message}</p>
                                  {sugg && (
                                    <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                                      <p className="text-zinc-400 text-[11px] leading-relaxed">
                                        <span className="text-emerald-500 font-black uppercase tracking-widest text-[9px] block mb-1">
                                          {language === 'en' ? 'Suggestion' : 'คำแนะนำ'}
                                        </span>
                                        {sugg}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </>
                            );
                          })()}
                          <button 
                            onClick={() => images[imgIdx] && enqueueAnalysis(images[imgIdx]!, imgIdx)}
                            className="px-6 py-3 bg-red-500 text-white rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20"
                          >
                            {t.tryAgain}
                          </button>
                        </motion.div>
                      )}

                      {imgResults.length > 0 && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8"
                        >
                          <div className="p-5 bg-white/5 border border-white/5 rounded-[2rem] backdrop-blur-sm">
                            <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">{language === 'en' ? 'Total' : 'ทั้งหมด'}</div>
                            <div className="text-3xl font-black text-white tracking-tighter">{imgResults.length}</div>
                          </div>
                          {['Ripe', 'Unripe', 'Damaged'].map(status => {
                            const count = imgResults.filter(r => r.status === status).length;
                            if (count === 0) return null;
                            return (
                              <div key={status} className="p-5 bg-white/5 border border-white/5 rounded-[2rem] backdrop-blur-sm">
                                <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">{status}</div>
                                <div className={`text-3xl font-black tracking-tighter ${getStatusDotColor(status).replace('bg-', 'text-')}`}>{count}</div>
                              </div>
                            );
                          })}
                        </motion.div>
                      )}

                      {/* AI Accuracy Feedback */}
                      {imgResults.length > 0 && lastScanIds[imgIdx] && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mb-8 p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-[2rem] backdrop-blur-sm"
                        >
                          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-emerald-500/20 rounded-2xl flex items-center justify-center">
                                <Zap className="w-6 h-6 text-emerald-500" />
                              </div>
                              <div>
                                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                                  {language === 'en' ? 'AI Accuracy Feedback' : 'คำติชมความแม่นยำของ AI'}
                                </h3>
                                <p className="text-xs text-zinc-500 mt-1">
                                  {language === 'en' 
                                    ? 'Was this analysis accurate? Your feedback helps us improve.' 
                                    : 'การวิเคราะห์นี้แม่นยำหรือไม่? คำติชมของคุณช่วยให้เราพัฒนาได้ดียิ่งขึ้น'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              {(() => {
                                const scan = history.find(h => h.id === lastScanIds[imgIdx]);
                                const currentFeedback = scan?.feedback;

                                return (
                                  <>
                                    <button
                                      onClick={() => updateFeedback(lastScanIds[imgIdx]!, 'accurate')}
                                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                                        currentFeedback === 'accurate'
                                          ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                                          : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white border border-white/5'
                                      }`}
                                    >
                                      <ThumbsUp className={`w-3.5 h-3.5 ${currentFeedback === 'accurate' ? 'fill-current' : ''}`} />
                                      {language === 'en' ? 'Accurate' : 'แม่นยำ'}
                                    </button>
                                    <button
                                      onClick={() => updateFeedback(lastScanIds[imgIdx]!, 'inaccurate')}
                                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                                        currentFeedback === 'inaccurate'
                                          ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
                                          : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white border border-white/5'
                                      }`}
                                    >
                                      <ThumbsDown className={`w-3.5 h-3.5 ${currentFeedback === 'inaccurate' ? 'fill-current' : ''}`} />
                                      {language === 'en' ? 'Inaccurate' : 'ไม่แม่นยำ'}
                                    </button>
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {imgResults.length > 0 && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex flex-col gap-4 mb-8 px-2"
                        >
                          <div className="flex flex-wrap items-center gap-3 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 whitespace-nowrap">{language === 'en' ? 'Filter' : 'กรอง'}:</span>
                            <button 
                              onClick={() => setResultsFilter('all')}
                              className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${resultsFilter === 'all' ? 'bg-emerald-500 text-black' : 'bg-white/5 text-zinc-500 hover:text-zinc-300'}`}
                            >
                              All
                            </button>
                            {Array.from(new Set(imgResults.map(r => r.fruit))).sort().map(fruit => (
                              <button 
                                key={fruit}
                                onClick={() => setResultsFilter(fruit)}
                                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${resultsFilter === fruit ? 'bg-emerald-500 text-black' : 'bg-white/5 text-zinc-500 hover:text-zinc-300'}`}
                              >
                                {fruit}
                              </button>
                            ))}
                          </div>
                          
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{language === 'en' ? 'Group' : 'กลุ่ม'}:</span>
                              <div className="flex items-center bg-white/5 rounded-xl p-1 border border-white/5">
                                {(['none', 'fruit', 'status'] as const).map(group => (
                                  <button 
                                    key={group}
                                    onClick={() => setResultsGrouping(group)}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${resultsGrouping === group ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                                  >
                                    {group}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{language === 'en' ? 'Sort' : 'เรียง'}:</span>
                              <div className="flex items-center bg-white/5 rounded-xl p-1 border border-white/5">
                                {(['confidence', 'fruit', 'status'] as const).map(sort => (
                                  <button 
                                    key={sort}
                                    onClick={() => setResultsSort(sort)}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${resultsSort === sort ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                                  >
                                    {sort}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {getGroupedResults(imgResults).map((group, gIdx) => (
                        <div key={group.name || gIdx} className="space-y-4 mb-8">
                          {group.name && (
                            <div className="flex items-center gap-3 px-2">
                              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-black/40 px-3 py-1 rounded-full border border-white/5">
                                {group.name}
                              </span>
                              <div className="h-px flex-1 bg-gradient-to-r from-white/10 via-white/10 to-transparent" />
                            </div>
                          )}
                          <div className="grid grid-cols-1 gap-4">
                            {group.items.map((result, itemIdx) => {
                              const isUnique = isUniqueToImage(imgIdx, result);
                              const isDiff = checkDifference(imgIdx, result);
                              const isSelected = selectedFruit === result;
                              const originalIdx = result.originalIdx;

                              return (
                                <motion.div
                                  key={`${result.fruit}-${originalIdx}`}
                                  initial={{ opacity: 0, y: 20 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: itemIdx * 0.05 }}
                                  onMouseEnter={() => setHoveredIdx({ imgIdx, itemIdx: originalIdx })}
                                  onMouseLeave={() => setHoveredIdx(null)}
                                  onClick={() => setSelectedFruit(isSelected ? null : result)}
                                  className={`group p-5 bg-white/5 border-[1.5px] rounded-3xl transition-all duration-300 cursor-pointer relative overflow-hidden ${
                                    isSelected 
                                      ? 'border-emerald-500 shadow-xl shadow-emerald-500/10 ring-1 ring-emerald-500/50' 
                                      : (result.isManual ? 'border-purple-500/30 bg-purple-500/5' : (isDiff ? 'border-amber-500/30 bg-amber-500/5' : (isUnique ? 'border-blue-500/30 bg-blue-500/5' : 'border-white/5 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-black/5')))
                                  }`}
                                >
                            {isSelected && (
                              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-[4rem] -mr-8 -mt-8 transition-all" />
                            )}
                            
                            {isDiff && (
                              <div className="absolute top-0 right-0 bg-amber-500 text-black text-[8px] font-black px-3 py-1 uppercase tracking-widest rounded-bl-xl shadow-sm z-20">
                                {language === 'en' ? 'Mismatch' : 'ไม่ตรงกัน'}
                              </div>
                            )}
                            {isUnique && (
                              <div className="absolute top-0 right-0 bg-blue-500 text-white text-[8px] font-black px-3 py-1 uppercase tracking-widest rounded-bl-xl shadow-sm z-20">
                                {language === 'en' ? 'Unique' : 'เฉพาะรูปนี้'}
                              </div>
                            )}
                            {result.isManual && (
                              <div className="absolute top-0 right-0 bg-purple-500 text-white text-[8px] font-black px-3 py-1 uppercase tracking-widest rounded-bl-xl shadow-sm z-20">
                                {language === 'en' ? 'Manual' : 'บันทึกเอง'}
                              </div>
                            )}

                            {(() => {
                              const conf = getConfidenceLevel(result.confidence);
                              return (
                                <div className={`absolute top-0 left-0 ${conf.bg} ${conf.color} text-[8px] font-black px-3 py-1 uppercase tracking-widest rounded-br-xl border-b border-r ${conf.border} z-20`}>
                                  {conf.label} {language === 'en' ? 'Confidence' : 'ความมั่นใจ'}
                                </div>
                              );
                            })()}

                            <div className="flex items-center justify-between relative z-10">
                              <div className="flex items-center gap-4">
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-inner transition-transform group-hover:scale-110 duration-500 relative overflow-hidden ${
                                  isPositiveStatus(result.status) ? 'bg-emerald-500/10' : 'bg-red-500/10'
                                }`}>
                                  <div className={`absolute inset-0 opacity-10 blur-xl ${(() => {
                                    const fruit = FRUIT_TYPES.find(f => f.id === result.fruit.toLowerCase());
                                    return fruit?.color || 'bg-emerald-500';
                                  })()}`} />
                                  {(() => {
                                    const fruit = FRUIT_TYPES.find(f => f.id === result.fruit.toLowerCase());
                                    if (fruit?.icon.startsWith('http') || fruit?.icon.startsWith('/')) {
                                      return <img src={fruit.icon} alt={fruit.name} className="w-8 h-8 object-contain relative z-10 drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]" referrerPolicy="no-referrer" />;
                                    }
                                    return <span className="relative z-10">{fruit?.icon || '🍎'}</span>;
                                  })()}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <h3 className="font-black text-white text-lg capitalize tracking-tight">{result.fruit}</h3>
                                    <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${getStatusColor(result.status)}`}>
                                      {result.status}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full animate-pulse ${getStatusDotColor(result.status)}`} />
                                    <div className="flex flex-col gap-1">
                                      <div className="flex items-center gap-2">
                                        <div className="w-24 h-1 bg-white/10 rounded-full overflow-hidden">
                                          <motion.div 
                                            initial={{ width: 0 }}
                                            animate={{ width: `${result.confidence * 100}%` }}
                                            className={`h-full ${isPositiveStatus(result.status) ? 'bg-emerald-500' : 'bg-red-500'}`}
                                          />
                                        </div>
                                        <span className="text-[9px] font-bold text-zinc-500">
                                          {t.confidence}: {(result.confidence * 100).toFixed(0)}%
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <div className="w-24 h-1 bg-white/5 rounded-full overflow-hidden">
                                          <motion.div 
                                            initial={{ width: 0 }}
                                            animate={{ width: `${(() => {
                                              const scores: Record<string, number> = {
                                                'Ripe': 100, 'Soft ripe': 90, 'Firm ripe': 80,
                                                'Slightly unripe': 60, 'Unripe': 40, 'Overripe': 20,
                                                'Bruised': 10, 'Damaged': 0, 'Manual': 50
                                              };
                                              return scores[result.status] || 0;
                                            })()}%` }}
                                            className="h-full bg-blue-500"
                                          />
                                        </div>
                                        <span className="text-[9px] font-bold text-zinc-500">
                                          {language === 'en' ? 'Ripeness' : 'ความสุก'}: {(() => {
                                              const scores: Record<string, number> = {
                                                'Ripe': 100, 'Soft ripe': 90, 'Firm ripe': 80,
                                                'Slightly unripe': 60, 'Unripe': 40, 'Overripe': 20,
                                                'Bruised': 10, 'Damaged': 0, 'Manual': 50
                                              };
                                              return scores[result.status] || 0;
                                            })()}%
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-4 relative z-10">
                                <div className="text-right">
                                  <div className="text-3xl font-black text-white tracking-tighter">
                                    {(result.confidence * 100).toFixed(0)}<span className="text-xs text-zinc-400 ml-0.5">%</span>
                                  </div>
                                  <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">{t.confidence}</div>
                                </div>
                                {result.isManual && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteAnnotation(imgIdx, result.id!);
                                    }}
                                    className="p-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-2xl transition-all hover:scale-110 active:scale-95 border border-red-500/20"
                                    title={language === 'en' ? 'Delete Annotation' : 'ลบการบันทึก'}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                            
                            <AnimatePresence>
                              {(isSelected || expandedIdxs.has(`${imgIdx}-${originalIdx}`)) && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden"
                                >
                                  <div className="pt-6 mt-6 border-t border-white/5 space-y-5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                      <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                          <Info className="w-3 h-3 text-zinc-400" />
                                          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">{t.explanation}</span>
                                        </div>
                                        <p className="text-[12px] text-zinc-400 leading-relaxed italic">
                                          "{result.explanation}"
                                        </p>
                                      </div>
                                      <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                          <Zap className="w-3 h-3 text-emerald-500" />
                                          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">{t.recommendation}</span>
                                        </div>
                                        <div className="p-4 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
                                          <p className="text-[12px] text-emerald-400 font-bold leading-tight">
                                            {isPositiveStatus(result.status) 
                                              ? (language === 'en' ? 'Optimal ripeness detected. Ready for immediate consumption or premium sale.' : 'ตรวจพบความสุกที่เหมาะสม พร้อมสำหรับการบริโภคหรือจำหน่ายในราคาสูง')
                                              : (language === 'en' ? 'Suboptimal condition. Monitor closely or process immediately to avoid waste.' : 'สภาพไม่เหมาะสม ควรติดตามอย่างใกล้ชิดหรือแปรรูปทันทีเพื่อลดการสูญเสีย')}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                    
                                    <div className="flex items-center justify-between pt-2">
                                      <div className="flex gap-2">
                                        {['Surface', 'Color', 'Texture'].map(tag => (
                                          <span key={tag} className="px-3 py-1.5 bg-white/5 text-[9px] font-black text-zinc-500 uppercase tracking-widest rounded-xl">
                                            {tag}
                                          </span>
                                        ))}
                                      </div>
                                      <button className="flex items-center gap-2 text-[10px] font-black text-emerald-500 uppercase tracking-widest hover:text-emerald-600 transition-colors group/btn">
                                        {t.learnMore}
                                        <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-1 transition-transform" />
                                      </button>
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </AnimatePresence>

                    {imgResults.length > 0 && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="pt-6 mt-6 border-t border-white/5"
                      >
                        <button 
                          onClick={() => exportToCSV(imgIdx)}
                          className="w-full flex items-center justify-center gap-3 py-4 bg-emerald-500 text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/20 group"
                        >
                          <Download className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
                          Download CSV Report
                        </button>
                      </motion.div>
                    )}

                    {/* AI Accuracy Feedback Prompt */}
                    {imgResults.length > 0 && !isAnalyzing[imgIdx] && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 p-4 bg-white/5 border border-white/5 rounded-2xl backdrop-blur-sm"
                      >
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                                <Zap className="w-3.5 h-3.5 text-emerald-500" />
                              </div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                                {language === 'en' ? 'Help us improve' : 'ช่วยเราพัฒนา'}
                              </span>
                            </div>
                            {feedbackStatus[imgIdx] && (
                              <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                {language === 'en' ? 'Feedback Received' : 'ได้รับคำติชมแล้ว'}
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center justify-between gap-4">
                            <p className="text-[11px] font-bold text-zinc-300 leading-tight">
                              {language === 'en' 
                                ? 'How accurate was this analysis?' 
                                : 'การวิเคราะห์นี้แม่นยำเพียงใด?'}
                            </p>
                            <div className="flex gap-2">
                              <button 
                                onClick={() => setFeedbackStatus(prev => ({ ...prev, [imgIdx]: 'accurate' }))}
                                disabled={!!feedbackStatus[imgIdx]}
                                className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${
                                  feedbackStatus[imgIdx] === 'accurate'
                                    ? 'bg-emerald-500 text-black'
                                    : 'bg-white/10 text-zinc-400 hover:text-white disabled:opacity-50'
                                }`}
                              >
                                <ThumbsUp className="w-3 h-3" />
                                {language === 'en' ? 'Accurate' : 'แม่นยำ'}
                              </button>
                              <button 
                                onClick={() => setFeedbackStatus(prev => ({ ...prev, [imgIdx]: 'inaccurate' }))}
                                disabled={!!feedbackStatus[imgIdx]}
                                className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${
                                  feedbackStatus[imgIdx] === 'inaccurate'
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-white/10 text-zinc-400 hover:text-white disabled:opacity-50'
                                }`}
                              >
                                <ThumbsDown className="w-3 h-3" />
                                {language === 'en' ? 'Inaccurate' : 'ไม่แม่นยำ'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </main>

        {/* History Modal */}
        <AnimatePresence>
          {showHistoryModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowHistoryModal(false)}
                className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
          >
            <div className="p-8 border-b border-white/5 flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black tracking-tight flex items-center gap-3 text-white">
                    <History className="w-6 h-6 text-emerald-500" />
                    {t.history}
                  </h2>
                  <p className="text-zinc-400 text-sm">{language === 'en' ? 'Your last 50 quality analysis reports.' : 'รายงานการวิเคราะห์คุณภาพ 50 รายการล่าสุดของคุณ'}</p>
                </div>
                <div className="flex items-center gap-3">
                  {history.length > 0 && (
                    <button 
                      onClick={clearHistory}
                      className="text-[10px] font-black uppercase tracking-widest text-rose-500 hover:text-rose-400 transition-colors"
                    >
                      {t.clearHistory}
                    </button>
                  )}
                  <button 
                    onClick={() => setShowHistoryModal(false)}
                    className="p-2 hover:bg-white/5 rounded-full transition-colors"
                  >
                    <RefreshCw className="w-5 h-5 rotate-45 text-zinc-400" />
                  </button>
                </div>
              </div>

              {history.length > 0 && (
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2 bg-white/5 rounded-xl p-1 border border-white/10">
                    <button 
                      onClick={() => setHistorySort('newest')}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${historySort === 'newest' ? 'bg-emerald-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Newest
                    </button>
                    <button 
                      onClick={() => setHistorySort('oldest')}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${historySort === 'oldest' ? 'bg-emerald-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Oldest
                    </button>
                    <button 
                      onClick={() => setHistorySort('count')}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${historySort === 'count' ? 'bg-emerald-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Count
                    </button>
                  </div>

                    <div className="flex items-center gap-2 bg-white/5 rounded-xl p-1 border border-white/10 overflow-x-auto max-w-full no-scrollbar">
                      <button 
                        onClick={() => setHistoryFilter('all')}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${historyFilter === 'all' ? 'bg-blue-500 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                      >
                        All Fruits
                      </button>
                      {Array.from(new Set(history.flatMap(h => h.results.map(r => r.fruit.toLowerCase())))).sort().map(fruit => (
                        <button 
                          key={fruit}
                          onClick={() => setHistoryFilter(fruit)}
                          className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${historyFilter === fruit ? 'bg-blue-500 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                        >
                          {fruit}
                        </button>
                      ))}
                    </div>
                </div>
              )}
            </div>

            <div className="p-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
              {history.length === 0 ? (
                <div className="py-20 text-center">
                  <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                    <History className="w-8 h-8 text-zinc-500" />
                  </div>
                  <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">{t.noHistory}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {history
                    .filter(item => historyFilter === 'all' || item.results.some(r => r.fruit === historyFilter))
                    .sort((a, b) => {
                      if (historySort === 'newest') return b.timestamp - a.timestamp;
                      if (historySort === 'oldest') return a.timestamp - b.timestamp;
                      if (historySort === 'count') return b.results.length - a.results.length;
                      return 0;
                    })
                    .map((item) => (
                    <div 
                      key={item.id}
                      className={`group bg-black/40 border rounded-2xl p-4 flex items-center gap-4 transition-all cursor-pointer ${batchSelection.includes(item.id) ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/5 hover:border-emerald-500/30'}`}
                      onClick={() => {
                        if (isComparisonMode) {
                          const emptySlot = images.findIndex(img => img === null);
                          const targetSlot = emptySlot !== -1 ? emptySlot : 0;
                          
                          const newImages = [...images];
                          newImages[targetSlot] = item.image;
                          setImages(newImages);
                          
                          const newResults = [...results];
                          newResults[targetSlot] = item.results;
                          pushToHistory(newResults);
                          
                          setShowHistoryModal(false);
                        } else {
                          const newImages = [...images];
                          newImages[0] = item.image;
                          setImages(newImages);
                          
                          const newResults = [...results];
                          newResults[0] = item.results;
                          pushToHistory(newResults);
                          
                          setShowHistoryModal(false);
                          setIsComparisonMode(false);
                        }
                      }}
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-white/5 flex-shrink-0 relative">
                        <img src={item.image} className="w-full h-full object-cover" alt="Scan" referrerPolicy="no-referrer" />
                        {batchSelection.includes(item.id) && (
                          <div className="absolute inset-0 bg-emerald-500/40 flex items-center justify-center">
                            <Check className="w-8 h-8 text-black" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 flex items-center gap-2">
                            {(() => {
                              const d = new Date(item.timestamp);
                              return isNaN(d.getTime()) ? '---' : `${d.toLocaleDateString()} • ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
                            })()}
                            {item.location && (
                              <span className="flex items-center gap-1 text-blue-500">
                                <MapPin className="w-2.5 h-2.5" />
                                {item.location.address || `${item.location.lat.toFixed(4)}, ${item.location.lng.toFixed(4)}`}
                              </span>
                            )}
                          </span>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                if (batchSelection.includes(item.id)) {
                                  setBatchSelection(batchSelection.filter(id => id !== item.id));
                                } else {
                                  setBatchSelection([...batchSelection, item.id]);
                                }
                              }}
                              className={`p-1.5 rounded-lg transition-all ${batchSelection.includes(item.id) ? 'bg-emerald-500 text-black' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
                              title={batchSelection.includes(item.id) ? t.selected : t.select}
                            >
                              {batchSelection.includes(item.id) ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                            </button>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                removeFromHistory(item.id);
                              }}
                              className="p-1.5 opacity-0 group-hover:opacity-100 hover:bg-rose-500/10 hover:text-rose-500 rounded-lg transition-all"
                            >
                              <RefreshCw className="w-3.5 h-3.5 rotate-45" />
                            </button>
                          </div>
                        </div>
                        <h4 className="text-sm font-bold mb-1 truncate text-white">
                          {item.results.length} Fruits Detected
                        </h4>
                        <div className="flex flex-wrap gap-1 mb-2">
                          {Array.from(new Set(item.results.map(r => r.fruit.toLowerCase()))).slice(0, 3).map((fruit) => (
                            <span key={`history-fruit-${item.id}-${fruit}`} className="text-[9px] font-black px-1.5 py-0.5 bg-white/5 rounded uppercase tracking-wider text-zinc-500">
                              {fruit}
                            </span>
                          ))}
                          {new Set(item.results.map(r => r.fruit.toLowerCase())).size > 3 && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 bg-white/5 rounded uppercase tracking-wider text-zinc-500">
                              +{new Set(item.results.map(r => r.fruit.toLowerCase())).size - 3}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {(() => {
                            const statusCounts = item.results.reduce((acc, r) => {
                              acc[r.status] = (acc[r.status] || 0) + 1;
                              return acc;
                            }, {} as Record<string, number>);
                            
                            return Object.entries(statusCounts).map(([status, count]) => (
                              <div key={`history-status-${item.id}-${status}`} className="flex items-center gap-1">
                                <div className={`w-1 h-1 rounded-full ${getStatusDotColor(status)}`} />
                                <span className="text-[8px] font-black uppercase tracking-tighter text-zinc-500">
                                  {count} {status}
                                </span>
                              </div>
                            ));
                          })()}
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-black transition-all">
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-8 bg-black/20 border-t border-white/5 flex flex-col gap-4">
              {batchSelection.length > 0 && (
                <div className="flex items-center justify-between gap-4 mb-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-white">
                      {batchSelection.length} {t.selected}
                    </span>
                    <button 
                      onClick={() => setBatchSelection([])}
                      className="text-[10px] font-black uppercase tracking-widest text-rose-500 hover:text-rose-400 transition-colors text-left"
                    >
                      {language === 'en' ? 'Clear Selection' : 'ล้างการเลือก'}
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      const selectedItems = history.filter(item => batchSelection.includes(item.id));
                      const customResults = selectedItems.map(item => item.results);
                      analyzeBatch(undefined, customResults);
                      setShowHistoryModal(false);
                    }}
                    className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-400 text-black rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
                  >
                    <Zap className="w-4 h-4 fill-current" />
                    {t.analyzeBatch}
                  </button>
                </div>
              )}
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 text-center">
                {t.historyStored}
              </p>
            </div>
          </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Location Modal */}
        <AnimatePresence>
          {showLocationModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-zinc-900 border border-white/10 rounded-3xl p-8 max-w-md w-full shadow-2xl"
              >
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-white">
                  <MapPin className="text-blue-500" />
                  {language === 'en' ? 'Farm Location' : 'ตำแหน่งฟาร์ม'}
                </h2>
                
                <form onSubmit={handleManualLocationSubmit} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-zinc-400 font-bold mb-2">
                        {language === 'en' ? 'Latitude' : 'ละติจูด'}
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={manualLocation.lat}
                        onChange={(e) => setManualLocation(prev => ({ ...prev, lat: e.target.value }))}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors"
                        placeholder="e.g. 13.7563"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-zinc-400 font-bold mb-2">
                        {language === 'en' ? 'Longitude' : 'ลองจิจูด'}
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={manualLocation.lng}
                        onChange={(e) => setManualLocation(prev => ({ ...prev, lng: e.target.value }))}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors"
                        placeholder="e.g. 100.5018"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-zinc-400 font-bold mb-2">
                      {language === 'en' ? 'Farm Name / Address (Optional)' : 'ชื่อฟาร์ม / ที่อยู่ (ไม่บังคับ)'}
                    </label>
                    <input
                      type="text"
                      value={manualLocation.address}
                      onChange={(e) => setManualLocation(prev => ({ ...prev, address: e.target.value }))}
                      placeholder={language === 'en' ? "e.g. Grandma's Orchard" : "เช่น สวนคุณยาย"}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors"
                    />
                  </div>
                  
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentLocation(undefined);
                        setShowLocationModal(false);
                      }}
                      className="flex-1 py-3 rounded-2xl text-sm font-bold bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-all"
                    >
                      {language === 'en' ? 'Clear' : 'ล้างค่า'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLocationModal(false)}
                      className="flex-1 py-3 rounded-2xl text-sm font-bold bg-white/5 text-zinc-400 hover:bg-white/10 transition-all"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 rounded-2xl text-sm font-bold bg-blue-500 text-white shadow-lg shadow-blue-500/20 hover:bg-blue-400 transition-all"
                    >
                      {language === 'en' ? 'Save' : 'บันทึก'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Annotation Modal */}
        <AnimatePresence>
          {showAnnotationModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-zinc-900 border border-white/10 rounded-3xl p-8 max-w-md w-full shadow-2xl"
              >
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-white">
                  <Scan className="text-purple-500" />
                  {t.addAnnotation}
                </h2>
                
                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-zinc-400 font-bold mb-2">{t.fruitType}</label>
                    <div className="grid grid-cols-3 gap-2">
                      {FRUIT_TYPES.map(f => (
                        <button
                          key={f.id}
                          onClick={() => setNewAnnotation(prev => ({ ...prev, fruit: f.name }))}
                          className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                            newAnnotation.fruit === f.name 
                              ? 'bg-purple-500/20 border-purple-500 text-purple-400' 
                              : 'bg-white/5 border-transparent text-zinc-400 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1.5">
                            {f.icon.startsWith('http') ? (
                              <img src={f.icon} alt={f.name} className="w-3 h-3 object-contain" referrerPolicy="no-referrer" />
                            ) : (
                              <span>{f.icon}</span>
                            )}
                            {f.name}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-zinc-400 font-bold mb-2">{t.notes}</label>
                    <textarea
                      value={newAnnotation.note}
                      onChange={(e) => setNewAnnotation(prev => ({ ...prev, note: e.target.value }))}
                      placeholder={language === 'en' ? "e.g., Slightly bruised on the side, looks very ripe..." : "เช่น มีรอยช้ำเล็กน้อยด้านข้าง ดูสุกมาก..."}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-purple-500/50 transition-colors min-h-[100px] resize-none"
                    />
                  </div>
                  
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setShowAnnotationModal(null)}
                      className="flex-1 py-3 rounded-2xl text-sm font-bold bg-white/5 text-zinc-400 hover:bg-white/10 transition-all"
                    >
                      {t.cancel}
                    </button>
                    <button
                      onClick={addAnnotation}
                      className="flex-1 py-3 rounded-2xl text-sm font-bold bg-purple-500 text-white shadow-lg shadow-purple-500/20 hover:bg-purple-400 transition-all"
                    >
                      {t.saveNote}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Detection Settings Modal */}
        <AnimatePresence>
          {showSettingsModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-zinc-900 border border-white/10 rounded-3xl p-8 max-w-2xl w-full shadow-2xl max-h-[80vh] overflow-hidden flex flex-col"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold flex items-center gap-3 text-white">
                    <Settings className="text-emerald-500" />
                    {language === 'en' ? 'Detection Settings' : 'การตั้งค่าการตรวจจับ'}
                  </h2>
                  <button 
                    onClick={() => setShowSettingsModal(false)}
                    className="p-2 hover:bg-white/5 rounded-xl transition-colors"
                  >
                    <X className="w-6 h-6 text-zinc-500" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-8">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                        {language === 'en' ? 'Core Fruits (Recommended)' : 'ผลไม้หลัก (แนะนำ)'}
                      </h3>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setDetectedFruits(CORE_FRUITS)}
                          className="text-[10px] font-bold text-emerald-500 hover:underline"
                        >
                          {language === 'en' ? 'Select Core Only' : 'เลือกเฉพาะผลไม้หลัก'}
                        </button>
                        <span className="text-zinc-700">|</span>
                        <button 
                          onClick={() => setDetectedFruits(ALL_FRUITS)}
                          className="text-[10px] font-bold text-emerald-500 hover:underline"
                        >
                          {language === 'en' ? 'Select All' : 'เลือกทั้งหมด'}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                      {FRUIT_TYPES.map(f => {
                        const isSelected = detectedFruits.includes(f.id);
                        const isCore = CORE_FRUITS.includes(f.id);
                        
                        return (
                          <button
                            key={f.id}
                            onClick={() => {
                              if (isSelected) {
                                setDetectedFruits(detectedFruits.filter(id => id !== f.id));
                              } else {
                                setDetectedFruits([...detectedFruits, f.id]);
                              }
                            }}
                            className={`relative group p-4 rounded-2xl border transition-all flex flex-col items-center gap-2 ${
                              isSelected 
                                ? 'bg-emerald-500/10 border-emerald-500/50 text-white' 
                                : 'bg-white/5 border-transparent text-zinc-500 hover:bg-white/10'
                            }`}
                          >
                            <div className={`text-3xl transition-transform duration-300 ${isSelected ? 'scale-110' : 'grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-100'}`}>
                              {f.icon.startsWith('http') ? (
                                <img src={f.icon} alt={f.name} className="w-8 h-8 object-contain" referrerPolicy="no-referrer" />
                              ) : (
                                <span>{f.icon}</span>
                              )}
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-tight text-center">{f.name}</span>
                            
                            {isCore && (
                              <div className="absolute top-1 right-1">
                                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                              </div>
                            )}

                            {isSelected && (
                              <div className="absolute -top-1 -right-1 bg-emerald-500 text-black rounded-full p-0.5">
                                <Check className="w-3 h-3" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-6">
                    <div className="flex gap-4">
                      <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Zap className="w-5 h-5 text-emerald-500" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-emerald-500 mb-1">
                          {language === 'en' ? 'AI Optimization' : 'การเพิ่มประสิทธิภาพ AI'}
                        </h4>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {language === 'en' 
                            ? 'Selecting fewer fruit types can improve detection accuracy and speed. The AI will focus its vision models specifically on your selected preferences.' 
                            : 'การเลือกประเภทผลไม้น้อยลงสามารถเพิ่มความแม่นยำและความเร็วในการตรวจจับได้ AI จะเน้นโมเดลการมองเห็นไปที่สิ่งที่คุณเลือกโดยเฉพาะ'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-white/5 flex justify-end">
                  <button
                    onClick={() => setShowSettingsModal(false)}
                    className="px-8 py-3 bg-emerald-500 text-black rounded-2xl font-bold hover:scale-[1.02] transition-transform"
                  >
                    {language === 'en' ? 'Done' : 'เสร็จสิ้น'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Footer Info */}
        <footer className="mt-12 pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-8">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-1">{language === 'en' ? 'Model' : 'โมเดล'}</span>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-zinc-400">Gemini 3.1 Pro</span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[8px] font-black text-emerald-500 uppercase tracking-tighter">
                  Advanced Vision
                </span>
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-1">{language === 'en' ? 'Latency' : 'ความหน่วง'}</span>
              <span className="text-sm font-medium text-zinc-400">~1.2s</span>
            </div>
          </div>
          <p className="text-zinc-500 text-xs font-medium">
            Advanced create power by SMART AI SOLUTION
          </p>
        </footer>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {/* Ripeness Guide Modal */}
      <AnimatePresence>
        {showRipenessGuide && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRipenessGuide(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-[32px] overflow-hidden shadow-2xl p-8"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-emerald-500" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white tracking-tight">{language === 'en' ? 'Ripeness Guide' : 'คู่มือความสุก'}</h2>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">{language === 'en' ? 'Understanding AI Status' : 'ทำความเข้าใจสถานะของ AI'}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowRipenessGuide(false)}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                {[
                  { status: 'Ripe', desc: language === 'en' ? 'Perfectly ready to eat. Optimal flavor and texture.' : 'พร้อมรับประทาน รสชาติและเนื้อสัมผัสดีที่สุด', color: 'bg-emerald-500' },
                  { status: 'Firm ripe', desc: language === 'en' ? 'Ready to eat but still firm. Good for slicing.' : 'พร้อมรับประทานแต่ยังมีความแข็ง เหมาะสำหรับการหั่น', color: 'bg-emerald-500' },
                  { status: 'Soft ripe', desc: language === 'en' ? 'Very ripe and soft. Best for smoothies or immediate consumption.' : 'สุกมากและนิ่ม เหมาะสำหรับทำสมูทตี้หรือทานทันที', color: 'bg-emerald-500' },
                  { status: 'Slightly unripe', desc: language === 'en' ? 'Almost ready. Will be ripe in 1-2 days at room temperature.' : 'เกือบพร้อมแล้ว จะสุกภายใน 1-2 วันในอุณหภูมิห้อง', color: 'bg-sky-500' },
                  { status: 'Unripe', desc: language === 'en' ? 'Not ready. Needs more time to develop sugars and soften.' : 'ยังไม่พร้อม ต้องใช้เวลาเพิ่มเพื่อให้ความหวานและนิ่มลง', color: 'bg-sky-500' },
                  { status: 'Overripe', desc: language === 'en' ? 'Past peak ripeness. May be too soft or have strong fermented flavor.' : 'เลยจุดที่สุกที่สุดไปแล้ว อาจจะนิ่มเกินไปหรือมีรสหมัก', color: 'bg-amber-500' },
                  { status: 'Bruised', desc: language === 'en' ? 'Physical damage detected. May affect shelf life and quality.' : 'พบความเสียหายทางกายภาพ อาจส่งผลต่ออายุการเก็บรักษาและคุณภาพ', color: 'bg-red-500' },
                  { status: 'Damaged', desc: language === 'en' ? 'Significant decay or damage. Not recommended for consumption.' : 'มีความเสียหายหรือเน่าเสียอย่างมาก ไม่แนะนำให้รับประทาน', color: 'bg-red-500' }
                ].map((item) => (
                  <div key={item.status} className="bg-white/5 p-4 rounded-2xl border border-white/5 flex gap-4">
                    <div className={`w-3 h-3 rounded-full mt-1 shrink-0 ${item.color}`} />
                    <div>
                      <h4 className="text-sm font-bold text-white mb-1">{item.status}</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => setShowRipenessGuide(false)}
                className="w-full mt-8 bg-emerald-500 text-black py-4 rounded-2xl font-bold hover:scale-[1.02] transition-transform"
              >
                {t.close}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {selectedFruit && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            {(() => {
              const currentSlotIdx = results.findIndex(r => r.includes(selectedFruit!));
              const currentSlotResults = results[currentSlotIdx] || [];
              const currentIndex = currentSlotResults.indexOf(selectedFruit!);
              const hasMultiple = currentSlotResults.length > 1;

              const navigateFruit = (direction: 'next' | 'prev') => {
                if (!hasMultiple) return;
                let nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
                if (nextIndex >= currentSlotResults.length) nextIndex = 0;
                if (nextIndex < 0) nextIndex = currentSlotResults.length - 1;
                setSelectedFruit(currentSlotResults[nextIndex]);
              };

              return (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setSelectedFruit(null)}
                    className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                  />
                  
                  {/* Navigation Arrows (Desktop) */}
                  {hasMultiple && (
                    <>
                      <button 
                        onClick={() => navigateFruit('prev')}
                        className="absolute left-4 z-[110] p-4 bg-white/10 hover:bg-white/20 rounded-full text-white backdrop-blur-md transition-all hidden md:block"
                        title="Previous Result"
                      >
                        <ChevronLeft className="w-8 h-8" />
                      </button>
                      <button 
                        onClick={() => navigateFruit('next')}
                        className="absolute right-4 z-[110] p-4 bg-white/10 hover:bg-white/20 rounded-full text-white backdrop-blur-md transition-all hidden md:block"
                        title="Next Result"
                      >
                        <ChevronRight className="w-8 h-8" />
                      </button>
                    </>
                  )}

                  <motion.div
                    key={selectedFruit!.box_2d?.join(',')}
                    initial={{ opacity: 0, scale: 0.9, x: 0 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.9, x: 0 }}
                    drag={hasMultiple ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.2}
                    onDragEnd={(_e, { offset }) => {
                      if (offset.x < -100) navigateFruit('next');
                      else if (offset.x > 100) navigateFruit('prev');
                    }}
                    className={`relative w-full max-w-lg bg-zinc-900 border-2 rounded-[32px] overflow-hidden shadow-2xl transition-colors duration-500 ${
                      selectedFruit!.status === 'Ripe' || selectedFruit!.status === 'Firm ripe' || selectedFruit!.status === 'Soft ripe' ? 'border-emerald-500/30 shadow-emerald-500/10' :
                      selectedFruit!.status === 'Unripe' || selectedFruit!.status === 'Slightly unripe' ? 'border-blue-500/30 shadow-blue-500/10' :
                      selectedFruit!.status === 'Overripe' ? 'border-amber-500/30 shadow-amber-500/10' :
                      selectedFruit!.status === 'Damaged' || selectedFruit!.status === 'Bruised' ? 'border-red-500/30 shadow-red-500/10' :
                      selectedFruit!.status === 'Manual' ? 'border-purple-500/30 shadow-purple-500/10' : 'border-white/10'
                    }`}
                  >
                    {/* Dots indicator */}
                    {hasMultiple && (
                      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                        {currentSlotResults.map((_, idx) => (
                          <div 
                            key={`fruit-modal-dot-${idx}`}
                            className={`w-1.5 h-1.5 rounded-full transition-all ${idx === currentIndex ? 'bg-emerald-500 w-4' : 'bg-white/20'}`}
                          />
                        ))}
                      </div>
                    )}

                    <div className="p-8">
                      <div className="flex items-start justify-between mb-8">
                        <div className="flex items-center gap-4">
                          <div className="relative group/modal-img">
                            <div className="text-6xl bg-zinc-800 w-20 h-20 rounded-3xl flex items-center justify-center shadow-inner overflow-hidden relative">
                              {(() => {
                                const fruit = FRUIT_TYPES.find(f => f.id === selectedFruit!.fruit.toLowerCase());
                                const img = images[currentSlotIdx];
                                
                                if (img && selectedFruit!.box_2d) {
                                  const [ymin, xmin, ymax, xmax] = selectedFruit!.box_2d;
                                  const width = xmax - xmin;
                                  const height = ymax - ymin;
                                  
                                  return (
                                    <div className="relative w-full h-full">
                                      <img 
                                        src={img} 
                                        alt={selectedFruit!.fruit} 
                                        className="absolute w-[1000%] h-[1000%] max-w-none object-cover"
                                        referrerPolicy="no-referrer"
                                        style={{
                                          top: `-${ymin}%`,
                                          left: `-${xmin}%`,
                                          width: `${100000 / width}%`,
                                          height: `${100000 / height}%`,
                                        }}
                                      />
                                      {showGradCAM && (
                                        <div 
                                          className="absolute inset-0 pointer-events-none mix-blend-screen"
                                          style={{
                                            background: `radial-gradient(circle at center, ${GRAD_CAM_SCHEMES[gradCAMSchemes[0]].colors.map((c, i) => `${c} ${GRAD_CAM_SCHEMES[gradCAMSchemes[0]].stops[i]}%`).join(', ')}, transparent 100%)`,
                                            opacity: gradCAMOpacity * 1.5,
                                            filter: 'blur(8px)'
                                          }}
                                        />
                                      )}
                                    </div>
                                  );
                                }
                                
                                if (fruit?.icon.startsWith('http') || fruit?.icon.startsWith('/')) {
                                  return <img src={fruit.icon} alt={fruit.name} className="w-12 h-12 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]" referrerPolicy="no-referrer" />;
                                }
                                return <span>{fruit?.icon || '🍎'}</span>;
                              })()}
                            </div>
                          </div>
                          <div>
                            <h2 className="text-3xl font-bold capitalize mb-1 text-white">{selectedFruit!.fruit}</h2>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-black px-2 py-0.5 rounded uppercase tracking-widest ${getStatusColor(selectedFruit!.status)}`}>
                                {selectedFruit!.status}
                              </span>
                              <span className="text-zinc-500 text-xs font-bold">
                                {(selectedFruit!.confidence * 100).toFixed(0)}% {t.confidence}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => setSelectedFruit(null)}
                          className="p-2 hover:bg-white/5 rounded-full transition-colors"
                        >
                          <RefreshCw className="w-5 h-5 text-zinc-500 rotate-45" />
                        </button>
                      </div>

                      {/* Swipe Hint */}
                      {hasMultiple && (
                        <div className="flex items-center justify-center gap-2 mb-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest animate-pulse">
                          <ChevronLeft className="w-3 h-3" />
                          {language === 'en' ? 'Swipe to navigate' : 'ปัดเพื่อเปลี่ยนรายการ'}
                          <ChevronRight className="w-3 h-3" />
                        </div>
                      )}

                      {/* Grad-CAM Toggle in Modal */}
                      <div className="flex flex-col gap-4 mb-8 p-4 bg-white/5 rounded-2xl border border-white/5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${showGradCAM ? 'bg-amber-500/20 text-amber-500' : 'bg-white/5 text-zinc-400'}`}>
                              <Zap className={`w-4 h-4 ${showGradCAM ? 'fill-amber-500' : ''}`} />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-white">{t.gradCAM}</p>
                              <p className="text-[10px] text-zinc-500">{language === 'en' ? 'AI Attention Heatmap' : 'แผนภูมิความร้อนการวิเคราะห์ของ AI'}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => setShowGradCAM(!showGradCAM)}
                            className={`w-10 h-5 rounded-full relative transition-colors ${showGradCAM ? 'bg-amber-500' : 'bg-white/10'}`}
                          >
                            <motion.div 
                              animate={{ x: showGradCAM ? 22 : 2 }}
                              className="absolute top-1 left-0 w-3 h-3 bg-white rounded-full shadow-sm"
                            />
                          </button>
                        </div>

                        {showGradCAM && (
                          <div className="flex items-center justify-between pt-3 border-t border-white/5">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Scheme</span>
                              <div className="flex flex-wrap gap-1.5">
                                {Object.entries(GRAD_CAM_SCHEMES).map(([key, scheme]) => (
                                  <button
                                    key={key}
                                    onClick={() => toggleScheme(key as keyof typeof GRAD_CAM_SCHEMES)}
                                    className={`w-5 h-5 rounded-full border-2 transition-all ${gradCAMSchemes.includes(key as keyof typeof GRAD_CAM_SCHEMES) ? 'border-amber-500 scale-110' : 'border-transparent opacity-50 hover:opacity-100'}`}
                                    style={{ background: `linear-gradient(135deg, ${scheme.colors[0]}, ${scheme.colors[scheme.colors.length-1]})` }}
                                    title={scheme.name}
                                  />
                                ))}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <input 
                                type="range"
                                min="0"
                                max="1"
                                step="0.01"
                                value={gradCAMOpacity}
                                onChange={(e) => setGradCAMOpacity(parseFloat(e.target.value))}
                                className="w-20 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                              />
                              <span className="text-[10px] font-mono text-amber-500 w-8">{(gradCAMOpacity * 100).toFixed(0)}%</span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-6 mb-8">
                        <div>
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">{t.explanation}</h4>
                          <p className="text-zinc-300 leading-relaxed italic bg-white/5 p-4 rounded-2xl border border-white/5">
                            "{selectedFruit!.explanation}"
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">{t.properties}</h4>
                            <ul className="text-xs text-zinc-400 space-y-1">
                              <li className="flex items-center gap-2">
                                <div className="w-1 h-1 rounded-full bg-emerald-500" />
                                {t.surface}: {selectedFruit!.status === 'Damaged' ? t.irregular : t.smooth}
                              </li>
                              <li className="flex items-center gap-2">
                                <div className="w-1 h-1 rounded-full bg-emerald-500" />
                                {t.color}: {selectedFruit!.status === 'Unripe' ? t.greenish : t.vibrant}
                              </li>
                            </ul>
                          </div>
                          <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">{t.recommendation}</h4>
                            <p className="text-xs text-zinc-400">
                              {selectedFruit!.status === 'Ripe' ? t.ready : t.monitor}
                            </p>
                          </div>
                        </div>

                        <div className="bg-zinc-800/50 p-4 rounded-2xl border border-white/5">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Raw Vision Data</h4>
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-tighter">Bounding Box [ymin, xmin, ymax, xmax]</span>
                              <code className="text-[10px] text-emerald-500 font-mono bg-emerald-500/10 px-2 py-0.5 rounded">
                                [{selectedFruit!.box_2d?.map(v => v.toFixed(2)).join(', ')}]
                              </code>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-tighter">Mask Complexity</span>
                              <code className="text-[10px] text-blue-500 font-mono bg-blue-500/10 px-2 py-0.5 rounded">
                                {selectedFruit!.mask_2d ? `${selectedFruit!.mask_2d.length} vertices` : 'N/A'}
                              </code>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3">
                        <button 
                          onClick={() => {
                            window.open('https://www.google.com/search?q=' + selectedFruit!.fruit + '+ripeness+guide', '_blank');
                          }}
                          className="w-full bg-emerald-500 text-black py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform"
                        >
                          <BookOpen className="w-5 h-5" />
                          {t.learnMore} {selectedFruit!.fruit}
                        </button>
                        <button 
                          onClick={() => setSelectedFruit(null)}
                          className="w-full bg-white/5 text-zinc-400 py-4 rounded-2xl font-bold hover:bg-white/10 transition-colors"
                        >
                          {t.close}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </>
              );
            })()}
          </div>
        )}
      </AnimatePresence>

      {/* Image Cropping Modal */}
      <AnimatePresence>
        {imageToCrop && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          >
            <motion.div
              id="crop-modal-content"
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-zinc-900 border border-white/10 w-full max-w-2xl rounded-[32px] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-zinc-900/50 backdrop-blur-xl">
                <div>
                  <h3 className="text-xl font-black text-white flex items-center gap-2">
                    <Scan className="w-5 h-5 text-emerald-500" />
                    {t.cropTitle}
                  </h3>
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mt-1">
                    {t.cropSubtitle}
                  </p>
                </div>
                <button 
                  onClick={() => setImageToCrop(null)}
                  className="p-2 hover:bg-white/5 rounded-full text-zinc-500 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-black/40">
                <ReactCrop
                  crop={crop}
                  onChange={(c) => setCrop(c)}
                  onComplete={(c) => setCompletedCrop(c)}
                  aspect={undefined}
                  className="max-h-full"
                >
                  <img
                    ref={imgRef}
                    src={imageToCrop}
                    alt="Crop me"
                    onLoad={onImageLoad}
                    className="max-w-full max-h-[60vh] object-contain"
                    referrerPolicy="no-referrer"
                  />
                </ReactCrop>
              </div>

              <div className="p-6 border-t border-white/5 bg-zinc-900/50 backdrop-blur-xl flex flex-col gap-3">
                <button
                  onClick={handleCropComplete}
                  disabled={!completedCrop || completedCrop.width === 0}
                  className="w-full bg-emerald-500 disabled:bg-zinc-700 disabled:text-zinc-500 text-black py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/20"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {t.cropConfirm}
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      if (imgRef.current) {
                        const { width, height } = imgRef.current;
                        setCrop(centerCrop(makeAspectCrop({ unit: '%', width: 90 }, 1, width, height), width, height));
                      }
                    }}
                    className="flex-1 bg-white/5 text-zinc-400 py-3 rounded-xl font-bold text-xs hover:bg-white/10 transition-colors"
                  >
                    {t.cropReset}
                  </button>
                  <button
                    onClick={() => setImageToCrop(null)}
                    className="flex-1 bg-white/5 text-zinc-400 py-3 rounded-xl font-bold text-xs hover:bg-white/10 transition-colors"
                  >
                    {t.cropCancel}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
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
