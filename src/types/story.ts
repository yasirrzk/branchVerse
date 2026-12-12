export type StorySource = 'github' | 'local' | 'demo';

export interface MonthlyPoint {
  key: string; // YYYY-MM
  label: string; // e.g., "JAN"
  commits: number;
}

export interface TargetItem {
  name: string;
  count: number;
  detail: string;
  language?: string;
}

export interface LanguageItem {
  name: string;
  percent: number;
  color: string;
}

export interface NotableCommit {
  date: string;
  message: string;
  repo?: string;
  impactLabel?: string;
}

export interface DeveloperArchetype {
  codeName: string;
  tagline: string;
  powerLevel: number;
  badges: string[];
  weakness: string;
  signatureMove: string;
  accentColor: string;
}

export interface GitStoryData {
  source: StorySource;
  issueNumber: string;
  title: string;
  subtitle: string;
  avatarUrl?: string;
  profileUrl?: string;
  periodLabel: string;
  stats: {
    totalCommits: number;
    activeDays: number;
    longestStreak: number;
    reposOrFilesTouched: number;
    linesAdded: number;
    linesDeleted: number;
    starsOrContributors: number;
  };
  monthlyActivity: MonthlyPoint[];
  hourlyActivity: number[]; // 24 buckets (0-23)
  topTargets: TargetItem[];
  topWords: Array<{ word: string; count: number }>;
  languages: LanguageItem[];
  notableCommits: {
    firstCommit: NotableCommit;
    latestCommit: NotableCommit;
    dramaticCommit: NotableCommit;
    funniestCommit: NotableCommit;
  };
  archetype: DeveloperArchetype;
  note?: string;
}

export interface RawCommit {
  hash: string;
  date: string; // ISO string
  message: string;
  repo?: string;
  additions?: number;
  deletions?: number;
  files?: string[];
}
