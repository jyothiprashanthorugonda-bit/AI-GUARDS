import type {
  ConfidenceBreakdown,
  DiscrepancyItem,
  EvidenceItem,
  ExifFindings,
  NlpFindings,
  SeverityType,
  VerdictType,
  VerificationReport,
  VisionFindings,
} from '../types.ts';

export function buildVerificationReport(params: {
  verificationId: string;
  timestamp: string;
  providerMode: VerificationReport['providerMode'];
  image: {
    id: string;
    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    sha256: string;
  };
  caption: string;
  sourceUrl: string | null;
  exifFindings: ExifFindings;
  visionFindings: VisionFindings;
  nlpFindings: NlpFindings;
  evidenceItems: EvidenceItem[];
  discrepancies: DiscrepancyItem[];
  verdict: VerdictType;
  severity: SeverityType;
  confidence: ConfidenceBreakdown;
  explanation: string;
  temporalAnalysis: string;
  geographicalAnalysis: string;
  contextualAnalysis: string;
  limitations: string[];
}): VerificationReport {
  const supportingEvidence = params.evidenceItems.filter((e) => e.classification === 'SUPPORTING');
  const contradictingEvidence = params.evidenceItems.filter((e) => e.classification === 'CONTRADICTING');
  const contextualEvidence = params.evidenceItems.filter((e) => e.classification === 'CONTEXTUAL');

  return {
    verificationId: params.verificationId,
    timestamp: params.timestamp,
    providerMode: params.providerMode,
    image: {
      ...params.image,
      previewUrl: `/api/verify/file/${params.image.id}`,
    },
    caption: params.caption,
    sourceUrl: params.sourceUrl,
    extractedClaims: params.nlpFindings.claims,
    verdict: params.verdict,
    severity: params.severity,
    confidence: params.confidence,
    explanation: params.explanation,
    exifFindings: params.exifFindings,
    visionFindings: params.visionFindings,
    ocrResults: params.visionFindings.embeddedTextOcr,
    nlpFindings: params.nlpFindings,
    temporalAnalysis: params.temporalAnalysis,
    geographicalAnalysis: params.geographicalAnalysis,
    contextualAnalysis: params.contextualAnalysis,
    discrepancies: params.discrepancies,
    supportingEvidence,
    contradictingEvidence,
    contextualEvidence,
    evidenceUrls: Array.from(new Set(params.evidenceItems.map((e) => e.url))),
    limitations: params.limitations,
  };
}
