import type { LucideIcon, LucideProps } from "lucide-react";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Boxes,
  Calculator,
  Calendar,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Database,
  Download,
  Eye,
  EyeOff,
  History,
  Info,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  MessageCircle,
  Minus,
  Package,
  PackagePlus,
  Pill,
  Plus,
  Printer,
  ReceiptText,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tag,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  UserRound,
  Warehouse,
  X,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  alert: TriangleAlert,
  ai: Sparkles,
  alertCircle: AlertCircle,
  arrowRight: ArrowRight,
  calendar: Calendar,
  cart: ShoppingCart,
  chart: ChartColumn,
  check: Check,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  chevronUp: ChevronUp,
  clipboard: ClipboardList,
  clock: Clock,
  close: X,
  cost: Calculator,
  dashboard: LayoutDashboard,
  database: Database,
  download: Download,
  eye: Eye,
  eyeOff: EyeOff,
  filter: SlidersHorizontal,
  history: History,
  info: Info,
  inventory: Boxes,
  loader: LoaderCircle,
  logout: LogOut,
  medication: Pill,
  message: MessageCircle,
  minus: Minus,
  package: Package,
  packagePlus: PackagePlus,
  plus: Plus,
  print: Printer,
  profit: TrendingUp,
  receipt: ReceiptText,
  refresh: RefreshCw,
  revenue: Banknote,
  search: Search,
  send: Send,
  shield: ShieldCheck,
  store: Store,
  tag: Tag,
  trendingDown: TrendingDown,
  trendingUp: TrendingUp,
  user: UserRound,
  warehouse: Warehouse,
};

export type IconName = keyof typeof iconMap | (string & {});

export function Icon({
  name,
  className = "size-5 shrink-0",
  strokeWidth = 1.8,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  const Lucide = iconMap[name] ?? Boxes;
  return (
    <Lucide aria-hidden="true" className={className} focusable="false" strokeWidth={strokeWidth} />
  );
}

export type { LucideProps };
export default Icon;
