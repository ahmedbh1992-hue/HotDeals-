import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  RotateCcw,
  Send,
  ShieldCheck,
  Store,
  UserCheck,
  X,
  ZoomIn,
} from 'lucide-react';
import { formatLocationBreadcrumb } from '../data/locations';
import { getText } from '../data/translations';
import {
  EscrowMessage,
  EscrowRole,
  EscrowRoom,
  EscrowStatus,
  Language,
  Reel,
  UserProfile,
} from '../types';
import { UserAvatar } from './UserAvatar';

interface EscrowChatModalProps {
  reel: Reel | null;
  room: EscrowRoom | null;
  lang: Language;
  profile: UserProfile;
  onClose: () => void;
  onSendMessage: (reelId: string, message: EscrowMessage) => void;
  onChangeStatus: (reelId: string, nextStatus: EscrowStatus) => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('empty_result'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const maxWidth = 1000;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function EscrowChatModal({
  reel,
  room,
  lang,
  profile,
  onClose,
  onSendMessage,
  onChangeStatus,
}: EscrowChatModalProps) {
  const t = getText(lang);
  const [activeRole, setActiveRole] = useState<EscrowRole>('buyer');
  const [text, setText] = useState('');
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!reel) return;
    setImageError(null);
    setPendingImage(null);
    setText('');
  }, [reel?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room?.messages.length, reel?.id]);

  useEffect(() => {
    if (!reel && !zoomedImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomedImage) {
          setZoomedImage(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reel, zoomedImage, onClose]);

  if (!reel) return null;

  const status: EscrowStatus = room?.status ?? 1;
  const messages: EscrowMessage[] = room?.messages ?? [];
  const locationLabel = formatLocationBreadcrumb(
    reel.countryId,
    reel.cityId,
    reel.neighborhoodId,
    lang
  );
  const currencyLabel = reel.currency
    ? t.escrow.currencyNames[reel.currency]
    : t.escrow.currencyNames.MAD;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError(t.escrow.imageError);
      return;
    }

    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPendingImage(dataUrl);
      setImageError(null);
    } catch {
      setImageError(t.escrow.imageError);
    }
  };

  const getRoleDisplayName = (role: EscrowRole) => {
    if (role === 'buyer') return `${profile.name} (${t.escrow.roleBuyer})`;
    if (role === 'seller') return `${reel.creatorName} (${t.escrow.roleSeller})`;
    return `${t.escrow.roleAdmin} 🛡️`;
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const cleanText = text.trim();
    if (!cleanText && !pendingImage) return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    const isCurrentUserSender =
      activeRole === 'buyer' ||
      (activeRole === 'seller' && Boolean(reel.ownerUid && reel.ownerUid === profile.uid));

    const msg: EscrowMessage = {
      id: `esc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: isCurrentUserSender ? profile.uid : undefined,
      senderRole: activeRole,
      senderName: getRoleDisplayName(activeRole),
      senderAvatarUrl: isCurrentUserSender
        ? profile.avatarUrl
        : activeRole === 'seller'
        ? reel.creatorAvatarUrl
        : undefined,
      senderAvatarPresetId: isCurrentUserSender
        ? profile.avatarPresetId
        : activeRole === 'seller'
        ? reel.creatorAvatarPresetId ?? 'amber'
        : 'emerald',
      text: cleanText,
      imageDataUrl: pendingImage ?? undefined,
      createdAt: `${hh}:${mm}`,
    };

    onSendMessage(reel.id, msg);
    setText('');
    setPendingImage(null);
    setImageError(null);
  };

  const PrevIcon = lang === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = lang === 'ar' ? ChevronLeft : ChevronRight;

  const roles: { id: EscrowRole; label: string; icon: typeof UserCheck; activeStyle: string }[] = [
    {
      id: 'buyer',
      label: t.escrow.roleBuyer,
      icon: UserCheck,
      activeStyle: 'bg-sky-500/20 border-sky-400/60 text-sky-200',
    },
    {
      id: 'seller',
      label: t.escrow.roleSeller,
      icon: Store,
      activeStyle: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
    },
    {
      id: 'admin',
      label: t.escrow.roleAdmin,
      icon: ShieldCheck,
      activeStyle: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200',
    },
  ];

  const getBubbleClasses = (role: EscrowMessage['senderRole']) => {
    if (role === 'system') {
      return 'mx-auto max-w-[92%] text-center bg-white/[0.05] border border-white/10 text-zinc-300 rounded-xl px-3.5 py-2 text-xs';
    }
    if (role === 'admin') {
      return 'bg-emerald-950/65 border border-emerald-500/35 text-emerald-50 rounded-2xl px-3.5 py-2.5';
    }
    if (role === 'seller') {
      return 'bg-amber-950/55 border border-amber-500/35 text-amber-50 rounded-2xl px-3.5 py-2.5';
    }
    return 'bg-sky-950/60 border border-sky-500/35 text-sky-50 rounded-2xl px-3.5 py-2.5';
  };

  const getSenderBadgeColor = (role: EscrowMessage['senderRole']) => {
    if (role === 'admin') return 'text-emerald-300';
    if (role === 'seller') return 'text-amber-300';
    return 'text-sky-300';
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-fade-in"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.escrow.title}
          className="w-full md:max-w-2xl h-[92dvh] md:h-[86vh] max-h-[820px] bg-[#101014] border border-white/12 rounded-t-3xl md:rounded-2xl overflow-hidden flex flex-col animate-slide-up shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-4 md:px-5 py-3.5 border-b border-white/8 bg-[#131318] flex items-start justify-between gap-3 shrink-0">
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-emerald-500/18 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm md:text-base font-extrabold text-white truncate">
                  {t.escrow.title}
                </h2>
                <p className="text-[11px] md:text-xs text-zinc-400 truncate mt-0.5">
                  {locationLabel}
                  {reel.price !== undefined && (
                    <>
                      {' · '}
                      <span className="text-amber-300 font-bold tabular-nums">
                        {reel.price.toLocaleString()} {currencyLabel}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.escrow.close}
              className="w-9 h-9 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-zinc-300 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4-Step Deal Status Tracker */}
          <div className="px-4 md:px-5 py-3 border-b border-white/8 bg-[#0C0C10] space-y-2.5 shrink-0">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {t.escrow.steps.map((stepLabel, idx) => {
                const stepNum = (idx + 1) as EscrowStatus;
                const isDone = status > stepNum || (status === 4 && stepNum === 4);
                const isCurrent = status === stepNum && stepNum < 4;
                return (
                  <button
                    key={stepNum}
                    type="button"
                    disabled={activeRole !== 'admin'}
                    onClick={() => activeRole === 'admin' && onChangeStatus(reel.id, stepNum)}
                    className={`rounded-xl px-2.5 py-2 border text-[11px] font-semibold text-start flex items-center gap-1.5 transition-colors leading-tight ${
                      isDone
                        ? 'bg-emerald-500/18 border-emerald-400/45 text-emerald-200'
                        : isCurrent
                        ? 'bg-amber-500/18 border-amber-400/50 text-amber-100'
                        : 'bg-zinc-900/70 border-white/8 text-zinc-400'
                    } ${activeRole === 'admin' ? 'cursor-pointer hover:brightness-110' : 'cursor-default'}`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        isDone
                          ? 'bg-emerald-400 text-zinc-950'
                          : isCurrent
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-white/10 text-zinc-400'
                      }`}
                    >
                      {isDone ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : stepNum}
                    </span>
                    <span className="truncate">{stepLabel.replace(/^\d+\.\s*/, '')}</span>
                  </button>
                );
              })}
            </div>

            {/* Admin Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              {activeRole === 'admin' ? (
                <>
                  <span className="text-emerald-300 font-semibold">
                    {t.escrow.adminControlsTitle}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={status <= 1}
                      onClick={() => status > 1 && onChangeStatus(reel.id, (status - 1) as EscrowStatus)}
                      className="h-7 px-2.5 rounded-lg bg-white/8 hover:bg-white/14 disabled:opacity-35 text-zinc-200 font-semibold flex items-center gap-1"
                    >
                      <PrevIcon className="w-3.5 h-3.5" />
                      <span>{t.escrow.prevStep}</span>
                    </button>
                    <button
                      type="button"
                      disabled={status >= 4}
                      onClick={() => status < 4 && onChangeStatus(reel.id, (status + 1) as EscrowStatus)}
                      className="h-7 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-zinc-950 font-bold flex items-center gap-1"
                    >
                      <span>{t.escrow.nextStep}</span>
                      <NextIcon className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeStatus(reel.id, 1)}
                      title={t.escrow.resetStep}
                      className="h-7 w-7 rounded-lg bg-white/8 hover:bg-white/14 text-zinc-300 flex items-center justify-center"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-zinc-400">{t.escrow.adminOnlyHint}</p>
              )}
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3 bg-[#09090C]">
            {messages.length === 0 ? (
              <p className="text-center text-xs text-zinc-500 py-10">{t.escrow.emptyMessages}</p>
            ) : (
              messages.map((msg) => {
                if (msg.senderRole === 'system') {
                  return (
                    <div key={msg.id} className={getBubbleClasses('system')}>
                      <span className="font-medium">{msg.text}</span>
                      <span className="ms-2 text-[10px] text-zinc-500 tabular-nums">
                        {msg.createdAt}
                      </span>
                    </div>
                  );
                }

                const isSelfSide = msg.senderRole === 'buyer';
                const matchesProfile =
                  msg.senderId === profile.uid || msg.senderRole === 'buyer';
                const avatarUrl =
                  msg.senderAvatarUrl ??
                  (matchesProfile ? profile.avatarUrl : msg.senderRole === 'seller' ? reel.creatorAvatarUrl : undefined);
                const avatarPresetId =
                  msg.senderAvatarPresetId ??
                  (matchesProfile
                    ? profile.avatarPresetId
                    : msg.senderRole === 'admin'
                    ? 'emerald'
                    : msg.senderRole === 'seller'
                    ? reel.creatorAvatarPresetId ?? 'amber'
                    : 'ocean');
                const avatarName = matchesProfile ? profile.name : msg.senderName;

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${
                      isSelfSide ? 'flex-row' : 'flex-row-reverse'
                    }`}
                  >
                    <UserAvatar
                      name={avatarName}
                      avatarUrl={avatarUrl}
                      presetId={avatarPresetId}
                      sizeClass="w-7 h-7"
                      textClass="text-[10px]"
                    />
                    <div className={`max-w-[82%] sm:max-w-[74%] space-y-1.5 ${getBubbleClasses(msg.senderRole)}`}>
                      <div className="flex items-center justify-between gap-3 text-[11px]">
                        <span className={`font-bold truncate ${getSenderBadgeColor(msg.senderRole)}`}>
                          {msg.senderName}
                        </span>
                        <span className="text-zinc-400 tabular-nums shrink-0">{msg.createdAt}</span>
                      </div>

                      {msg.imageDataUrl && (
                        <button
                          type="button"
                          onClick={() => setZoomedImage(msg.imageDataUrl ?? null)}
                          className="group relative block rounded-xl overflow-hidden border border-white/15 bg-black/40 max-w-full"
                          title={t.escrow.zoomImage}
                        >
                          <img
                            src={msg.imageDataUrl}
                            alt={msg.text || t.escrow.uploadImage}
                            className="max-h-56 w-auto object-cover"
                          />
                          <span className="absolute bottom-2 end-2 w-7 h-7 rounded-lg bg-black/65 backdrop-blur-sm flex items-center justify-center text-white opacity-90 group-hover:opacity-100">
                            <ZoomIn className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      )}

                      {msg.text && (
                        <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <div className="p-3 md:p-4 border-t border-white/8 bg-[#121216] space-y-2.5 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {/* 3-Way Role Switcher */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-zinc-400 me-1">
                {t.escrow.activeRoleLabel}
              </span>
              {roles.map((r) => {
                const Icon = r.icon;
                const isSelected = activeRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveRole(r.id)}
                    className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      isSelected
                        ? r.activeStyle
                        : 'bg-zinc-900 border-white/8 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>

            {imageError && (
              <p className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-lg px-3 py-1.5">
                {imageError}
              </p>
            )}

            {/* Instant Image Preview */}
            {pendingImage && (
              <div className="flex items-center gap-3 p-2 rounded-xl bg-zinc-900 border border-white/10">
                <img
                  src={pendingImage}
                  alt={t.escrow.uploadImage}
                  className="w-14 h-14 rounded-lg object-cover border border-white/10 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {t.escrow.uploadImage}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">{t.escrow.imageTooBig}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  aria-label={t.escrow.removePreview}
                  className="w-8 h-8 rounded-lg bg-white/8 hover:bg-white/16 flex items-center justify-center text-zinc-300 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleSend} className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title={`${t.escrow.uploadImage} — ${t.escrow.uploadHint}`}
                aria-label={t.escrow.uploadImage}
                className="w-11 h-11 rounded-xl bg-zinc-900 border border-white/12 hover:bg-zinc-800 hover:border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0 transition-colors"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t.escrow.messagePlaceholder}
                className="flex-1 h-11 px-3.5 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400/60"
              />

              <button
                type="submit"
                disabled={!text.trim() && !pendingImage}
                aria-label={t.escrow.send}
                className="h-11 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 font-bold text-sm flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <Send className="w-4 h-4 rtl:-scale-x-100" />
                <span className="hidden sm:inline">{t.escrow.send}</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Full-Screen Image Lightbox Zoom */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[130] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setZoomedImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            aria-label={t.escrow.closeZoom}
            className="absolute top-4 end-4 w-11 h-11 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center z-10"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomedImage}
            alt={t.escrow.zoomImage}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[92vh] rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
}
