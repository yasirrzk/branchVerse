import type {
  DeveloperArchetype,
  GitStoryData,
  LanguageItem,
  MonthlyPoint,
  NotableCommit,
  RawCommit,
  StorySource,
  TargetItem,
} from '../types/story';

const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'your', 'have',
  'merge', 'branch', 'pull', 'request', 'main', 'master', 'origin', 'feat', 'chore',
  'yang', 'dan', 'untuk', 'dari', 'pada', 'dengan', 'ini', 'itu', 'ke', 'di',
]);

const FUNNY_PATTERNS = [
  /wip/i,
  /oops/i,
  /typo/i,
  /idk/i,
  /final/i,
  /pls|please/i,
  /work/i,
  /again/i,
  /broken|broke/i,
  /hack/i,
  /wtf|lmao|lol|anjir|wkwk|capek|ngantuk|benerin|coba/i,
  /quick fix|hotfix/i,
];

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Python: '#3572a5',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  Dart: '#00b4ab',
  Kotlin: '#a97bff',
  PHP: '#4f5d95',
  Ruby: '#701516',
  Shell: '#89e051',
};

export function getLanguageColor(lang: string): string {
  return LANG_COLORS[lang] ?? '#e63946';
}

export function buildLast12MonthsSkeleton(referenceDate = new Date()): MonthlyPoint[] {
  const points: MonthlyPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    points.push({
      key,
      label: MONTH_NAMES[d.getMonth()],
      commits: 0,
    });
  }
  return points;
}

export function computeLongestStreak(dayKeys: string[]): number {
  if (dayKeys.length === 0) return 0;
  const sorted = Array.from(new Set(dayKeys)).sort();
  let best = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1] + 'T00:00:00Z').getTime();
    const curr = new Date(sorted[i] + 'T00:00:00Z').getTime();
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) {
      current += 1;
      if (current > best) best = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return best;
}

