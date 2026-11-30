export interface User {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  emailVerified: boolean;
  mfaEnabled: boolean;
  avatarUrl: string | null;
  avatarCustom: boolean;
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
  description: string | null;
  estimatedMin: number;
  order: number;
  moduleId: string;
  unitSlug: string | null;
  contentType: "VIDEO" | "TEXT" | "PRACTICE";
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  hasVideo: boolean;
  hasQuiz: boolean;
  exerciseCount: number;
}

export interface UnitView {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  order: number;
  lessons: LessonSummary[];
}

export interface ModuleDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  units: UnitView[];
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

export interface LessonResource {
  id: string;
  kind: "REFERENCE" | "MATERIAL";
  title: string;
  institution: string | null;
  url: string;
  accessedAt: string | null;
  reviewedAt: string | null;
  concepts: string[];
}

export interface LessonExercise {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  kind: "REFLECTION" | "BUDGET_LAB" | "RESERVE_LAB" | "FIXED_INCOME_LAB" | "PAPER_TRADING_LAB";
  config: Record<string, unknown>;
  passingScore: number;
  order: number;
}

export interface LessonDetail {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  contentMd: string;
  estimatedMin: number;
  order: number;
  moduleId: string;
  moduleSlug: string;
  moduleTitle: string;
  unitSlug: string | null;
  unitTitle: string | null;
  categorySlug: string;
  categoryName: string;
  contentType: "VIDEO" | "TEXT" | "PRACTICE";
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  objectives: string[];
  prerequisites: string[];
  concepts: string[];
  version: number;
  reviewedAt: string | null;
  thumbnailUrl: string | null;
  transcriptMd: string | null;
  hasVideo: boolean;
  hasQuiz: boolean;
  resources: LessonResource[];
  exercises: LessonExercise[];
  relatedArticles: ArticleSummary[];
}

