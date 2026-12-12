import type { GitStoryData, LanguageItem, MonthlyPoint, RawCommit, TargetItem } from '../types/story';
import {
  buildLast12MonthsSkeleton,
  buildStoryFromCommits,
  computeLongestStreak,
  getLanguageColor,
} from './storyAnalyzer';

interface GhUser {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  followers: number;
}

interface GhRepo {
  name: string;
  full_name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  pushed_at: string;
  fork: boolean;
}

interface GhCommit {
  sha: string;
  commit: {
    message: string;
    author: {
      date: string;
    };
  };
}

interface GraphQLCalendarResult {
  totalCommits: number;
  activeDays: number;
  longestStreak: number;
  monthly: MonthlyPoint[];
}

async function fetchGraphQLCalendar(
  username: string,
  token: string,
  fromIso: string,
  toIso: string
): Promise<GraphQLCalendarResult | null> {
  const query = `
    query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables: { login: username, from: fromIso, to: toIso },
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const collection = json?.data?.user?.contributionsCollection;
    if (!collection) return null;

    const skeleton = buildLast12MonthsSkeleton(new Date(toIso));
    const monthMap = new Map(skeleton.map((m) => [m.key, { ...m }]));
    const activeDayKeys: string[] = [];

    for (const week of collection.contributionCalendar.weeks) {
      for (const day of week.contributionDays) {
        if (day.contributionCount > 0) {
          activeDayKeys.push(day.date);
          const mKey = day.date.slice(0, 7);
          const bucket = monthMap.get(mKey);
          if (bucket) bucket.commits += day.contributionCount;
        }
      }
    }

    return {
      totalCommits:
        collection.contributionCalendar.totalContributions ??
        collection.totalCommitContributions,
      activeDays: activeDayKeys.length,
      longestStreak: computeLongestStreak(activeDayKeys),
      monthly: Array.from(monthMap.values()),
    };
  } catch {
    return null;
  }
}

export async function fetchGitHubYearStory(
  rawUsername: string,
  token?: string
): Promise<GitStoryData> {
  const username = rawUsername.trim().replace(/^@/, '');
  if (!username) {
    throw new Error('Masukkan username GitHub dulu ya!');
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  const now = new Date();
  const oneYearAgo = new Date(now);
  oneYearAgo.setFullYear(now.getFullYear() - 1);
  const sinceIso = oneYearAgo.toISOString();

  // 1. Fetch user profile
  const userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers });
  if (userRes.status === 404) {
    throw new Error(`User GitHub "@${username}" tidak ditemukan.`);
  }
  if (userRes.status === 403) {
    throw new Error('GitHub API rate limit tercapai (60 req/jam tanpa token). Coba masukkan GitHub Token opsional.');
  }
  if (!userRes.ok) {
    throw new Error(`Gagal mengambil profil GitHub (${userRes.status}).`);
  }
  const user: GhUser = await userRes.json();

  // 2. Fetch repos sorted by recent push
  const reposRes = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=100`,
    { headers }
  );
  const allRepos: GhRepo[] = reposRes.ok ? await reposRes.json() : [];

  const activeReposInYear = allRepos.filter((r) => new Date(r.pushed_at) >= oneYearAgo);
  const reposToInspect = (activeReposInYear.length > 0 ? activeReposInYear : allRepos).slice(0, token ? 14 : 8);

  // 3. Language breakdown across active repos (fallback all repos)
  const langSource = activeReposInYear.length > 0 ? activeReposInYear : allRepos;
  const langCounts = new Map<string, number>();
  let totalStars = 0;
  for (const r of allRepos) {
    totalStars += r.stargazers_count ?? 0;
  }
  for (const r of langSource) {
    if (r.language) {
      langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
    }
  }
  const totalLangHits = Array.from(langCounts.values()).reduce((a, b) => a + b, 0) || 1;
  const languages: LanguageItem[] = Array.from(langCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({
      name,
      percent: Math.round((count / totalLangHits) * 100),
      color: getLanguageColor(name),
    }));

  // 4. Fetch commits from top active repos in the past 1 year
  const commits: RawCommit[] = [];
  const repoCommitCount = new Map<string, number>();

  await Promise.all(
    reposToInspect.map(async (repo) => {
      try {
        const url = `https://api.github.com/repos/${repo.full_name}/commits?author=${encodeURIComponent(
          username
        )}&since=${encodeURIComponent(sinceIso)}&per_page=100`;
        const res = await fetch(url, { headers });
        if (!res.ok) return;
        const data: GhCommit[] = await res.json();
        if (!Array.isArray(data)) return;
        repoCommitCount.set(repo.name, data.length);
        for (const item of data) {
          commits.push({
            hash: item.sha.slice(0, 7),
            date: item.commit?.author?.date ?? repo.pushed_at,
            message: item.commit?.message ?? 'Update',
            repo: repo.name,
          });
        }
      } catch {
        // Ignore individual repo fetch failures (empty repo, etc.)
      }
    })
  );

  // 5. Optional GraphQL full-year contribution calendar when token is supplied
  const gqlCalendar = token?.trim()
    ? await fetchGraphQLCalendar(username, token.trim(), sinceIso, now.toISOString())
    : null;

  const topTargets: TargetItem[] = reposToInspect
    .map((repo) => ({
      name: repo.name,
      count: repoCommitCount.get(repo.name) ?? 0,
      detail: repo.description || (repo.fork ? 'Forked mission' : 'Active repository'),
      language: repo.language ?? undefined,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const note = gqlCalendar
    ? 'Full 365-day GraphQL calendar + commit logs active.'
    : `Scanned ${reposToInspect.length} most recently pushed public repos (last 12 months). Add an optional GitHub Token for full 365-day GraphQL stats.`;

  return buildStoryFromCommits({
    source: 'github',
    title: user.name || user.login,
    subtitle: user.bio || `@${user.login} · ${user.public_repos} public repos · ${user.followers} followers`,
    avatarUrl: user.avatar_url,
    profileUrl: user.html_url,
    commits,
    monthlyOverride: gqlCalendar?.monthly,
    totalCommitsOverride: gqlCalendar?.totalCommits,
    activeDaysOverride: gqlCalendar?.activeDays,
    longestStreakOverride: gqlCalendar?.longestStreak,
    topTargets,
    languages:
      languages.length > 0
        ? languages
        : [{ name: 'Code', percent: 100, color: '#e63946' }],
    reposOrFilesTouched: activeReposInYear.length || reposToInspect.length,
    starsOrContributors: totalStars,
    note,
  });
}
