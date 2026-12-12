#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const targetDir = path.resolve(process.argv[2] || process.cwd());
const outPath = path.resolve(process.cwd(), 'public/local-story.json');

const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const EXT_LANG = {
  ts: ['TypeScript', '#3178c6'],
  tsx: ['TypeScript', '#3178c6'],
  js: ['JavaScript', '#f7df1e'],
  jsx: ['JavaScript', '#f7df1e'],
  py: ['Python', '#3572a5'],
  go: ['Go', '#00add8'],
  rs: ['Rust', '#dea584'],
  css: ['CSS', '#563d7c'],
  html: ['HTML', '#e34c26'],
  sh: ['Shell', '#89e051'],
  md: ['Markdown', '#083fa1'],
  json: ['JSON', '#292929'],
};

function runGit(args) {
  return execFileSync('git', ['-C', targetDir, ...args], {
    encoding: 'utf8',
    maxBuffer: 50 * 1024 * 1024,
  });
}

try {
  const repoName = path.basename(targetDir);
  let raw = runGit([
    'log',
    '--since=1 year ago',
    '--pretty=format:===COMMIT===%n%h|%aI|%an|%s',
    '--numstat',
  ]);

  let scopeNote = 'Local repository scanned (last 12 months).';
  if (!raw.trim()) {
    raw = runGit(['log', '-n', '500', '--pretty=format:===COMMIT===%n%h|%aI|%an|%s', '--numstat']);
    scopeNote = 'No commits in the last year — scanned latest 500 commits instead.';
  }

  const blocks = raw.split('===COMMIT===').map((b) => b.trim()).filter(Boolean);
  const commits = [];
  const fileCounts = new Map();
  const extCounts = new Map();
  const authors = new Set();

  for (const block of blocks) {
    const lines = block.split('\n');
    const [hash, date, author, ...msgParts] = (lines[0] || '').split('|');
    if (!hash || !date) continue;
    authors.add(author || 'Unknown');
    let additions = 0;
    let deletions = 0;
    const files = [];

    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split('\t');
      if (parts.length === 3) {
        const add = Number.parseInt(parts[0], 10);
        const del = Number.parseInt(parts[1], 10);
        const file = parts[2].trim();
        if (!Number.isNaN(add)) additions += add;
        if (!Number.isNaN(del)) deletions += del;
        if (file) {
          files.push(file);
          fileCounts.set(file, (fileCounts.get(file) || 0) + 1);
          const ext = path.extname(file).slice(1).toLowerCase();
          if (EXT_LANG[ext]) {
            extCounts.set(EXT_LANG[ext][0], (extCounts.get(EXT_LANG[ext][0]) || 0) + 1);
          }
        }
      }
    }

    commits.push({
      hash,
      date,
      message: msgParts.join('|'),
      additions,
      deletions,
      files,
    });
  }

  const now = new Date();
  const monthly = [];
  const monthMap = new Map();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const entry = { key, label: MONTH_NAMES[d.getMonth()], commits: 0 };
    monthly.push(entry);
    monthMap.set(key, entry);
  }

  const hourlyActivity = new Array(24).fill(0);
  const dayKeys = new Set();
  let linesAdded = 0;
  let linesDeleted = 0;
  const wordFreq = new Map();
  const stop = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'merge', 'branch']);

  for (const c of commits) {
    const d = new Date(c.date);
    if (!Number.isNaN(d.getTime())) {
      hourlyActivity[d.getHours()] += 1;
      dayKeys.add(d.toISOString().slice(0, 10));
      const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthMap.get(mKey);
      if (bucket) bucket.commits += 1;
    }
    linesAdded += c.additions;
    linesDeleted += c.deletions;
    for (const w of c.message.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)) {
      if (w.length >= 3 && !stop.has(w)) {
        wordFreq.set(w, (wordFreq.get(w) || 0) + 1);
      }
    }
  }

  const sortedDays = Array.from(dayKeys).sort();
  let longestStreak = sortedDays.length > 0 ? 1 : 0;
  let cur = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const diff = Math.round(
      (new Date(sortedDays[i] + 'T00:00:00Z') - new Date(sortedDays[i - 1] + 'T00:00:00Z')) / 86400000
    );
    if (diff === 1) {
      cur += 1;
      if (cur > longestStreak) longestStreak = cur;
    } else if (diff > 1) {
      cur = 1;
    }
  }

  const totalExt = Array.from(extCounts.values()).reduce((a, b) => a + b, 0) || 1;
  const languages = Array.from(extCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({
      name,
      percent: Math.round((count / totalExt) * 100),
      color: Object.values(EXT_LANG).find((v) => v[0] === name)?.[1] || '#e63946',
    }));

  const sortedChrono = [...commits].sort((a, b) => new Date(a.date) - new Date(b.date));
  const dramatic = [...commits].sort((a, b) => b.additions + b.deletions - (a.additions + a.deletions))[0];
  const funniest =
    commits.find((c) => /wip|oops|typo|again|pls|final|hack|broken/i.test(c.message)) ||
    [...commits].sort((a, b) => a.message.length - b.message.length)[0];

  const fmtDate = (iso) =>
    iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';

  const story = {
    source: 'local',
    issueNumber: `#${now.getFullYear()}`,
    title: repoName.toUpperCase(),
    subtitle: `Local Git Repository · ${authors.size} contributor(s) · ${fileCounts.size} files touched`,
    periodLabel: `LOCAL REPO CHRONICLE · ${now.getFullYear()}`,
    stats: {
      totalCommits: commits.length,
      activeDays: dayKeys.size,
      longestStreak,
      reposOrFilesTouched: fileCounts.size,
      linesAdded,
      linesDeleted,
      starsOrContributors: authors.size,
    },
    monthlyActivity: monthly,
    hourlyActivity,
    topTargets: Array.from(fileCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        count,
        detail: 'Hotspot file — modified repeatedly across commits',
      })),
    topWords: Array.from(wordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([word, count]) => ({ word, count })),
    languages: languages.length > 0 ? languages : [{ name: 'Code', percent: 100, color: '#e63946' }],
    notableCommits: {
      firstCommit: {
        date: fmtDate(sortedChrono[0]?.date),
        message: sortedChrono[0]?.message || 'Origin commit',
      },
      latestCommit: {
        date: fmtDate(sortedChrono[sortedChrono.length - 1]?.date),
        message: sortedChrono[sortedChrono.length - 1]?.message || 'Latest commit',
      },
      dramaticCommit: {
        date: fmtDate(dramatic?.date),
        message: dramatic?.message || 'Massive refactor!',
        impactLabel: dramatic ? `+${dramatic.additions} / -${dramatic.deletions} LINES` : 'PLOT TWIST!',
      },
      funniestCommit: {
        date: fmtDate(funniest?.date),
        message: funniest?.message || 'fixed typo',
      },
    },
    archetype: {
      codeName: linesDeleted > linesAdded * 0.6 ? 'THE CODE ANNIHILATOR' : 'THE LOCAL FORGEMASTER',
      tagline: 'Crafts software directly in the trenches of the local repository.',
      powerLevel: Math.min(99, 55 + Math.round(Math.log10(commits.length + 1) * 18)),
      badges: ['LOCAL REPO', 'GIT VETERAN', `${authors.size} AUTHOR(S)`],
      weakness: 'Merge Conflicts on Friday',
      signatureMove: 'Interactive Rebase Slam',
      accentColor: '#ffbe0b',
    },
    note: scopeNote,
  };

  mkdirSync(path.dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(story, null, 2), 'utf8');
  console.log(`✅ Comic data generated at ${outPath} (${commits.length} commits from ${repoName})`);
} catch (err) {
  console.error('❌ Failed to analyze git repo:', err.message);
  process.exit(1);
}
