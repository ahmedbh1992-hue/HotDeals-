import { getInitials, getPresetGradient } from '../utils/avatar';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  presetId?: string;
  sizeClass?: string;
  textClass?: string;
  roundedClass?: string;
}

export function UserAvatar({
  name,
  avatarUrl,
  presetId,
  sizeClass = 'w-10 h-10',
  textClass = 'text-sm',
  roundedClass = 'rounded-full',
}: UserAvatarProps) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass} ${roundedClass} object-cover border border-white/15 shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} ${roundedClass} ${getPresetGradient(
        presetId
      )} flex items-center justify-center text-white font-extrabold ${textClass} shrink-0 select-none`}
    >
      {getInitials(name)}
    </span>
  );
}