export function computeTopWords(commits: RawCommit[]): Array<{ word: string; count: number }> {
  const freq = new Map<string, number>();
  for (const c of commits) {
    const firstLine = c.message.split('\n')[0] ?? '';
    const tokens = firstLine
      .toLowerCase()
      .replace(/[^a-z0-9\s_-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
    for (const word of tokens) {
      freq.set(word, (freq.get(word) ?? 0) + 1);
    }
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));
}

export function pickArchetype(params: {
  hourlyActivity: number[];
  totalCommits: number;
  longestStreak: number;
  linesDeleted: number;
  linesAdded: number;
  fixRatio: number;
}): DeveloperArchetype {
  const { hourlyActivity, totalCommits, longestStreak, linesDeleted, linesAdded, fixRatio } = params;
  const totalHourCommits = hourlyActivity.reduce((a, b) => a + b, 0) || 1;
  const nightCommits =
    hourlyActivity.slice(22, 24).reduce((a, b) => a + b, 0) +
    hourlyActivity.slice(0, 5).reduce((a, b) => a + b, 0);
  const morningCommits = hourlyActivity.slice(5, 11).reduce((a, b) => a + b, 0);

  const nightShare = nightCommits / totalHourCommits;
  const morningShare = morningCommits / totalHourCommits;
  const powerLevel = Math.min(99, Math.max(42, Math.round(45 + Math.log10(totalCommits + 1) * 18 + longestStreak * 0.8)));

  if (nightShare >= 0.35) {
    return {
      codeName: 'THE MIDNIGHT ARCHITECT',
      tagline: 'When the city sleeps, the terminal glows. Peak clarity strikes past 11 PM.',
      powerLevel,
      badges: ['NIGHT OWL', 'CAFFEINE POWERED', 'DARK MODE ONLY'],
      weakness: '9:00 AM Standup Meetings',
      signatureMove: '2 AM Force-Push Miracle',
      accentColor: '#ffbe0b',
    };
  }

  if (linesDeleted > linesAdded * 0.65 && linesDeleted > 200) {
    return {
      codeName: 'THE CODE ANNIHILATOR',
      tagline: 'Fears no legacy file. Deletes more lines than mortals dare to write.',
      powerLevel,
      badges: ['REFACTOR TITAN', 'ZERO MERCY', 'CLEAN FREAK'],
      weakness: 'Spaghetti Code Without Tests',
      signatureMove: 'KABOOM! Mass Deletion',
      accentColor: '#e63946',
    };
  }

  if (fixRatio >= 0.32) {
    return {
      codeName: 'CAPTAIN HOTFIX',
      tagline: 'No bug escapes the radar. Patches production faster than the speed of sound.',
      powerLevel,
      badges: ['BUG HUNTER', 'SPEEDRUNNER', 'DEPLOY BRAVE'],
      weakness: '"Works on My Machine"',
      signatureMove: 'Triple-Tap Hotfix Combo',
      accentColor: '#00b4d8',
    };
  }

  if (longestStreak >= 14) {
    return {
      codeName: 'THE IRON STREAKER',
      tagline: 'Unstoppable daily momentum. Green squares fear breaking the chain.',
      powerLevel,
      badges: ['STREAK MONSTER', 'DISCIPLINE +100', 'DAILY GRIND'],
      weakness: 'Unplugged Weekends',
      signatureMove: '11:58 PM Streak Saver',
      accentColor: '#2ec4b6',
    };
  }

  if (morningShare >= 0.35) {
    return {
      codeName: 'THE DAWN BUILDER',
      tagline: 'Ships features before the rest of the team even brews their coffee.',
      powerLevel,
      badges: ['EARLY BIRD', 'FRESH MIND', 'SHIP FAST'],
      weakness: 'Late-Night Scope Creep',
      signatureMove: 'Sunrise PR Drop',
      accentColor: '#ff9f1c',
    };
  }

  return {
    codeName: 'THE VERSATILE ALCHEMIST',
    tagline: 'Balances creation, chaos, and shipping across every hour of the clock.',
    powerLevel,
    badges: ['FULL-SPECTRUM', 'SHIPPER', 'GIT WIZARD'],
    weakness: 'Naming Variables',
    signatureMove: 'Clean Commit Cascade',
    accentColor: '#e63946',
  };
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function buildStoryFromCommits(options: {
  source: StorySource;
  title: string;
  subtitle: string;
  avatarUrl?: string;
  profileUrl?: string;
  commits: RawCommit[];
  monthlyOverride?: MonthlyPoint[];
  totalCommitsOverride?: number;
  activeDaysOverride?: number;
  longestStreakOverride?: number;
  topTargets: TargetItem[];
  languages: LanguageItem[];
  reposOrFilesTouched: number;
  starsOrContributors: number;
  note?: string;
}): GitStoryData {
  const now = new Date();
  const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
  const sortedCommits = [...options.commits].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const monthlyMap = new Map<string, MonthlyPoint>();
  const skeleton = options.monthlyOverride ?? buildLast12MonthsSkeleton(now);
  for (const m of skeleton) {
    monthlyMap.set(m.key, { ...m });
  }

  const hourlyActivity = new Array<number>(24).fill(0);
  const dayKeys: string[] = [];
  let linesAdded = 0;
  let linesDeleted = 0;
  let fixCount = 0;

  for (const c of sortedCommits) {
    const d = new Date(c.date);
    if (!Number.isNaN(d.getTime())) {
      hourlyActivity[d.getHours()] += 1;
      const dayKey = d.toISOString().slice(0, 10);
      dayKeys.push(dayKey);

      if (!options.monthlyOverride) {
        const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const bucket = monthlyMap.get(mKey);
        if (bucket) bucket.commits += 1;
      }
    }
    linesAdded += c.additions ?? 0;
    linesDeleted += c.deletions ?? 0;
    if (/\b(fix|bug|hotfix|patch|typo|benerin)\b/i.test(c.message)) {
      fixCount += 1;
    }
  }

  const totalCommits = options.totalCommitsOverride ?? sortedCommits.length;
  const activeDays = options.activeDaysOverride ?? new Set(dayKeys).size;
  const longestStreak = options.longestStreakOverride ?? computeLongestStreak(dayKeys);

  const firstRaw = sortedCommits[0];
  const latestRaw = sortedCommits[sortedCommits.length - 1];

  // Pick dramatic commit (largest churn or longest message)
  let dramaticRaw = latestRaw;
  let bestDramaScore = -1;
  for (const c of sortedCommits) {
    const churn = (c.additions ?? 0) + (c.deletions ?? 0);
    const msgScore = /refactor|rewrite|migrate|launch|release|v2|initial|boom|delete|remove/i.test(c.message) ? 500 : 0;
    const score = churn + msgScore + c.message.length;
    if (score > bestDramaScore) {
      bestDramaScore = score;
      dramaticRaw = c;
    }
  }

  // Pick funniest / most relatable commit
  let funniestRaw = sortedCommits.find((c) => FUNNY_PATTERNS.some((re) => re.test(c.message)));
  if (!funniestRaw) {
    funniestRaw = [...sortedCommits].sort((a, b) => a.message.length - b.message.length)[0];
  }

  const toNotable = (c?: RawCommit, fallbackMsg = 'No commits captured yet'): NotableCommit => {
    if (!c) return { date: formatShortDate(now.toISOString()), message: fallbackMsg };
    const churn = (c.additions ?? 0) + (c.deletions ?? 0);
    return {
      date: formatShortDate(c.date),
      message: c.message.split('\n')[0].slice(0, 96),
      repo: c.repo,
      impactLabel: churn > 0 ? `+${c.additions ?? 0} / -${c.deletions ?? 0} LINES` : undefined,
    };
  };

  const archetype = pickArchetype({
    hourlyActivity,
    totalCommits,
    longestStreak,
    linesDeleted,
    linesAdded,
    fixRatio: sortedCommits.length > 0 ? fixCount / sortedCommits.length : 0,
  });

  const periodLabel = `1-YEAR CHRONICLE · ${MONTH_NAMES[oneYearAgo.getMonth()]} ${oneYearAgo.getFullYear()} – ${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;

  return {
    source: options.source,
    issueNumber: `#${now.getFullYear()}`,
    title: options.title,
    subtitle: options.subtitle,
    avatarUrl: options.avatarUrl,
    profileUrl: options.profileUrl,
    periodLabel,
    stats: {
      totalCommits,
      activeDays,
      longestStreak,
      reposOrFilesTouched: options.reposOrFilesTouched,
      linesAdded,
      linesDeleted,
      starsOrContributors: options.starsOrContributors,
    },
    monthlyActivity: Array.from(monthlyMap.values()),
    hourlyActivity,
    topTargets: options.topTargets,
    topWords: computeTopWords(sortedCommits),
    languages: options.languages,
    notableCommits: {
      firstCommit: toNotable(firstRaw, 'The origin commit is shrouded in mystery.'),
      latestCommit: toNotable(latestRaw, 'Waiting for the next legendary push.'),
      dramaticCommit: {
        ...toNotable(dramaticRaw, 'A massive plot twist shook the codebase!'),
        impactLabel:
          dramaticRaw && (dramaticRaw.additions || dramaticRaw.deletions)
            ? `+${dramaticRaw.additions ?? 0} / -${dramaticRaw.deletions ?? 0} LINES`
            : 'PLOT TWIST COMMIT!',
      },
      funniestCommit: toNotable(funniestRaw, '"fixed it for real this time"'),
    },
    archetype,
    note: options.note,
  };
}
