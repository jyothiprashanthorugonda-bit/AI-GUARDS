export interface CredibilityAssessment {
  publisher: string;
  score: number;
  tier: 'HIGH' | 'MODERATE' | 'LOW' | 'UNKNOWN';
  rationale: string;
}

const HIGH_TRUST_DOMAINS: Array<{ suffix: string; label: string; reason: string }> = [
  { suffix: '.gov', label: 'Government Portal', reason: 'Official government primary-source domain.' },
  { suffix: '.gov.in', label: 'Government of India', reason: 'Official government domain.' },
  { suffix: '.gov.uk', label: 'UK Government', reason: 'Official government domain.' },
  { suffix: '.edu', label: 'Academic Institution', reason: 'Verified academic domain.' },
  { suffix: '.int', label: 'International Organization', reason: 'Official intergovernmental body domain.' },
  { suffix: 'reuters.com', label: 'Reuters', reason: 'Established international news wire with editorial standards.' },
  { suffix: 'apnews.com', label: 'Associated Press', reason: 'Established news wire with independent fact-checking standards.' },
  { suffix: 'bbc.com', label: 'BBC', reason: 'Established public-service international news organization.' },
  { suffix: 'bbc.co.uk', label: 'BBC', reason: 'Established public-service international news organization.' },
  { suffix: 'snopes.com', label: 'Snopes', reason: 'Independent fact-checking organization.' },
  { suffix: 'politifact.com', label: 'PolitiFact', reason: 'Independent fact-checking organization.' },
  { suffix: 'altnews.in', label: 'Alt News', reason: 'IFCN-aligned fact-checking organization.' },
  { suffix: 'boomlive.in', label: 'BOOM Fact Check', reason: 'IFCN-aligned fact-checking organization.' },
  { suffix: 'factcheck.afp.com', label: 'AFP Fact Check', reason: 'AFP international verification bureau.' },
  { suffix: 'factcheck.org', label: 'FactCheck.org', reason: 'Nonpartisan fact-checking project.' },
  { suffix: 'fullfact.org', label: 'Full Fact', reason: 'Independent UK fact-checking charity.' },
  { suffix: 'thehindu.com', label: 'The Hindu', reason: 'Established newspaper of record with editorial review.' },
  { suffix: 'indianexpress.com', label: 'The Indian Express', reason: 'Established newspaper with editorial review.' },
  { suffix: 'nytimes.com', label: 'The New York Times', reason: 'Established newsroom with editorial review.' },
  { suffix: 'washingtonpost.com', label: 'The Washington Post', reason: 'Established newsroom with editorial review.' },
  { suffix: 'theguardian.com', label: 'The Guardian', reason: 'Established international news organization.' },
  { suffix: 'aljazeera.com', label: 'Al Jazeera', reason: 'International news broadcaster.' },
  { suffix: 'npr.org', label: 'NPR', reason: 'Public-service news organization.' },
  { suffix: 'nasa.gov', label: 'NASA', reason: 'Official scientific agency.' },
  { suffix: 'noaa.gov', label: 'NOAA', reason: 'Official weather and oceanic agency.' },
  { suffix: 'who.int', label: 'WHO', reason: 'Official global public health agency.' },
  { suffix: 'un.org', label: 'United Nations', reason: 'Official international organization.' },
  { suffix: 'wikipedia.org', label: 'Wikipedia', reason: 'Collaborative reference useful for background context; verify primary citations.' },
];

const LOW_TRUST_SOCIAL_DOMAINS: Array<{ suffix: string; label: string }> = [
  { suffix: 'twitter.com', label: 'X / Twitter' },
  { suffix: 'x.com', label: 'X / Twitter' },
  { suffix: 'facebook.com', label: 'Facebook' },
  { suffix: 'instagram.com', label: 'Instagram' },
  { suffix: 'tiktok.com', label: 'TikTok' },
  { suffix: 'reddit.com', label: 'Reddit' },
  { suffix: 'youtube.com', label: 'YouTube' },
  { suffix: 't.me', label: 'Telegram' },
  { suffix: 'pinterest.com', label: 'Pinterest' },
  { suffix: 'imgur.com', label: 'Imgur' },
];

export function evaluateSourceCredibility(url: string, providedTitle?: string): CredibilityAssessment {
  let hostname = '';
  try {
    const parsed = new URL(url);
    hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return {
      publisher: 'Unrecognized Source',
      score: 25,
      tier: 'UNKNOWN',
      rationale: 'URL could not be parsed for publisher verification.',
    };
  }

  for (const entry of HIGH_TRUST_DOMAINS) {
    if (hostname === entry.suffix || hostname.endsWith(entry.suffix) || (entry.suffix.startsWith('.') && hostname.endsWith(entry.suffix))) {
      const isWiki = hostname.endsWith('wikipedia.org');
      return {
        publisher: entry.label,
        score: isWiki ? 70 : 88,
        tier: isWiki ? 'MODERATE' : 'HIGH',
        rationale: entry.reason,
      };
    }
  }

  for (const social of LOW_TRUST_SOCIAL_DOMAINS) {
    if (hostname === social.suffix || hostname.endsWith(`.${social.suffix}`)) {
      return {
        publisher: social.label,
        score: 35,
        tier: 'LOW',
        rationale: 'User-generated social platform; content requires independent corroboration from primary or editorial sources.',
      };
    }
  }

  const label = hostname.split('.').slice(0, -1).join('.') || hostname;
  const formattedPublisher = providedTitle?.includes(' - ')
    ? providedTitle.split(' - ').pop()?.trim() || label
    : label.charAt(0).toUpperCase() + label.slice(1);

  return {
    publisher: formattedPublisher.slice(0, 60),
    score: 55,
    tier: 'MODERATE',
    rationale: 'Domain is not in the curated official/wire allowlist; evaluate article attribution and independent corroboration manually.',
  };
}
