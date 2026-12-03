import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  KeyRound,
  LogOut,
  Plus,
  Radio,
  RefreshCw,
  Shield,
  Trash2,
  UploadCloud,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  TabKey,
  TeamWorkspaceMeta,
  UserWorkspaceBookmark,
  WorkspaceMemberPresence,
  WorkspaceRole,
} from '../types/csat';
import { generateJoinCode, slugifyWorkspaceId } from '../utils/cloudWorkspace';
import { GoogleSignInButton } from './GoogleSignInButton';

interface TeamCollabModalProps {
  open: boolean;
  user: User | null;
  isSigningIn: boolean;
  isBusy: boolean;
  cloudError: string | null;
  quotaPaused?: boolean;
  activeWorkspace: TeamWorkspaceMeta | null;
  members: WorkspaceMemberPresence[];
  bookmarks: UserWorkspaceBookmark[];
  localSourceName: string;
  localRowCount: number;
  onClose: () => void;
  onRetryCloudSync?: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onCreateWorkspace: (params: {
    name: string;
    workspaceId: string;
    joinCode: string;
    carryLocalData: boolean;
  }) => void;
  onJoinWorkspace: (workspaceId: string, joinCode: string) => void;
  onSelectWorkspace: (workspaceId: string) => void;
  onDisconnectWorkspace: () => void;
  onLeaveWorkspace: (workspaceId: string, isOwner: boolean) => void;
  onPushLocalDataset: () => void;
  onPushLocalWorkspaceState: () => void;
  onUpdateWorkspaceInfo: (name: string, joinCode: string) => void;
  onChangeMemberRole: (memberUid: string, role: WorkspaceRole) => void;
  onRemoveMember: (member: WorkspaceMemberPresence) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

const TAB_LABELS: Record<TabKey, string> = {
  tickets: 'Tiket & Kirim WA',
  chart: 'Grafik CSAT',
  resp: 'Respons Form',
  tpl: 'Template WA & Email',
  phone: 'Nama & Nomor',
  guide: 'Panduan',
  updates: 'Log Update',
};

export const TeamCollabModal: React.FC<TeamCollabModalProps> = ({
  open,
  user,
  isSigningIn,
  isBusy,
  cloudError,
  quotaPaused = false,
  activeWorkspace,
  members,
  bookmarks,
  localSourceName,
  localRowCount,
  onClose,
  onRetryCloudSync,
  onSignIn,
  onSignOut,
  onCreateWorkspace,
  onJoinWorkspace,
  onSelectWorkspace,
  onDisconnectWorkspace,
  onLeaveWorkspace,
  onPushLocalDataset,
  onPushLocalWorkspaceState,
  onUpdateWorkspaceInfo,
  onChangeMemberRole,
  onRemoveMember,
  onNotify,
}) => {
  const [mode, setMode] = useState<'join' | 'create'>('create');
  const [wsName, setWsName] = useState('Tim CSAT L1 DMS');
  const [wsIdInput, setWsIdInput] = useState(() => slugifyWorkspaceId('Tim CSAT L1 DMS'));
  const [joinCodeInput, setJoinCodeInput] = useState(() => generateJoinCode());
  const [carryLocalData, setCarryLocalData] = useState(true);

  const [targetJoinId, setTargetJoinId] = useState('');
  const [targetJoinCode, setTargetJoinCode] = useState('');

  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');

  useEffect(() => {
    if (activeWorkspace) {
      setEditName(activeWorkspace.name);
      setEditCode(activeWorkspace.joinCode);
    }
  }, [activeWorkspace]);

  if (!open) return null;

  const currentMember = user ? members.find((m) => m.uid === user.uid) : undefined;
  const isOwner = Boolean(user && activeWorkspace && activeWorkspace.ownerId === user.uid);
  const isLeader = isOwner || currentMember?.role === 'leader';

  const nowMs = Date.now();
  const isMemberOnline = (m: WorkspaceMemberPresence) =>
    Boolean(m.lastSeenAt && nowMs - m.lastSeenAt.getTime() < 10 * 60 * 1000);

  const onlineMembers = members.filter(isMemberOnline);
  const sortedMembers = [...members].sort((a, b) => {
    const ao = isMemberOnline(a) ? 0 : 1;
    const bo = isMemberOnline(b) ? 0 : 1;
    if (ao !== bo) return ao - bo;
    if (a.role !== b.role) return a.role === 'leader' ? -1 : 1;
    return a.displayName.localeCompare(b.displayName, 'id');
  });

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} disalin`, 'success');
    } catch {
      onNotify(`Gagal menyalin ${label.toLowerCase()}`, 'warning');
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
        aria-label="Kolaborasi Tim Real-time (Database Cloud)"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[var(--text)]">
                  Kolaborasi Tim Real-time (Cloud)
                </h2>
                {activeWorkspace && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--success)]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--success)]" />
                    Live · {onlineMembers.length} online
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Status tindak lanjut, catatan, riwayat aktivitas, dan dataset tersinkron otomatis
                antar perangkat PIC &amp; Leader secara langsung.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog kolaborasi tim"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)] shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {quotaPaused && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--warning)]/45 bg-[var(--warning-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--warning)]">
              <div className="min-w-0 flex-1">
                <strong>Sinkronisasi Tulis Cloud Dijeda Sementara:</strong> Kuota tulis harian
                gratis Firestore telah tercapai untuk hari ini (reset otomatis setiap pukul 15:00
                WIB). Pembacaan real-time, penyimpanan browser, dan Sync Google Drive tetap
                berfungsi normal.
              </div>
              {onRetryCloudSync && (
                <button
                  type="button"
                  onClick={onRetryCloudSync}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--warning)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--warning)] hover:bg-[var(--warning)] hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Coba Aktifkan Lagi
                </button>
              )}
            </div>
          )}

          {cloudError && !quotaPaused && (
            <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--danger)]">
              {cloudError}
            </div>
          )}

          {/* Account Box */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
            {!user ? (
              <>
                <div className="space-y-1 max-w-md">
                  <div className="text-sm font-bold text-[var(--text)]">
                    Masuk Akun Google untuk Sinkronisasi Real-time
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    Identitas akun dipakai agar rekan tim melihat siapa yang mengubah status,
                    menulis catatan, atau mengirim WA/Email secara real-time.
                  </p>
                </div>
                <GoogleSignInButton
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  label={isSigningIn ? 'Menghubungkan…' : 'Masuk dengan Google'}
                />
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Profil'}
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 rounded-full border border-[var(--border)] object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--accent-fg)]">
                      {(user.displayName || user.email || 'U').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-[var(--text)]">
                      {user.displayName || user.email}
                    </div>
                    <div className="truncate text-xs text-[var(--muted)]">{user.email}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar Akun
                </button>
              </>
            )}
          </div>

          {user && activeWorkspace && (
            <>
              {/* Active Workspace Info & Invite */}
              <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/25 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[var(--text)]">
                        {activeWorkspace.name}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-fg)]">
                        {isLeader ? (
                          <>
                            <Crown className="h-3 w-3" /> Leader
                          </>
                        ) : (
                          <>
                            <Shield className="h-3 w-3" /> PIC
                          </>
                        )}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Dataset aktif:{' '}
                      <strong className="text-[var(--text)]">
                        {activeWorkspace.sourceName} ({activeWorkspace.rowCount} baris)
                      </strong>
                      {activeWorkspace.updatedByName && (
                        <>
                          {' '}
                          · Pembaruan terakhir oleh{' '}
                          <strong className="text-[var(--text)]">
                            {activeWorkspace.updatedByName}
                          </strong>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `Gabung Ruang Kerja Kolaborasi CSAT L1 DMS:\nID Ruang Kerja: ${activeWorkspace.id}\nKode Gabung: ${activeWorkspace.joinCode}`,
                          'Info undangan tim'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Salin Info Undangan
                    </button>
                    <button
                      type="button"
                      onClick={onDisconnectWorkspace}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
                    >
                      Tutup Sesi
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                        ID Ruang Kerja
                      </div>
                      <div className="truncate font-mono-num text-xs font-bold text-[var(--text)]">
                        {activeWorkspace.id}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeWorkspace.id, 'ID Ruang Kerja')}
                      className="rounded border border-[var(--border)] p-1.5 text-[var(--muted)] hover:text-[var(--accent)]"
                      title="Salin ID Ruang Kerja"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                        Kode Gabung Tim
                      </div>
                      <div className="truncate font-mono-num text-xs font-bold text-[var(--text)]">
                        {activeWorkspace.joinCode}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeWorkspace.joinCode, 'Kode Gabung')}
                      className="rounded border border-[var(--border)] p-1.5 text-[var(--muted)] hover:text-[var(--accent)]"
                      title="Salin Kode Gabung"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Sync Tools */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[var(--text)]">
                      Sinkronisasi Dataset &amp; Status Lokal
                    </div>
                    <p className="text-[11px] text-[var(--muted)]">
                      Setiap perubahan status, catatan, pengiriman WA/Email, atau upload Excel baru
                      otomatis tersinkron. Gunakan tombol ini jika ingin mendorong ulang data
                      perangkat ini ke tim.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={onPushLocalDataset}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      <UploadCloud className="h-3.5 w-3.5" />
                      Dorong Dataset ({localRowCount} baris)
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={onPushLocalWorkspaceState}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                      Gabungkan Status &amp; Catatan Lokal
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Members & Presence */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                    Anggota Tim ({members.length} bergabung · {onlineMembers.length} online)
                  </h3>
                </div>
                <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                  {sortedMembers.map((m) => {
                    const online = isMemberOnline(m);
                    const isSelf = m.uid === user.uid;
                    const isWsOwner = m.uid === activeWorkspace.ownerId;
                    return (
                      <div
                        key={m.uid}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            title={online ? 'Aktif sekarang' : 'Offline'}
                            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                              online ? 'bg-[var(--success)]' : 'bg-slate-400/50'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-[var(--text)]">
                                {m.displayName}
                                {isSelf ? ' (Anda)' : ''}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                  m.role === 'leader'
                                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                    : 'bg-[var(--surface-subtle)] text-[var(--muted)]'
                                }`}
                              >
                                {m.role === 'leader' ? 'Leader' : 'PIC'}
                              </span>
                              {isWsOwner && (
                                <span className="rounded bg-[var(--warning-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--warning)]">
                                  Pembuat
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--muted)]">
                              {online ? (
                                <span className="inline-flex items-center gap-1 text-[var(--success)]">
                                  <Radio className="h-3 w-3" />
                                  Aktif di tab {TAB_LABELS[m.activeTab] || m.activeTab}
                                </span>
                              ) : m.lastSeenAt ? (
                                `Terakhir aktif ${m.lastSeenAt.toLocaleString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}`
                              ) : (
                                'Menunggu aktivitas'
                              )}
                            </div>
                          </div>
                        </div>

                        {isLeader && !isWsOwner && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                onChangeMemberRole(m.uid, m.role === 'leader' ? 'pic' : 'leader')
                              }
                              className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              {m.role === 'leader' ? 'Jadikan PIC' : 'Jadikan Leader'}
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onRemoveMember(m)}
                                title="Keluarkan anggota dari ruang kerja"
                                className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Leader Workspace Settings */}
              {isLeader && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3">
                  <div className="text-xs font-bold text-[var(--text)]">
                    Pengaturan Ruang Kerja (Leader)
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                        Nama Ruang Kerja
                      </label>
                      <input
                        type="text"
                        value={editName}
                        maxLength={80}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                        Kode Gabung Tim (4–32 karakter)
                      </label>
                      <input
                        type="text"
                        value={editCode}
                        maxLength={32}
                        onChange={(e) => setEditCode(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono-num text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {!isOwner ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onLeaveWorkspace(activeWorkspace.id, false)}
                        className="text-xs font-semibold text-[var(--danger)] hover:underline"
                      >
                        Tinggalkan Ruang Kerja
                      </button>
                    ) : (
                      <span className="text-[11px] text-[var(--muted)]">
                        Anda adalah pembuat ruang kerja ini.
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onUpdateWorkspaceInfo(editName, editCode)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Simpan Pengaturan Tim
                    </button>
                  </div>
                </div>
              )}

              {!isLeader && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onLeaveWorkspace(activeWorkspace.id, false)}
                    className="rounded-lg border border-[var(--danger)]/40 px-3 py-1.5 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                  >
                    Tinggalkan Ruang Kerja
                  </button>
                </div>
              )}
            </>
          )}

          {/* Switch / Create / Join Workspaces when logged in */}
          {user && !activeWorkspace && (
            <>
              {bookmarks.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                    Ruang Kerja Tersimpan ({bookmarks.length})
                  </h3>
                  <div className="space-y-2">
                    {bookmarks.map((bm) => (
                      <div
                        key={bm.workspaceId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[var(--text)]">
                              {bm.workspaceName}
                            </span>
                            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--accent)]">
                              {bm.role === 'leader' ? 'Leader' : 'PIC'}
                            </span>
                          </div>
                          <div className="font-mono-num text-[11px] text-[var(--muted)]">
                            ID: {bm.workspaceId}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onSelectWorkspace(bm.workspaceId)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Hubungkan
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Create or Join Switcher */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
                <div className="grid grid-cols-2 border-b border-[var(--border)] bg-[var(--surface-subtle)]">
                  <button
                    type="button"
                    onClick={() => setMode('create')}
                    className={`flex items-center justify-center gap-2 py-2.5 text-xs font-bold transition-colors ${
                      mode === 'create'
                        ? 'border-b-2 border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Buat Ruang Kerja Baru
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('join')}
                    className={`flex items-center justify-center gap-2 py-2.5 text-xs font-bold transition-colors ${
                      mode === 'join'
                        ? 'border-b-2 border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Gabung Tim dengan Kode
                  </button>
                </div>

                {mode === 'create' ? (
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                          Nama Ruang Kerja Tim
                        </label>
                        <input
                          type="text"
                          value={wsName}
                          maxLength={80}
                          onChange={(e) => {
                            const v = e.target.value;
                            setWsName(v);
                            setWsIdInput(slugifyWorkspaceId(v));
                          }}
                          placeholder="Contoh: Tim CSAT L1 DMS"
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                          ID Ruang Kerja (dibagikan ke tim)
                        </label>
                        <input
                          type="text"
                          value={wsIdInput}
                          maxLength={64}
                          onChange={(e) => setWsIdInput(e.target.value)}
                          placeholder="tim-csat-l1-dms"
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono-num text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-end">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                          Kode Gabung (4–32 huruf/angka)
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={joinCodeInput}
                            maxLength={32}
                            onChange={(e) => setJoinCodeInput(e.target.value)}
                            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono-num text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                          />
                          <button
                            type="button"
                            onClick={() => setJoinCodeInput(generateJoinCode())}
                            title="Buat kode acak"
                            className="rounded-lg border border-[var(--border)] px-2.5 text-[var(--muted)] hover:text-[var(--accent)]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--text)]">
                        <input
                          type="checkbox"
                          checked={carryLocalData}
                          onChange={(e) => setCarryLocalData(e.target.checked)}
                          className="h-4 w-4 accent-[var(--accent)]"
                        />
                        <span className="leading-snug">
                          Bawa dataset &amp; status saat ini ({localSourceName} · {localRowCount}{' '}
                          baris)
                        </span>
                      </label>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          onCreateWorkspace({
                            name: wsName,
                            workspaceId: wsIdInput,
                            joinCode: joinCodeInput,
                            carryLocalData,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {isBusy ? 'Membuat Ruang Kerja…' : 'Buat & Aktifkan Sinkronisasi'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                          ID Ruang Kerja dari Leader / PIC
                        </label>
                        <input
                          type="text"
                          value={targetJoinId}
                          maxLength={64}
                          onChange={(e) => setTargetJoinId(e.target.value)}
                          placeholder="Contoh: tim-csat-l1-dms-ab12"
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono-num text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                          Kode Gabung Tim
                        </label>
                        <input
                          type="text"
                          value={targetJoinCode}
                          maxLength={32}
                          onChange={(e) => setTargetJoinCode(e.target.value)}
                          placeholder="Contoh: DMS4K89P"
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono-num text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--muted)]">
                        <KeyRound className="h-3.5 w-3.5" />
                        Minta ID &amp; Kode Gabung kepada Leader ruang kerja.
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onJoinWorkspace(targetJoinId, targetJoinCode)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {isBusy ? 'Menghubungkan…' : 'Gabung Sekarang'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
