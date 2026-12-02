import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  X,
  Cloud,
  CloudUpload,
  CloudDownload,
  RefreshCw,
  Trash2,
  LogOut,
  FileSpreadsheet,
  Save,
  CheckCircle2,
  AlertCircle,
  Users,
  Share2,
  Link2,
  Copy,
  ExternalLink,
  UserPlus,
  Globe,
  ShieldOff,
  Send,
} from 'lucide-react';
import { GoogleSignInButton } from './GoogleSignInButton';
import type {
  DriveDatasetPayload,
  DriveFileItem,
  DrivePermission,
} from '../utils/googleDrive';
import { formatKB } from '../utils/csatHelpers';

interface GoogleDriveModalProps {
  open: boolean;
  user: User | null;
  needsAuth: boolean;
  isLoggingIn: boolean;
  driveFiles: DriveFileItem[];
  isLoadingFiles: boolean;
  isSaving: boolean;
  sourceName: string;
  rowCount: number;
  activeDriveFileId: string | null;
  driveError?: string | null;
  sharingFile: DriveFileItem | null;
  sharePermissions: DrivePermission[];
  isLoadingPermissions: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onSwitchAccount: () => void;
  onSignOut: () => void;
  onRefreshFiles: () => void;
  onSaveNewFile: (fileName: string, includeWorkspace: boolean) => void;
  onUpdateFile: (file: DriveFileItem, includeWorkspace: boolean) => void;
  onLoadFile: (file: DriveFileItem) => void;
  onDeleteFile: (file: DriveFileItem) => void;
  onOpenShare: (file: DriveFileItem) => void;
  onCloseShare: () => void;
  onShareEmail: (file: DriveFileItem, email: string, role: 'reader' | 'writer') => void;
  onEnablePublicLink: (file: DriveFileItem) => void;
  onRevokePermission: (file: DriveFileItem, perm: DrivePermission) => void;
  onCopyLink: (url: string) => void;
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({
  open,
  user,
  needsAuth,
  isLoggingIn,
  driveFiles,
  isLoadingFiles,
  isSaving,
  sourceName,
  rowCount,
  activeDriveFileId,
  driveError,
  sharingFile,
  sharePermissions,
  isLoadingPermissions,
  onClose,
  onSignIn,
  onSwitchAccount,
  onSignOut,
  onRefreshFiles,
  onSaveNewFile,
  onUpdateFile,
  onLoadFile,
  onDeleteFile,
  onOpenShare,
  onCloseShare,
  onShareEmail,
  onEnablePublicLink,
  onRevokePermission,
  onCopyLink,
}) => {
  const defaultFileName = sourceName.replace(/\.(xlsx?|csv|json)$/i, '');
  const [fileName, setFileName] = useState(defaultFileName);
  const [includeWorkspace, setIncludeWorkspace] = useState(true);
  const [shareEmailInput, setShareEmailInput] = useState('');
  const [shareRole, setShareRole] = useState<'reader' | 'writer'>('reader');

  useEffect(() => {
    setFileName(sourceName.replace(/\.(xlsx?|csv|json)$/i, ''));
  }, [sourceName, open]);

  useEffect(() => {
    setShareEmailInput('');
    setShareRole('reader');
  }, [sharingFile?.id]);

  if (!open) return null;

  const formatDriveDate = (iso?: string) => {
    if (!iso) return '–';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const roleLabel = (role: DrivePermission['role']) => {
    if (role === 'owner') return 'Pemilik';
    if (role === 'writer') return 'Editor';
    if (role === 'commenter') return 'Komentator';
    return 'Viewer';
  };

  const shareFileUrl = sharingFile
    ? sharingFile.webViewLink || `https://drive.google.com/file/d/${sharingFile.id}/view`
    : '';
  const hasPublicLink = sharePermissions.some((p) => p.type === 'anyone');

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
        aria-label="Penyimpanan Google Drive"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Penyimpanan Google Drive
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Simpan, ganti akun Google Drive, muat ulang, atau bagikan file data ke rekan tim
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal Google Drive"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {driveError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--danger)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{driveError}</span>
            </div>
          )}