export interface VideoInfo {
  lessonId: string;
  url: string;
  mime: string;
  durationSeconds: number | null;
  source: "SUPABASE" | "EXTERNAL" | "DEMO";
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
  explanation?: string | null;
  selectedOptionExplanation?: string | null;
  correctOptionExplanation?: string | null;
  conceptKey?: string | null;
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
  /** Campos do Módulo 01 confirmados no contrato do backend. */
  fichas: number;
  fichasMax: number;
  lessonCompleted: boolean;
  idempotentReplay: boolean;
  videoWatched: boolean;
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

export interface StreakInfo {
  current: number;
  best: number;
  lastActivityDate: string | null;
  timezone: string;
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
  /** Fichas de quiz (saldo autoritativo do servidor). */
  fichas: number;
  fichasMax: number;
  /** Limiar de aprovação configurado no servidor. */
  quizPassThresholdPercent: number;
  /** Streak com fonte de verdade no servidor (Módulo 01). */
  streak: StreakInfo;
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
  videoWatched: boolean;
  quizPassed: boolean;
  canStartQuiz: boolean;
  fichas: number;
  fichasMax: number;
  passPercent: number;
  contentType?: "VIDEO" | "TEXT" | "PRACTICE";
  requiresVideo?: boolean;
  hasQuiz?: boolean;
  completedExerciseIds?: string[];
}

export interface VideoProgressResponse {
  lessonId: string;
  watched: boolean;
  positionSeconds: number;
  durationSeconds: number;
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

export interface ScoreFactor {
  key: string;
  label: string;
  answered: boolean;
  points: number;
  maxPoints: number;
  detail: string;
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
  factors: ScoreFactor[];
}

export interface OnboardingProfile {
  completed: boolean;
  name?: string;
  answers?: OnboardingAnswers;
  health?: FinancialHealth;
  completedAt?: string;
}

export type GoalCategory =
  | "EMERGENCY" | "SAVINGS" | "PURCHASE" | "EDUCATION"
  | "TRAVEL" | "DEBT" | "INVESTMENT" | "CUSTOM";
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
  priceStatus: "FRESH" | "STALE" | "UNAVAILABLE";
  priceUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  resetAt: string | null;
  disclaimer: string;
}

export interface PaperEquityPoint {
  at: string;
  equity: number;
  cash: number;
}

export interface LearningNextActivity {
  type: "LESSON" | "REVIEW" | "PRACTICE";
  title: string;
  reason: string;
  href: string;
  lessonSlug: string | null;
  exerciseSlug: string | null;
  key: string;
}

export interface LearningLessonRef {
  id: string;
  slug: string;
  title: string;
  moduleTitle: string | null;
  categoryName: string | null;
  estimatedMin: number;
  contentType: string;
}

export interface LearningReviewItem {
  key: string;
  conceptKey: string;
  label: string;
  lessonSlug: string;
  lessonTitle: string;
  masteryPercent: number;
  reason: string;
  priority: number;
}

export interface LearningConcept {
  conceptKey: string;
  label: string;
  attempts: number;
  correct: number;
  masteryPercent: number;
  status: "MASTERED" | "LEARNING" | "NEEDS_REVIEW" | "NOT_STARTED";
  lastSeen: string;
}

export interface LearningPractice {
  exerciseId: string;
  slug: string;
  title: string;
  kind: string;
  lessonSlug: string;
  lessonTitle: string;
  reason: string;
  key: string;
}

export interface LearningModuleProgress {
  id: string;
  slug: string;
  title: string;
  totalLessons: number;
  completedLessons: number;
  percent: number;
}

export interface LearningDashboard {
  nextActivity: LearningNextActivity;
  nextLesson: LearningLessonRef | null;
  reviews: LearningReviewItem[];
  concepts: LearningConcept[];
  practice: LearningPractice | null;
  track: {
    totalLessons: number;
    completedLessons: number;
    percent: number;
    modules: LearningModuleProgress[];
  };
  history: Array<{
    eventType: string;
    label: string;
    lessonSlug: string | null;
    lessonTitle: string | null;
    occurredAt: string;
  }>;
  mastery: {
    mastered: number;
    learning: number;
    needsReview: number;
  };
}

export interface BudgetItem {
  category: string;
  kind: "FIXED" | "VARIABLE";
  amount: number;
  essential: boolean;
}

export interface BudgetResult {
  income: number;
  totalExpenses: number;
  fixedExpenses: number;
  variableExpenses: number;
  essentialExpenses: number;
  nonEssentialExpenses: number;
  surplus: number;
  savingsCapacity: number;
  savingsRatePercent: number;
  classification: "DEFICIT" | "TIGHT" | "BALANCED" | "HEALTHY";
  suggestions: string[];
  disclaimer: string;
}

export interface ReserveResult {
  monthlyExpenses: number;
  months: number;
  target: number;
  currentReserve: number;
  gap: number;
  progressPercent: number;
  status: "COMPLETE" | "PARTIAL" | "START";
  suggestedGoal: number;
  disclaimer: string;
}

export interface PracticeCompleteResult {
  alreadyCompleted: boolean;
  xpAwarded: number;
  totalXp: number;
  result: "COMPLETED" | "NEEDS_REVIEW";
}

export interface AdminLessonView {
  id: string;
  slug: string;
  title: string;
  moduleSlug: string | null;
  moduleTitle: string | null;
  unitSlug: string | null;
  contentType: string;
  level: string;
  contentStatus: "DRAFT" | "IN_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
  version: number;
  estimatedMin: number;
  updatedAt: string;
  reviewedAt: string | null;
  publishedAt: string | null;
  hasVideo: boolean;
  hasQuiz: boolean;
  resourceCount: number;
  exerciseCount: number;
  validationIssues: string[];
}

export interface AdminAnalytics {
  totalStudents: number;
  activeStudents7d: number;
  onboardingStarted: number;
  onboardingCompleted: number;
  firstLessonStarted: number;
  firstLessonCompleted: number;
  lessonsCompleted: number;
  quizzesSubmitted: number;
  labsCompleted: number;
  events7d: number;
  funnel: Array<{ key: string; label: string; count: number; percent: number }>;
  topEvents: Array<{ eventType: string; count: number }>;
}

// ---------------------------------------------------------------------------
// Fina � agente financeiro
// ---------------------------------------------------------------------------

export interface FinaProfile {
  hasProfile: boolean;
  name: string;
  declaredGoal: string | null;
  financialSituation: string | null;
  knowledgeLevel: string | null;
  emergencyReserve: string | null;
  highInterestDebt: string | null;
  monthlySavingsGoalCents: number | null;
  healthScore: number | null;
  healthBand: string | null;
  opportunity: string | null;
}

export interface FinaGoalBrief {
  id: string;
  title: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  progressPercent: number;
  status: string;
  targetDate: string | null;
  projectedCompletionDate: string | null;
}

export interface FinaGoals {
  total: number;
  active: number;
  completed: number;
  targetAmount: number;
  currentAmount: number;
  progressPercent: number;
  contributions90d: number;
  contributed90d: number;
  contributionMonths90d: number;
  lastContributionAt: string | null;
  consistent: boolean;
  projectionBasis: string;
  items: FinaGoalBrief[];
}

export interface FinaPaper {
  portfolios: number;
  positions: number;
  cash: number;
  investedAtCost: number;
  equityAtCost: number;
  topSymbol: string | null;
  topPercent: number;
  orders90d: number;
  buys90d: number;
  sells90d: number;
  buysAfterRise: number;
  sellsAfterDrop: number;
  lastOrderAt: string | null;
  basis: string;
}

export interface FinaLearning {
  totalLessons: number;
  completedLessons: number;
  percent: number;
  nextLessonTitle: string | null;
  nextLessonSlug: string | null;
  mastered: number;
  learning: number;
  needsReview: number;
}

export interface FinaInsight {
  id: string;
  kind: string;
  severity: "INFO" | "POSITIVE" | "ATTENTION";
  title: string;
  body: string;
  evidence: Record<string, unknown>;
  generatedAt: string;
  readAt: string | null;
  status: "NEW" | "READ" | "DISMISSED";
}

export interface FinaConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

export interface FinaMessage {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  createdAt: string;
}

export interface FinaPreferences {
  proactiveInsights: boolean;
  pushEnabled: boolean;
  frequency: "DAILY" | "WEEKLY" | "OFF";
  pushConfigured: boolean;
  maxInsightsPerWeek: number;
}

export interface FinaOverview {
  profile: FinaProfile;
  goals: FinaGoals;
  paper: FinaPaper;
  learning: FinaLearning;
  insights: FinaInsight[];
  unreadInsights: number;
  conversations: FinaConversation[];
  preferences: FinaPreferences;
  disclaimer: string;
  generatedAt: string;
}

export interface FinaChatResponse {
  conversationId: string;
  userMessage: FinaMessage;
  message: FinaMessage;
  usedLlm: boolean;
  intent: string;
  redirected: boolean;
}

export interface FinaConversationDetail {
  conversation: FinaConversation;
  messages: FinaMessage[];
}

export interface FinaRefreshResponse {
  insights: FinaInsight[];
  unreadInsights: number;
}
