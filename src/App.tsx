import { useRef, useState } from 'react';
import { BookOpen, Github, KeyRound, Printer, Upload } from 'lucide-react';
import { ComicBook } from './components/ComicBook';
import { DEMO_STORY } from './data/demoStory';
import { fetchGitHubYearStory } from './services/githubFetcher';
import type { GitStoryData } from './types/story';

export default function App() {
  const [story, setStory] = useState<GitStoryData>(DEMO_STORY);
  const [username, setUsername] = useState('');
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleGitHubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchGitHubYearStory(username, token || undefined);
      setStory(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat profil GitHub.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadLocalJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as GitStoryData;
      if (!parsed.title || !parsed.monthlyActivity) {
        throw new Error('Format JSON tidak sesuai dengan output git-storyteller.');
      }
      setStory(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const handleLoadPublicLocal = async () => {
    setError(null);
    try {
      const res = await fetch('/local-story.json');
      if (!res.ok) {
        fileInputRef.current?.click();
        return;
      }
      const parsed = (await res.json()) as GitStoryData;
      setStory(parsed);
    } catch {
      fileInputRef.current?.click();
    }
  };

  return (
    <div className="app-shell">
      <header className="control-bar">
        <div className="brand-tag">BRANCHVERSE</div>

        <form className="github-form" onSubmit={handleGitHubSubmit}>
          <input
            type="text"
            className="comic-input"
            placeholder="GitHub username (e.g. torvalds)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-label="GitHub username"
          />

          {showToken && (
            <input
              type="password"
              className="comic-input token-input"
              placeholder="Optional GitHub Token (365d GraphQL)"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              aria-label="Optional GitHub token"
            />
          )}

          <button
            type="button"
            className="comic-btn btn-paper"
            title="Optional GitHub Token for full 365-day GraphQL calendar"
            onClick={() => setShowToken((v) => !v)}
          >
            <KeyRound size={16} />
          </button>

          <button type="submit" className="comic-btn" disabled={loading}>
            <Github size={17} />
            {loading ? 'SCANNING...' : 'REVIEW 1 YEAR!'}
          </button>
        </form>

        <div className="action-group">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleLoadLocalJson}
          />
          <button
            type="button"
            className="comic-btn btn-cyan"
            onClick={handleLoadPublicLocal}
            title="Load local-story.json generated via npm run analyze"
          >
            <Upload size={16} /> LOCAL JSON
          </button>
          <button
            type="button"
            className="comic-btn btn-paper"
            onClick={() => {
              setError(null);
              setStory(DEMO_STORY);
            }}
          >
            <BookOpen size={16} /> DEMO
          </button>
          <button
            type="button"
            className="comic-btn btn-dark"
            onClick={() => window.print()}
          >
            <Printer size={16} /> PDF
          </button>
        </div>
      </header>

      {error && (
        <div className="status-banner error">
          <span>⚠️ {error}</span>
          <button
            type="button"
            className="comic-btn btn-paper"
            style={{ padding: '2px 10px', fontSize: '0.85rem' }}
            onClick={() => setError(null)}
          >
            DISMISS
          </button>
        </div>
      )}

      {!error && story.note && (
        <div className="status-banner">
          <span>📰 {story.note}</span>
          <span>SOURCE: {story.source.toUpperCase()}</span>
        </div>
      )}

      <ComicBook story={story} />
    </div>
  );
}
