import React, { useEffect, useState } from 'react';
import {
  X,
  FolderGit2,
  RefreshCw,
  Link2,
  Trash2,
  Image as ImageIcon,
  AlertCircle,
  CheckCircle2,
  Plus,
  KeyRound,
} from 'lucide-react';
import type { GitHubBannerConfig } from '../utils/githubBanners';

interface GitHubBannerModalProps {
  open: boolean;
  config: GitHubBannerConfig;
  isSyncing: boolean;
  error: string | null;
  onClose: () => void;
  onSyncFolder: (folderUrl: string, token?: string) => void;
  onAddManualUrls: (rawLines: string) => void;
  onImportPrivateUrls: (urls: string[], token: string) => void;
  onToggleIncludeDefault: (include: boolean) => void;
  onRemoveUrl: (index: number) => void;
  onClearGitHub: () => void;
}

export const GitHubBannerModal: React.FC<GitHubBannerModalProps> = ({
  open,
  config,
  isSyncing,
  error,
  onClose,
  onSyncFolder,
  onAddManualUrls,
  onImportPrivateUrls,
  onToggleIncludeDefault,
  onRemoveUrl,
  onClearGitHub,
}) => {
  const [folderUrl, setFolderUrl] = useState(config.folderUrl);
  const [token, setToken] = useState('');
  const [manualText, setManualText] = useState('');
  const [thumbErr, setThumbErr] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open) {
      setFolderUrl(config.folderUrl);
      setManualText('');
      setThumbErr({});
    }
  }, [open, config.folderUrl]);

  if (!open) return null;

  const fileLabel = (url: string) => {
    try {
      const clean = url.split('?')[0];
      const parts = clean.split('/');
      return decodeURIComponent(parts[parts.length - 1] || url);
    } catch {
      return url;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Slideshow Banner dari GitHub"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <FolderGit2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Slideshow Banner dari GitHub
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Muat otomatis gambar banner dari repositori GitHub atau tempel link gambarnya
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan banner GitHub"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--danger)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Sync from GitHub Folder */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!folderUrl.trim()) return;
              onSyncFolder(folderUrl.trim(), token.trim() || undefined);
            }}
            className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4"
          >
            <div>
              <h3 className="text-sm font-bold text-[var(--text)]">
                1. Muat dari Folder / Repositori GitHub
              </h3>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Tempel link folder GitHub (misal{' '}
                <code className="rounded bg-[var(--surface)] px-1 py-0.5 font-mono-num text-[11px]">
                  https://github.com/user/repo/tree/main/public/assets
                </code>
                ). Untuk repositori <strong>Public</strong>, gambar langsung tampil tanpa token.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={folderUrl}
                onChange={(e) => setFolderUrl(e.target.value)}
                placeholder="https://github.com/username/repo/tree/main/public/assets"
                aria-label="Link repositori atau folder GitHub"
                className="min-w-[240px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSyncing || !folderUrl.trim()}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Memuat…' : 'Muat & Aktifkan Slideshow'}
              </button>
            </div>

            <div className="space-y-2">
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Token GitHub (opsional — hanya jika repo Private, tidak disimpan)"
                aria-label="Token GitHub opsional"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              {config.urls.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--muted)]">
                    Repo masih Private? Masukkan token baca lalu klik impor agar gambar tersimpan
                    di slideshow.
                  </span>
                  <button
                    type="button"
                    disabled={isSyncing || !token.trim()}
                    onClick={() => onImportPrivateUrls(config.urls, token.trim())}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Impor {config.urls.length} Gambar Pakai Token
                  </button>
                </div>
              )}
            </div>

            {config.lastSynced && config.folderUrl && (
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--success)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  Tersinkron terakhir:{' '}
                  {new Date(config.lastSynced).toLocaleString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            )}
          </form>

          {/* Paste Individual GitHub Image URLs */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualText.trim()) return;
              onAddManualUrls(manualText);
              setManualText('');
            }}
            className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <div>
              <h3 className="text-sm font-bold text-[var(--text)]">
                2. Atau Tempel Link Gambar GitHub Langsung
              </h3>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Tempel satu atau beberapa link gambar GitHub per baris (format{' '}
                <code className="rounded bg-[var(--surface-subtle)] px-1 font-mono-num text-[11px]">
                  github.com/.../blob/...
                </code>{' '}
                maupun{' '}
                <code className="rounded bg-[var(--surface-subtle)] px-1 font-mono-num text-[11px]">
                  raw.githubusercontent.com/...
                </code>
                ).
              </p>
            </div>

            <textarea
              rows={3}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={
                'https://github.com/username/repo/blob/main/banner-1.jpg\nhttps://github.com/username/repo/blob/main/banner-2.png'
              }
              aria-label="Daftar link gambar GitHub"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--muted)]">
                <input
                  type="checkbox"
                  checked={config.includeDefault}
                  onChange={(e) => onToggleIncludeDefault(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[var(--border)]"
                />
                <span>Sertakan banner bawaan di slideshow</span>
              </label>

              <button
                type="submit"
                disabled={!manualText.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambahkan Link ke Slideshow
              </button>
            </div>
          </form>

          {/* Active GitHub Images List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text)]">
                Daftar Gambar GitHub Aktif ({config.urls.length})
              </h3>
              {config.urls.length > 0 && (
                <button
                  type="button"
                  onClick={onClearGitHub}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--danger)] hover:border-[var(--danger)]"
                >
                  <Trash2 className="h-3 w-3" />
                  Hapus Semua
                </button>
              )}
            </div>

            {config.urls.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] px-4 py-6 text-center text-xs text-[var(--muted)]">
                Belum ada gambar dari GitHub yang dihubungkan. Masukkan link folder repositori atau
                tempel link gambar di atas.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
                {config.urls.map((url, idx) => (
                  <div
                    key={`${idx}-${url}`}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-[var(--surface-subtle)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {thumbErr[url] ? (
                        <div className="flex h-10 w-20 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)]">
                          <ImageIcon className="h-4 w-4" />
                        </div>
                      ) : (
                        <img
                          src={url}
                          alt={fileLabel(url)}
                          referrerPolicy="no-referrer"
                          onError={() => setThumbErr((prev) => ({ ...prev, [url]: true }))}
                          className="h-10 w-20 shrink-0 rounded border border-[var(--border)] bg-[var(--surface-subtle)] object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
                          <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                          <span className="truncate">{fileLabel(url)}</span>
                        </div>
                        <div className="flex items-center gap-1 truncate font-mono-num text-[11px] text-[var(--muted)]">
                          <Link2 className="h-3 w-3 shrink-0" />
                          <span className="truncate">{url}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveUrl(idx)}
                      aria-label={`Hapus ${fileLabel(url)}`}
                      className="shrink-0 rounded-lg border border-[var(--border)] p-1.5 text-[var(--danger)] hover:border-[var(--danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
