export type VerdictType = 'TRUE' | 'MISLEADING' | 'FALSE' | 'INSUFFICIENT_EVIDENCE';
export type SeverityType = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type DiscrepancyCategory = 'TEMPORAL' | 'GEOGRAPHICAL' | 'CONTEXTUAL' | 'SOURCE';
export type EvidenceClassification = 'SUPPORTING' | 'CONTRADICTING' | 'CONTEXTUAL';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'verify'
  | 'results'
  | 'chat'
  | 'history'
  | 'settings';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
  themePreference: 'dark' | 'light';
  createdAt: string;
}

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
  altitude?: number | null;
  reverseGeocodedLocation?: string | null;
}

export interface ExifFindings {
  present: boolean;
  captureDate: string | null;
  captureTime: string | null;
  captureTimestampIso: string | null;
  cameraMake: string | null;
  cameraModel: string | null;
  lensModel: string | null;
  software: string | null;
  editingSoftwareDetected: boolean;
  gps: GpsCoordinates | null;
  orientation: string | number | null;
  imageWidth: number | null;
  imageHeight: number | null;
  imageFormat: string;
  colorSpace: string | null;
  sha256: string;
  warnings: string[];
}

export interface UploadResponse {
  imageId: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  sha256: string;
  previewUrl: string;
  exifFindings: ExifFindings;
}

export interface VisionFindings {
  summary: string;
  sceneType: string;
  objects: string[];
  landmarks: string[];
  embeddedTextOcr: string;
  weatherAndLighting: string;
  visualCuesForDateOrLocation: string[];
  manipulationSignals: string[];
  aiGenerationRisk: 'LOW' | 'MODERATE' | 'ELEVATED' | 'UNDETERMINED';
  aiGenerationRationale: string;
}

export interface ExtractedClaim {
  claim: string;
  category: 'EVENT' | 'LOCATION' | 'DATE' | 'PERSON' | 'GENERAL';
  verifiable: boolean;
}

export interface NlpFindings {
  claims: ExtractedClaim[];
  people: string[];
  locations: string[];
  organizations: string[];
  events: string[];
  dates: string[];
  temporalExpressions: string[];
  keywords: string[];
  relativeDateNote: string | null;
  captionProvided: boolean;
}

export interface EvidenceItem {
  id: string;
  title: string;
  url: string;
  publisher: string;
  publishedDate: string | null;
  snippet: string;
  claimAssociation: string;
  classification: EvidenceClassification;
  credibilityScore: number;
  credibilityTier: 'HIGH' | 'MODERATE' | 'LOW' | 'UNKNOWN';
  credibilityRationale: string;
  retrievedAt: string;
}

export interface DiscrepancyItem {
  category: DiscrepancyCategory;
  severity: SeverityType;
  title: string;
  detail: string;
}

export interface ConfidenceBreakdown {
  overallScore: number;
  label: 'HIGH' | 'MODERATE' | 'LOW' | 'VERY_LOW';
  evidenceQualityScore: number;
  consistencyScore: number;
  metadataIntegrityScore: number;
  penaltyForConflicts: number;
  penaltyForMissingInfo: number;
  methodologyNote: string;
}

export interface VerificationReport {
  verificationId: string;
  timestamp: string;
  providerMode: 'LIVE_MULTIMODAL_GROUNDED' | 'LIVE_VISION_NO_SEARCH' | 'LOCAL_EXIF_ONLY';
  image: {
    id: string;
    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    sha256: string;
    previewUrl: string;
  };
  caption: string;
  sourceUrl: string | null;
  extractedClaims: ExtractedClaim[];
  verdict: VerdictType;
  severity: SeverityType;
  confidence: ConfidenceBreakdown;
  explanation: string;
  exifFindings: ExifFindings;
  visionFindings: VisionFindings;
  ocrResults: string;
  nlpFindings: NlpFindings;
  temporalAnalysis: string;
  geographicalAnalysis: string;
  contextualAnalysis: string;
  discrepancies: DiscrepancyItem[];
  supportingEvidence: EvidenceItem[];
  contradictingEvidence: EvidenceItem[];
  contextualEvidence: EvidenceItem[];
  evidenceUrls: string[];
  limitations: string[];
}

export interface HistoryRow {
  verificationId: string;
  caption: string;
  originalFilename: string;
  verdict: VerdictType;
  severity: SeverityType;
  confidenceScore: number;
  summaryExplanation: string;
  providerMode: string;
  createdAt: string;
  previewUrl: string;
}

export interface DashboardStats {
  totalAnalyzed: number;
  trueCount: number;
  misleadingCount: number;
  falseCount: number;
  insufficientCount: number;
  averageConfidence: number;
  recentReports: Array<{
    verificationId: string;
    caption: string;
    originalFilename: string;
    verdict: VerdictType;
    severity: SeverityType;
    confidenceScore: number;
    createdAt: string;
    previewUrl: string;
  }>;
  verdictDistribution: Array<{ name: string; key: VerdictType; value: number; color: string }>;
  weeklyActivity: Array<{ day: string; date: string; count: number; avgConfidence: number }>;
  confidenceTrend: Array<{ label: string; score: number; verdict: VerdictType }>;
  systemReadiness: {
    databaseReady: boolean;
    exifEngineReady: boolean;
    visionEngineReady: boolean;
    searchGroundingReady: boolean;
    readinessPercent: number;
  };
}

export interface HealthResponse {
  status: string;
  timestamp: string;
  database: string;
  engines: {
    exifMetadata: string;
    multimodalVision: string;
    nlpClaimExtraction: string;
    webSearchGrounding: string;
    googleCustomSearch: string;
    googleCloudVision: string;
    openaiVision: string;
    reverseImageSearch: string;
  };
}

export type ChatAssessmentType = 'TRUE' | 'MISLEADING' | 'FALSE' | 'CONTEXT';

export interface ChatVerifyMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  assessment?: ChatAssessmentType;
  citations?: Array<{ url: string; title: string }>;
  searchUsed?: boolean;
  timestamp: string;
}

export interface ChatVerifyResponse {
  reply: string;
  assessment: ChatAssessmentType;
  citations: Array<{ url: string; title: string }>;
  searchUsed: boolean;
  timestamp: string;
}
