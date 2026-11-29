export interface User {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  emailVerified: boolean;
  mfaEnabled: boolean;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ModuleSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  order: number;
  lessonCount: number;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  order: number;
  modules: ModuleSummary[];
}

export interface LessonSummary {
  id: string;
  slug: string;
  title: string;
  estimatedMin: number;
  order: number;
  moduleId: string;
}

export interface ModuleDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  lessons: LessonSummary[];
}

export interface ArticleSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  readingMinutes: number;
  publishedAt: string;
  categorySlug: string | null;
  categoryName: string | null;
}

export interface ArticleDetail extends ArticleSummary {
  contentMd: string;
  sourceName: string | null;
  sourceUrl: string | null;
}

export interface LessonDetail {
  id: string;
  slug: string;
  title: string;
  contentMd: string;
  estimatedMin: number;
  order: number;
  moduleId: string;
  moduleSlug: string;
  moduleTitle: string;
  categorySlug: string;
  categoryName: string;
  relatedArticles: ArticleSummary[];
}

export interface VideoInfo {
  lessonId: string;
  url: string;
  mime: string;
  durationSeconds: number | null;
  source: "SUPABASE" | "EXTERNAL" | "DEMO";
  expiresAt?: string | null;
}

export interface QuizQuestion {
  id: string;
  position: number;
  question: string;
  options: string[];
}

export interface Quiz {
  lessonId: string;
  lessonTitle: string;
  questionCount: number;
  questions: QuizQuestion[];
}

export interface QuizQuestionResult {
  questionId: string;
  correct: boolean;
  selectedIndex: number;
  correctIndex: number;
}

export interface QuizResult {
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  xpAwarded: number;
  totalXp: number;
  level: string;
  results: QuizQuestionResult[];
  fichas?: number;
  fichasMax?: number;
  lessonCompleted?: boolean;
  idempotentReplay?: boolean;
  videoWatched?: boolean;
}

export interface Level {
  number: number;
  name: string;
  minXp: number;
  nextLevelXp: number | null;
}

