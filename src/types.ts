import { FruitDetection } from './services/gemini';

export interface HistoryItem {
  id: string;
  timestamp: number | string | any;
  image: string;
  results: FruitDetection[];
  userId?: string;
  feedback?: 'accurate' | 'inaccurate';
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
}

export interface ChartPoint {
  date: string;
  ripe: number;
  unripe: number;
  overripe: number;
  damaged: number;
  score: number;
  confidence: number;
}

export interface DistributionItem {
  name: string;
  value: number;
  color: string;
}

export interface VarietyItem {
  name: string;
  value: number;
}

export interface DetailedConfidencePoint {
  timestamp: number;
  date: string;
  confidence: number;
  fruits: number;
  id: string;
}

export interface RipenessScatterPoint {
  timestamp: number;
  score: number;
  fruit: string;
  status: string;
  confidence: number;
}

export interface ProcessedData {
  historicalTrends: ChartPoint[];
  qualityScores: { date: string; score: number }[];
  confidenceTrends: { date: string; confidence: number }[];
  detailedConfidenceData: DetailedConfidencePoint[];
  ripenessTrendScatter: RipenessScatterPoint[];
  distribution: DistributionItem[];
  varietyData: VarietyItem[];
  mostConsistentFruit: string;
  trendSummary: {
    status: string;
    message: string;
    scoreDiff: number;
  };
  avgScore: number;
  avgConfidence: number;
}