          {/* Account Connection State */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
            {needsAuth ? (
              <>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                    <AlertCircle className="h-4 w-4 text-[var(--warning)]" />
                    <span>Hubungkan Akun Google</span>
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    Pilih akun Google mana pun untuk menyimpan data upload ke Google Drive akun
                    tersebut. Data yang sedang terbuka tetap aman di dashboard.
                  </p>
                </div>
                <GoogleSignInButton
                  onClick={onSignIn}
                  disabled={isLoggingIn}
                  label={isLoggingIn ? 'Menghubungkan…' : 'Sign in with Google'}
                />
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Akun Google'}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full border border-[var(--border)] object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--accent-fg)]">
                      {(user?.email || 'G')[0].toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                      <span>{user?.displayName || 'Akun Google Terhubung'}</span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                    </div>
                    <div className="font-mono-num text-xs text-[var(--muted)]">
                      {user?.email || ''}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onRefreshFiles}
                    disabled={isLoadingFiles}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`}
                    />
                    Segarkan
                  </button>
                  <button
                    type="button"
                    onClick={onSwitchAccount}
                    disabled={isLoggingIn || isSaving}
                    title="Masuk ke akun Google Drive lain tanpa menghapus data yang sedang terbuka"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Ganti Akun
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--danger)] hover:border-[var(--danger)]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar
                  </button>
                </div>
              </>
            )}
          </div>

          {!needsAuth && (
            <>
              {/* Save Current Dataset Form */}
              <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text)]">
                      Simpan Data Saat Ini ke Google Drive
                    </h3>
                    <p className="text-xs text-[var(--muted)]">
                      Sumber aktif: <strong className="text-[var(--text)]">{sourceName}</strong> (
                      <span className="font-mono-num">{rowCount}</span> baris)
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="Nama file di Google Drive"
                    aria-label="Nama file Google Drive"
                    className="min-w-[220px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isSaving || !fileName.trim()}
                    onClick={() => onSaveNewFile(fileName.trim(), includeWorkspace)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CloudUpload className="h-4 w-4" />
                    {isSaving ? 'Menyimpan…' : 'Simpan File Baru ke Drive'}
                  </button>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--muted)]">
                  <input
                    type="checkbox"
                    checked={includeWorkspace}
                    onChange={(e) => setIncludeWorkspace(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[var(--border)]"
                  />
                  <span>
                    Sertakan status tindak lanjut, catatan, template WA, dan nomor/nama penerima
                    yang diubah
                  </span>
                </label>
              </div>

              {/* Share Panel for Selected File */}
              {sharingFile && (
                <div className="space-y-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                        <Share2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <span className="truncate">Bagikan File: {sharingFile.name}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        Bagikan akses lewat email Google atau aktifkan link agar rekan bisa membuka
                        dan mengunduhnya ke dashboard mereka lewat menu <strong>Pulihkan</strong>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onCloseShare}
                      aria-label="Tutup panel berbagi"
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 text-[var(--muted)] hover:text-[var(--text)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Quick Link Controls */}
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <Link2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span className="truncate font-mono-num text-xs text-[var(--muted)]">
                        {shareFileUrl}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!hasPublicLink && (
                        <button
                          type="button"
                          disabled={isSaving || isLoadingPermissions}
                          onClick={() => onEnablePublicLink(sharingFile)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                        >
                          <Globe className="h-3.5 w-3.5" />
                          Aktifkan Link Publik
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onCopyLink(shareFileUrl)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Salin Link
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `File data CSAT L1 DMS "${sharingFile.name}" dibagikan melalui Google Drive:\n${shareFileUrl}\n\n(Unduh file .json tersebut lalu impor lewat menu Pulihkan di Dashboard CSAT.)`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--success)] hover:border-[var(--success)]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Kirim WA
                      </a>
                      <a
                        href={shareFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Buka
                      </a>
                    </div>
                  </div>

                  {/* Share via Email Form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!shareEmailInput.trim()) return;
                      onShareEmail(sharingFile, shareEmailInput.trim(), shareRole);
                    }}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="email"
                      value={shareEmailInput}
                      onChange={(e) => setShareEmailInput(e.target.value)}
                      placeholder="Email Google rekan (contoh: rekan@gmail.com)"
                      aria-label="Email penerima akses Drive"
                      className="min-w-[220px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <select
                      value={shareRole}
                      onChange={(e) => setShareRole(e.target.value as 'reader' | 'writer')}
                      aria-label="Hak akses"
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      <option value="reader">Viewer (Lihat & Unduh)</option>
                      <option value="writer">Editor (Bisa Ubah)</option>
                    </select>
                    <button
                      type="submit"
                      disabled={isSaving || !shareEmailInput.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Bagikan ke Email
                    </button>
                  </form>

                  {/* Current Permissions List */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      Akses File Saat Ini
                    </div>
                    {isLoadingPermissions ? (
                      <div className="h-10 w-full animate-pulse rounded-lg bg-[var(--surface)]" />
                    ) : sharePermissions.length === 0 ? (
                      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--muted)]">
                        Belum ada daftar izin yang termuat.
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        {sharePermissions.map((perm) => (
                          <div
                            key={perm.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-[var(--text)]">
                                {perm.type === 'anyone'
                                  ? 'Siapa saja yang memiliki link'
                                  : perm.displayName || perm.emailAddress || perm.type}
                              </div>
                              {perm.emailAddress && perm.displayName && (
                                <div className="truncate font-mono-num text-[11px] text-[var(--muted)]">
                                  {perm.emailAddress}
                                </div>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                                {roleLabel(perm.role)}
                              </span>
                              {perm.role !== 'owner' && (
                                <button
                                  type="button"
                                  disabled={isSaving}
                                  onClick={() => onRevokePermission(sharingFile, perm)}
                                  title="Cabut akses ini"
                                  className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--danger)] hover:border-[var(--danger)] disabled:opacity-50"
                                >
                                  <ShieldOff className="h-3 w-3" />
                                  Cabut
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Saved Drive Files List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[var(--text)]">
                    Daftar File Data di Google Drive
                  </h3>
                  <span className="font-mono-num text-xs text-[var(--muted)]">
                    {driveFiles.length} file
                  </span>
                </div>

                <div className="overflow-hidden rounded-xl border border-[var(--border)]">
                  {isLoadingFiles ? (
                    <div className="space-y-2 p-4">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="h-12 w-full animate-pulse rounded-lg bg-[var(--surface-subtle)]"
                        />
                      ))}
                    </div>
                  ) : driveFiles.length === 0 ? (
                    <div className="px-5 py-10 text-center text-xs text-[var(--muted)]">
                      Belum ada file data CSAT yang tersimpan di Google Drive akun ini melalui
                      aplikasi ini.
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--border)]">
                      {driveFiles.map((file) => {
                        const isCurrent = file.id === activeDriveFileId;
                        const isSharing = sharingFile?.id === file.id;
                        const sizeBytes = Number(file.size || 0);
                        return (
                          <div
                            key={file.id}
                            className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors ${
                              isSharing
                                ? 'bg-[var(--accent-soft)]/30'
                                : 'hover:bg-[var(--surface-subtle)]'
                            }`}
                          >
                            <div className="flex min-w-0 items-start gap-3">
                              <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="truncate text-sm font-semibold text-[var(--text)]">
                                    {file.name}
                                  </span>
                                  {isCurrent && (
                                    <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                                      Aktif
                                    </span>
                                  )}
                                  {file.shared && (
                                    <span className="rounded bg-[var(--success-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--success)]">
                                      Dibagikan
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-num text-[11px] text-[var(--muted)]">
                                  <span>{formatDriveDate(file.modifiedTime)}</span>
                                  {file.appProperties?.rowCount && (
                                    <span>· {file.appProperties.rowCount} baris</span>
                                  )}
                                  {sizeBytes > 0 && <span>· {formatKB(sizeBytes)}</span>}
                                  {file.appProperties?.includesWorkspace === '1' && (
                                    <span>· Lengkap dengan status/catatan</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => onLoadFile(file)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                              >
                                <CloudDownload className="h-3.5 w-3.5" />
                                Muat
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => onOpenShare(file)}
                                title="Bagikan file ini ke email lain atau salin link Drive"
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 ${
                                  isSharing
                                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                                }`}
                              >
                                <Share2 className="h-3.5 w-3.5" />
                                Bagikan
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => onUpdateFile(file, includeWorkspace)}
                                title="Timpa file ini dengan data yang sedang dibuka"
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                              >
                                <Save className="h-3.5 w-3.5" />
                                Perbarui
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => onDeleteFile(file)}
                                aria-label={`Hapus ${file.name}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--danger)] hover:border-[var(--danger)] disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Hapus
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export type { DriveDatasetPayload };
