import {
  Bookmark,
  BookOpen,
  Compass,
  Film,
  Flame,
  Languages,
  LogIn,
  Plus,
  User,
} from 'lucide-react';
import { getText } from '../data/translations';
import { Language, NavTab, UserProfile } from '../types';
import { InstallAppButton } from './InstallAppButton';
import { UserAvatar } from './UserAvatar';

interface SideNavProps {
  activeTab: NavTab;
  lang: Language;
  savedCount: number;
  profile: UserProfile;
  onSelectTab: (tab: NavTab) => void;
  onOpenPublish: () => void;
  onOpenAuth: () => void;
  onToggleLanguage: () => void;
}

export function SideNav({
  activeTab,
  lang,
  savedCount,
  profile,
  onSelectTab,
  onOpenPublish,
  onOpenAuth,
  onToggleLanguage,
}: SideNavProps) {
  const t = getText(lang);

  const navItems: { id: NavTab; label: string; icon: typeof Film; badge?: number }[] = [
    { id: 'feed', label: t.nav.feed, icon: Film },
    { id: 'neighborhoods', label: t.nav.neighborhoods, icon: Compass },
    { id: 'guides', label: t.nav.guides, icon: BookOpen },
    { id: 'saved', label: t.nav.saved, icon: Bookmark, badge: savedCount > 0 ? savedCount : undefined },
    { id: 'account', label: t.nav.account, icon: User },
  ];

  return (
    <>
      {/* Desktop Fixed Logical-Start Rail */}
      <aside className="hidden md:flex fixed top-0 bottom-0 start-0 z-50 md:w-[76px] lg:w-[244px] bg-[#0B0B0E] border-e border-white/8 flex-col py-5 px-3 lg:px-4">
        <button
          type="button"
          onClick={() => onSelectTab('feed')}
          className="flex items-center gap-3 px-1.5 lg:px-2 mb-7 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-xl"
        >
          <span className="w-10 h-10 rounded-xl gradient-cta flex items-center justify-center shadow-lg shadow-rose-500/20 shrink-0">
            <Flame className="w-5 h-5 text-white fill-white/20" />
          </span>
          <span className="hidden lg:flex flex-col min-w-0 leading-tight">
            <span className="text-base font-extrabold tracking-tight text-white truncate whitespace-nowrap">
              {t.brand}
            </span>
          </span>
        </button>

        <nav className="flex-1 flex flex-col gap-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                title={item.label}
                className={`group relative w-full h-11 rounded-xl px-2.5 lg:px-3.5 flex items-center justify-center lg:justify-start gap-3 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-zinc-400 hover:bg-white/6 hover:text-zinc-100'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 transition-colors ${
                    isActive ? 'text-rose-400' : 'text-zinc-400 group-hover:text-zinc-200'
                  }`}
                />
                <span className="hidden lg:inline truncate">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="hidden lg:inline ms-auto text-xs tabular-nums text-zinc-400 font-medium">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="mt-5 pt-5 border-t border-white/8">
            <button
              type="button"
              onClick={onOpenPublish}
              className="w-full h-11 rounded-xl gradient-cta text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25 hover:brightness-110 active:scale-[0.98] transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Plus className="w-5 h-5 shrink-0" strokeWidth={2.5} />
              <span className="hidden lg:inline">{t.nav.publish}</span>
            </button>
          </div>
        </nav>

        <div className="pt-4 border-t border-white/8 space-y-2.5">
          {profile.isAuthenticated ? (
            <button
              type="button"
              onClick={() => onSelectTab('account')}
              title={profile.name}
              className="w-full p-1.5 lg:p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/8 flex items-center justify-center lg:justify-start gap-2.5 transition-colors text-start"
            >
              <UserAvatar
                name={profile.name}
                avatarUrl={profile.avatarUrl}
                presetId={profile.avatarPresetId}
                sizeClass="w-8 h-8"
                textClass="text-xs"
              />
              <div className="hidden lg:block min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{profile.name}</p>
                <p className="text-[11px] text-zinc-400 truncate">
                  {profile.isGuest ? t.account.guestBadge : t.account.signedInBadge}
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              title={t.account.signInBtn}
              className="w-full h-10 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span className="hidden lg:inline">{t.account.signInBtn}</span>
            </button>
          )}

          <InstallAppButton lang={lang} variant="compact" />

          <button
            type="button"
            onClick={onToggleLanguage}
            title={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            className="w-full h-10 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Languages className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="hidden lg:inline">
              {lang === 'ar' ? 'EN · English' : 'عربي · Arabic'}
            </span>
            <span className="lg:hidden">{t.nav.switchLang}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 h-16 bg-[#0B0B0E]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-5 items-center px-1 pb-[env(safe-area-inset-bottom)]"
      >
        <MobileTabButton
          active={activeTab === 'feed'}
          label={t.nav.feed}
          onClick={() => onSelectTab('feed')}
          icon={<Film className="w-5 h-5" />}
        />
        <MobileTabButton
          active={activeTab === 'neighborhoods'}
          label={t.nav.neighborhoods}
          onClick={() => onSelectTab('neighborhoods')}
          icon={<Compass className="w-5 h-5" />}
        />
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenPublish}
            aria-label={t.nav.publish}
            className="w-12 h-9 rounded-xl gradient-cta flex items-center justify-center text-white shadow-lg shadow-rose-500/30 active:scale-95 transition-transform"
          >
            <Plus className="w-5 h-5" strokeWidth={2.5} />
          </button>
        </div>
        <MobileTabButton
          active={activeTab === 'guides'}
          label={t.nav.guides}
          onClick={() => onSelectTab('guides')}
          icon={<BookOpen className="w-5 h-5" />}
        />
        <MobileTabButton
          active={activeTab === 'account' || activeTab === 'saved'}
          label={t.nav.account}
          onClick={() =>
            profile.isAuthenticated ? onSelectTab('account') : onOpenAuth()
          }
          icon={
            profile.isAuthenticated ? (
              <UserAvatar
                name={profile.name}
                avatarUrl={profile.avatarUrl}
                presetId={profile.avatarPresetId}
                sizeClass={`w-5 h-5 ${
                  activeTab === 'account' ? 'ring-1.5 ring-rose-400' : ''
                }`}
                textClass="text-[9px]"
              />
            ) : (
              <User className="w-5 h-5" />
            )
          }
        />
      </nav>
    </>
  );
}

function MobileTabButton({
  active,
  label,
  icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
        active ? 'text-white' : 'text-zinc-500'
      }`}
    >
      <span className={active ? 'text-rose-400' : ''}>{icon}</span>
      <span className="truncate max-w-[68px]">{label}</span>
    </button>
  );
}