export interface Achievement {
  id: string;
  code: string;
  name: string;
  description: string;
  xpReward: number;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface GamificationSummary {
  xp: number;
  level: Level;
  xpToNextLevel: number;
  progressPercent: number;
  currentStreak: number;
  bestStreak: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  achievements: Achievement[];
  fichas?: number;
  fichasMax?: number;
  quizPassThresholdPercent?: number;
  streak?: {
    current: number;
    best: number;
    lastActivityDate: string | null;
    timezone: string | null;
  };
}

export interface XpEntry {
  amount: number;
  reason: string;
  lessonId: string | null;
  createdAt: string;
}

export interface CategoryProgress {
  id: string;
  slug: string;
  name: string;
  totalLessons: number;
  completedLessons: number;
  percent: number;
}

export interface RecentActivity {
  lessonId: string;
  lessonSlug: string;
  lessonTitle: string;
  completedAt: string;
}

export interface NextLesson {
  id: string;
  slug: string;
  title: string;
  moduleTitle: string | null;
  categoryName: string | null;
  estimatedMin: number;
}

export interface ProgressSummary {
  totalLessons: number;
  completedLessons: number;
  percent: number;
  quizAverage: number;
  quizAttempts: number;
  currentStreak: number;
  bestStreak: number;
  xp: number;
  level: string;
  nextLesson: NextLesson | null;
  completedLessonIds: string[];
  categories: CategoryProgress[];
  recent: RecentActivity[];
}

export interface LessonStatus {
  completed: boolean;
  bestQuizPercent: number;
  attempts: number;
  videoWatched?: boolean;
  quizPassed?: boolean;
  canStartQuiz?: boolean;
  fichas?: number;
  fichasMax?: number;
  passPercent?: number;
  videoPositionSeconds?: number;
  videoDurationSeconds?: number | null;
}

export interface VideoProgressResponse {
  lessonId: string;
  watched: boolean;
  positionSeconds: number;
  durationSeconds: number | null;
  watchedAt: string;
  fichas: number;
  fichasMax: number;
  passPercent: number;
}

export interface CompleteLessonResponse {
  alreadyCompleted: boolean;
  xpAwarded: number;
  totalXp: number;
  level: string;
  currentStreak: number;
}

export type OnboardingGoal = "DEBT" | "INVEST" | "MULTIPLY" | "ORGANIZE" | "WEALTH";
export type FinancialSituation = "IN_DEBT" | "FROM_ZERO" | "CAN_SAVE" | "INVESTOR";
export type EmergencyReserve =
  | "NONE"
  | "LESS_THAN_1"
  | "ONE_TO_3"
  | "THREE_TO_6"
  | "MORE_THAN_6"
  | "PREFER_NOT";
export type HighInterestDebt =
  | "NONE"
  | "CREDIT_CARD"
  | "OVERDRAFT"
  | "LOANS"
  | "MULTIPLE"
  | "PREFER_NOT";
export type LearningPreference = "VIDEOS" | "TEXTS" | "PRACTICE" | "MIX";
export type KnowledgeLevel = "ZERO" | "BASIC" | "INTERMEDIATE" | "ADVANCED";
export type SpendingTrigger =
  | "DELIVERY"
  | "SHOPPING"
  | "SOCIAL"
  | "SUBSCRIPTIONS"
  | "IMPULSE"
  | "NONE";
export type StudyDay = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";

export interface OnboardingAnswers {
  goal: OnboardingGoal;
  goals: OnboardingGoal[];
  financialSituation: FinancialSituation;
  financialSituations: FinancialSituation[];
  incomeCents: number | null;
  savingsCapacityCents: number | null;
  essentialExpensesCents: number | null;
  emergencyReserve: EmergencyReserve;
  highInterestDebt: HighInterestDebt;
  learningPreference: LearningPreference;
  knowledgeLevel: KnowledgeLevel;
  spendingTriggers: SpendingTrigger[];
  studyDays: StudyDay[];
  studyTime: string;
}

export interface FinancialHealth {
  score: number | null;
  band: "SEM_DADOS" | "ATENCAO" | "CONSTRUINDO" | "ORGANIZANDO" | "CONSOLIDADO";
  bandLabel: string;
  opportunity: string;
  opportunityLabel: string;
  recommendation: string;
  monthlySavingsCents: number | null;
  emergencyFundGoalCents: number | null;
  factors: Array<{
    key: string;
    label: string;
    answered: boolean;
    points: number;
    maxPoints: number;
    detail: string;
  }>;
}

export interface OnboardingProfile {
  completed: boolean;
  name?: string;
  answers?: OnboardingAnswers;
  health?: FinancialHealth;
  completedAt?: string;
}

export interface PushDeviceView {
  id: string;
  provider: "EXPO" | "FCM";
  platform: "ANDROID" | "IOS";
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationPreferences {
  achievements: boolean;
  levelUp: boolean;
  lessonReminders: boolean;
  reminderHour: number;
  timezone: string;
  pushConfigured: boolean;
}

export interface MarketAsset {
  symbol: string;
  name: string;
  priceBrl: number;
  change24hPercent: number;
  volume24hBrl: number;
  source: string;
  quotedAt: string;
}

export interface MarketResponse {
  assets: MarketAsset[];
  status: "FRESH" | "UNAVAILABLE";
  updatedAt: string;
  disclaimer: string;
}

export interface BitcoinPoint {
  timestamp: number;
  price: number;
}

export interface BitcoinMarketResponse {
  asset: "Bitcoin";
  source: string;
  status: "FRESH" | "STALE" | "UNAVAILABLE";
  updatedAt: string | null;
  priceUsd: number | null;
  priceBrl: number | null;
  change24hPercent: number | null;
  marketCapUsd: number | null;
  marketCapBrl: number | null;
  volume24hUsd: number | null;
  volume24hBrl: number | null;
  chart24h: BitcoinPoint[];
  chart7d: BitcoinPoint[];
  disclaimer: string;
}

export interface ScenarioInput {
  initialAmount: number;
  monthlyContribution: number;
  months: number;
  annualRate: number;
  inflationRate: number;
}

export interface ScenarioPoint {
  month: number;
  contributed: number;
  balance: number;
  realBalance: number;
}

export interface ScenarioResult {
  finalAmount: number;
  investedAmount: number;
  interestAmount: number;
  realFinalAmount: number;
  monthlyRate: number;
  series: ScenarioPoint[];
  disclaimer: string;
}

export interface SavedScenario {
  id: string;
  name: string;
  scenario: ScenarioInput;
  finalAmount: number;
  investedAmount: number;
  createdAt: string;
}

export interface SessionInfo {
  id: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  current: boolean;
}

export interface LoginResponse {
  accessToken: string | null;
  expiresIn: number | null;
  user: User;
  mfaRequired: boolean;
  challengeToken: string | null;
  refreshToken: string | null;
  message: string | null;
}

export interface RegisterResponse {
  message: string;
  devVerificationToken: string | null;
}

export interface MessageResponse {
  message: string;
}

export interface MfaSetupResponse {
  secret: string;
  otpauthUri: string;
}

export interface SearchResults {
  lessons: LessonSummary[];
  articles: ArticleSummary[];
}

export interface ApiErrorBody {
  status: number;
  code: string;
  message: string;
  details?: Record<string, string> | null;
}

export type GoalCategory = "EMERGENCY" | "SAVINGS" | "PURCHASE" | "EDUCATION" | "TRAVEL" | "DEBT" | "INVESTMENT" | "CUSTOM";
export type GoalPriority = "LOW" | "MEDIUM" | "HIGH";
export type GoalStatus = "ACTIVE" | "PAUSED" | "COMPLETED";
export type GoalEntryKind = "CONTRIBUTION" | "WITHDRAWAL";

export interface FinancialGoal {
  id: string;
  title: string;
  category: GoalCategory;
  targetAmount: number;
  initialAmount: number;
  currentAmount: number;
  remainingAmount: number;
  progressPercent: number;
  targetDate: string | null;
  priority: GoalPriority;
  status: GoalStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  projectedCompletionDate: string | null;
  projectionBasis: string;
  disclaimer: string;
}

export interface GoalEntry {
  id: string;
  kind: GoalEntryKind;
  amount: number;
  occurredAt: string;
  note: string | null;
  createdAt: string;
}

export interface GoalDetail {
  goal: FinancialGoal;
  entries: GoalEntry[];
}

export interface GoalSummary {
  total: number;
  active: number;
  paused: number;
  completed: number;
  targetAmount: number;
  currentAmount: number;
  progressPercent: number;
  nextGoalId: string | null;
  nextGoalTitle: string | null;
}

export type FixedIncomeProduct = "CDI" | "SELIC" | "SAVINGS" | "CDB" | "TREASURY_SELIC" | "PREFIXED";

export interface FixedIncomeTaxBracket {
  label: string;
  fromDays: number;
  toDays: number;
  ratePercent: number;
  yieldAmount: number;
  taxAmount: number;
}

export interface FixedIncomePoint {
  month: number;
  invested: number;
  grossBalance: number;
  netBalance: number;
}

export interface FixedIncomeResult {
  product: FixedIncomeProduct;
  effectiveAnnualRate: number;
  monthlyRate: number;
  investedAmount: number;
  grossAmount: number;
  grossYield: number;
  taxRatePercent: number;
  taxAmount: number;
  costsAmount: number;
  netAmount: number;
  netYield: number;
  realNetAmount: number;
  series: FixedIncomePoint[];
  assumptions: string[];
  rateSource: string;
  disclaimer: string;
  termDays: number;
  dayCountConvention: string;
  iofAmount: number;
  iofRatePercent: number;
  effectiveTaxRatePercent: number;
  taxBrackets: FixedIncomeTaxBracket[];
  productTreatment: string;
}

export interface PaperPosition {
  symbol: string;
  name: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number | null;
  marketValue: number;
  unrealizedPnl: number | null;
  realizedPnl: number;
  changePercent: number | null;
}

export interface PaperOrder {
  id: string;
  symbol: string;
  assetName: string;
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  currency: string;
  priceSource: string;
  priceAt: string;
  fees: number;
  realizedPnl: number | null;
  cashAfter: number;
  createdAt: string;
}

export interface PaperEquityPoint {
  at: string;
  equity: number;
  cash: number;
}

export interface PaperPortfolio {
  id: string;
  name: string;
  initialBalance: number;
  cashBalance: number;
  investedValue: number;
  marketValue: number;
  totalEquity: number;
  totalPnl: number;
  totalPnlPercent: number;
  positions: PaperPosition[];
  recentOrders: PaperOrder[];
  equitySeries: PaperEquityPoint[];
  equityBasis: string;
  priceStatus: "FRESH" | "UNAVAILABLE";
  priceUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  resetAt: string | null;
  disclaimer: string;
}
