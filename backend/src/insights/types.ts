export interface TopSellingItem {
  medicineId: string;
  medicineName: string;
  categoryName: string | null;
  unitsSold: number;
  revenue: number;
  shareOfRevenue: number;
}

export interface ForecastItem {
  medicineId: string;
  medicineName: string;
  unitsSoldLastMonth: number;
  predictedUnits: number;
  lowerBound: number | null;
  upperBound: number | null;
}

export interface RestockItem {
  medicineId: string;
  medicineName: string;
  avgDailySales30d: number;
  availableStock: number;
  daysOfCover: number | null;
  suggestedQty: number;
  isAssumption: boolean;
  reason: string;
}

export type TopSellingResult =
  | { available: false; generatedAt: null; items: [] }
  | { available: true; month: string; generatedAt: string; items: TopSellingItem[] };

export type ForecastResult =
  | { available: false; generatedAt: null; items: [] }
  | {
      available: true;
      targetMonth: string;
      generatedAt: string;
      modelVersion: string;
      confidence: number | null;
      disclaimer: string;
      items: ForecastItem[];
    };

export type RestockResult =
  | { available: false; generatedAt: null; items: [] }
  | {
      available: true;
      generatedAt: string;
      leadTimeDays: null;
      leadTimeAssumption: string;
      items: RestockItem[];
    };

export interface PembukuanRow {
  tanggal: string;
  namaObat: string;
  terjual: number;
  sisaStok: number;
  pemasukan: number;
}

export interface InsightsRepository {
  getTopSelling(month: string, limit: number): Promise<TopSellingResult>;
  getForecast(month: string): Promise<ForecastResult>;
  getRestockRecommendations(): Promise<RestockResult>;
  getPembukuanRows(from: string, to: string): Promise<PembukuanRow[]>;
}
