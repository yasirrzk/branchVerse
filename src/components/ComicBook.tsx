import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Sparkles, Terminal } from 'lucide-react';
import type { GitStoryData } from '../types/story';
import { CommitCity3D } from './CommitCity3D';
import { CoverEmblem3D } from './CoverEmblem3D';
import { PopPanel } from './PopPanel';

interface ComicBookProps {
  story: GitStoryData;
}

const PAGES = [
  { id: 0, label: 'COVER' },
  { id: 1, label: 'P.1 SKYLINE 3D' },
  { id: 2, label: 'P.2 NEMESIS & DRAMA' },
  { id: 3, label: 'P.3 HERO CARD 3D' },
];

export function ComicBook({ story }: ComicBookProps) {
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const goToPage = (target: number) => {
    const clamped = Math.max(0, Math.min(PAGES.length - 1, target));
    if (clamped === page) return;
    setDirection(clamped > page ? 'next' : 'prev');
    setPage(clamped);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') goToPage(page + 1);
      if (e.key === 'ArrowLeft') goToPage(page - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [page]);

  const maxHour = Math.max(...story.hourlyActivity, 1);
  const peakHour = story.hourlyActivity.indexOf(maxHour);
  const maxTargetCount = Math.max(...story.topTargets.map((t) => t.count), 1);

  const handleCardMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setCardTilt({
      rx: (0.5 - py) * 20,
      ry: (px - 0.5) * 24,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const resetCard = () => setCardTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  return (
    <div className="book-stage">
      <div
        key={`${story.title}-${page}`}
        className={`comic-page ${direction === 'prev' ? 'flip-prev' : ''}`}
      >
        {/* PAGE 0: RETRO COMIC COVER */}
        {page === 0 && (
          <div>
            <div className="cover-header">
              <div className="issue-stamp">
                ISSUE
                <strong>{story.issueNumber}</strong>
                {story.source.toUpperCase()}
              </div>
              <div className="masthead">
                <h1>BRANCHVERSE</h1>
                <span>{story.periodLabel}</span>
              </div>
              <div className="issue-stamp">
                PRICE
                <strong>FREE</strong>
                APPROVED BY GIT
              </div>
            </div>

            <div className="cover-body">
              <PopPanel className="cover-hero-box" maxTilt={5}>
                <div className="pop-layer">
                  <span className="caption-box red">STARRING</span>
                  <div className="cover-avatar-row">
                    {story.avatarUrl && (
                      <img src={story.avatarUrl} alt={story.title} className="cover-avatar" />
                    )}
                    <div>
                      <h2 className="cover-title">{story.title}</h2>
                    </div>
                  </div>
                  <p className="cover-subtitle">{story.subtitle}</p>

                  <div className="cover-stats-grid">
                    <div className="stat-burst">
                      <strong>{story.stats.totalCommits.toLocaleString()}</strong>
                      <span>COMMITS</span>
                    </div>
                    <div className="stat-burst">
                      <strong>{story.stats.longestStreak}D</strong>
                      <span>BEST STREAK</span>
                    </div>
                    <div className="stat-burst">
                      <strong>{story.stats.activeDays}</strong>
                      <span>ACTIVE DAYS</span>
                    </div>
                  </div>

                  <button className="comic-btn" onClick={() => goToPage(1)}>
                    OPEN ISSUE #1 <ChevronRight size={20} />
                  </button>
                </div>
              </PopPanel>

              <PopPanel className="cover-3d-stage" maxTilt={8}>
                <span className="caption-box">INTERACTIVE 3D EMBLEM</span>
                <CoverEmblem3D accentColor={story.archetype.accentColor} />
                <div style={{ fontFamily: 'Space Mono, monospace', fontSize: '0.78rem', opacity: 0.9 }}>
                  ARCHETYPE: <strong>{story.archetype.codeName}</strong>
                </div>
              </PopPanel>
            </div>

            <div className="barcode-strip">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="barcode" />
                <div style={{ fontFamily: 'Space Mono, monospace', fontSize: '0.75rem', fontWeight: 700 }}>
                  SPECIAL COLLECTOR EDITION
                  <br />
                  USE ← / → KEYS TO FLIP PAGES
                </div>
              </div>
              {story.profileUrl && (
                <a
                  href={story.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="comic-btn btn-cyan"
                  style={{ textDecoration: 'none' }}
                >
                  VIEW GITHUB PROFILE
                </a>
              )}
            </div>
          </div>
        )}

        {/* PAGE 1: 3D COMMIT SKYLINE + CODING RHYTHM */}
        {page === 1 && (
          <div>
            <span className="caption-box">
              CHAPTER 1 · MEANWHILE, ACROSS 12 MONTHS OF COMMITS...
            </span>

            <CommitCity3D monthly={story.monthlyActivity} />

            <div className="two-col-grid">
              <PopPanel maxTilt={5}>
                <div className="pop-layer">
                  <span className="caption-box cyan">24-HOUR CODING CLOCK</span>
                  <div className="hourly-chart">
                    {story.hourlyActivity.map((count, hour) => {
                      const pct = Math.max(6, Math.round((count / maxHour) * 100));
                      const isNight = hour >= 22 || hour <= 4;
                      return (
                        <div
                          key={hour}
                          className="hour-bar-wrap"
                          title={`${String(hour).padStart(2, '0')}:00 — ${count} commits`}
                        >
                          <div
                            className={`hour-bar ${isNight ? 'night' : ''}`}
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="hour-axis">
                    <span>00:00</span>
                    <span>06:00</span>
                    <span>12:00</span>
                    <span>18:00</span>
                    <span>23:00</span>
                  </div>
                  <p style={{ margin: '10px 0 0', fontWeight: 700, fontSize: '0.92rem' }}>
                    Peak Hour: <strong>{String(peakHour).padStart(2, '0')}:00</strong> ({maxHour} commits) · Red bars = Late-Night Grind!
                  </p>
                </div>
              </PopPanel>

              <PopPanel maxTilt={5}>
                <div className="pop-layer">
                  <span className="caption-box red">ORIGIN & LATEST DISPATCH</span>
                  <div className="speech-bubble">
                    "{story.notableCommits.firstCommit.message}"
                    <div className="speech-meta">
                      ORIGIN · {story.notableCommits.firstCommit.date}
                      {story.notableCommits.firstCommit.repo
                        ? ` · ${story.notableCommits.firstCommit.repo}`
                        : ''}
                    </div>
                  </div>
                  <div className="speech-bubble" style={{ marginBottom: 0 }}>
                    "{story.notableCommits.latestCommit.message}"
                    <div className="speech-meta">
                      LATEST · {story.notableCommits.latestCommit.date}
                      {story.notableCommits.latestCommit.repo
                        ? ` · ${story.notableCommits.latestCommit.repo}`
                        : ''}
                    </div>
                  </div>
                </div>
              </PopPanel>
            </div>
          </div>
        )}

        {/* PAGE 2: ARCH-NEMESIS, PLOT TWIST & COMMIT VOCABULARY */}
        {page === 2 && (
          <div>
            <span className="caption-box red">
              CHAPTER 2 · MAIN QUESTS, PLOT TWISTS & BATTLE CRIES!
            </span>

            <div className="two-col-grid" style={{ marginTop: 6 }}>
              <PopPanel maxTilt={5}>
                <div className="pop-layer">
                  <span className="caption-box">
                    {story.source === 'local' ? 'TOP HOTSPOT FILES' : 'MOST ACTIVE REPOS'}
                  </span>
                  <div className="target-list">
                    {story.topTargets.length === 0 && (
                      <p style={{ fontWeight: 700 }}>No repositories or hotspot files captured.</p>
                    )}
                    {story.topTargets.map((item, idx) => (
                      <div key={item.name} className="target-row">
                        <div className="target-row-top">
                          <span>
                            #{idx + 1} {item.name}
                          </span>
                          <span>{item.count} commits</span>
                        </div>
                        <div className="target-bar-bg">
                          <div
                            className="target-bar-fill"
                            style={{
                              width: `${Math.max(10, Math.round((item.count / maxTargetCount) * 100))}%`,
                              background: idx === 0 ? '#e63946' : idx === 1 ? '#00b4d8' : '#ffbe0b',
                            }}
                          />
                        </div>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, opacity: 0.85 }}>
                          {item.language ? `[${item.language}] ` : ''}
                          {item.detail}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </PopPanel>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <PopPanel className="starburst-panel" maxTilt={7}>
                  <div className="pop-layer">
                    <div className="kaboom-badge">
                      <Flame size={22} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      KABOOM!
                    </div>
                    <div className="speech-bubble" style={{ textAlign: 'left' }}>
                      "{story.notableCommits.dramaticCommit.message}"
                      <div className="speech-meta">
                        {story.notableCommits.dramaticCommit.impactLabel || 'BIGGEST PLOT TWIST'} ·{' '}
                        {story.notableCommits.dramaticCommit.date}
                      </div>
                    </div>
                    <div className="speech-bubble" style={{ textAlign: 'left', marginBottom: 0 }}>
                      "{story.notableCommits.funniestCommit.message}"
                      <div className="speech-meta">
                        MOST RELATABLE COMMIT · {story.notableCommits.funniestCommit.date}
                      </div>
                    </div>
                  </div>
                </PopPanel>

                <PopPanel maxTilt={5}>
                  <div className="pop-layer">
                    <span className="caption-box cyan">LANGUAGE ARSENAL & TOP WORDS</span>
                    <div className="lang-bar">
                      {story.languages.map((lang) => (
                        <div
                          key={lang.name}
                          style={{ width: `${Math.max(4, lang.percent)}%`, background: lang.color }}
                          title={`${lang.name} ${lang.percent}%`}
                        />
                      ))}
                    </div>
                    <div className="lang-legend">
                      {story.languages.map((lang) => (
                        <span key={lang.name}>
                          <span className="lang-dot" style={{ background: lang.color }} />
                          {lang.name} {lang.percent}%
                        </span>
                      ))}
                    </div>

                    <div className="word-cloud">
                      {story.topWords.map((w) => (
                        <span key={w.word} className="word-sticker">
                          "{w.word}" ×{w.count}
                        </span>
                      ))}
                    </div>
                  </div>
                </PopPanel>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 3: 3D HOLOGRAPHIC COLLECTOR CARD */}
        {page === 3 && (
          <div>
            <span className="caption-box">
              BACK COVER · COLLECTOR'S 3D HOLOGRAPHIC HERO CARD
            </span>

            <div className="back-cover-grid">
              <div className="foil-card-stage">
                <div
                  className="foil-card"
                  onPointerMove={handleCardMove}
                  onPointerLeave={resetCard}
                  style={{
                    transform: `rotateX(${cardTilt.rx.toFixed(1)}deg) rotateY(${cardTilt.ry.toFixed(1)}deg)`,
                  }}
                >
                  <div
                    className="foil-sheen"
                    style={{
                      background: `radial-gradient(circle at ${cardTilt.gx}% ${cardTilt.gy}%, rgba(255,255,255,0.85), rgba(0,180,216,0.35) 30%, rgba(255,190,11,0.3) 55%, transparent 75%)`,
                    }}
                  />
                  <div className="foil-card-top">
                    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '0.74rem', fontWeight: 700 }}>
                      <Sparkles size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      FOIL EDITION {story.issueNumber}
                    </span>
                    <span className="power-pill">PWR {story.archetype.powerLevel}</span>
                  </div>

                  <div className="archetype-title">{story.archetype.codeName}</div>
                  <p style={{ margin: '0 0 12px', fontWeight: 700, lineHeight: 1.4, fontSize: '0.96rem' }}>
                    {story.archetype.tagline}
                  </p>

                  <div className="badge-row">
                    {story.archetype.badges.map((b) => (
                      <span key={b} className="hero-badge">
                        {b}
                      </span>
                    ))}
                  </div>

                  <div className="card-spec-box">
                    <div>
                      <strong>SIGNATURE MOVE:</strong> {story.archetype.signatureMove}
                    </div>
                    <div>
                      <strong>WEAKNESS:</strong> {story.archetype.weakness}
                    </div>
                    <div>
                      <strong>REPOS / FILES:</strong> {story.stats.reposOrFilesTouched}
                    </div>
                    {story.stats.linesAdded + story.stats.linesDeleted > 0 && (
                      <div>
                        <strong>CODE CHURN:</strong> +{story.stats.linesAdded.toLocaleString()} / -
                        {story.stats.linesDeleted.toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <PopPanel maxTilt={5}>
                  <div className="pop-layer">
                    <span className="caption-box cyan">
                      <Terminal size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      SCAN ANY LOCAL GIT REPO
                    </span>
                    <p style={{ margin: '6px 0', fontWeight: 700 }}>
                      Mau bikin komik dari repo git lokal di laptop lu? Jalankan perintah ini di folder project:
                    </p>
                    <div className="cli-box">
                      npm run analyze -- /path/ke/repo-lokal-lu
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: '0.88rem', fontWeight: 700 }}>
                      Hasilnya otomatis tersimpan ke <code>public/local-story.json</code>, lalu tinggal klik tombol{' '}
                      <strong>LOAD LOCAL JSON</strong> di bar atas!
                    </p>
                  </div>
                </PopPanel>

                <PopPanel maxTilt={5}>
                  <div className="pop-layer">
                    <span className="caption-box red">TO BE CONTINUED...</span>
                    <p style={{ margin: '6px 0 12px', fontWeight: 700 }}>
                      Arahkan kursor ke kartu kolektor di sebelah kiri buat lihat efek kilap 3D foil-nya, atau klik{' '}
                      <strong>PRINT / PDF</strong> buat simpan edisi komik ini!
                    </p>
                    <button className="comic-btn btn-dark" onClick={() => goToPage(0)}>
                      BACK TO COVER
                    </button>
                  </div>
                </PopPanel>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Page Navigation */}
      <div className="book-nav">
        <button
          className="comic-btn btn-paper"
          onClick={() => goToPage(page - 1)}
          disabled={page === 0}
        >
          <ChevronLeft size={18} /> PREV PAGE
        </button>

        <div className="page-tabs">
          {PAGES.map((p) => (
            <button
              key={p.id}
              className={`page-tab ${page === p.id ? 'active' : ''}`}
              onClick={() => goToPage(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          className="comic-btn"
          onClick={() => goToPage(page + 1)}
          disabled={page === PAGES.length - 1}
        >
          NEXT PAGE <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
