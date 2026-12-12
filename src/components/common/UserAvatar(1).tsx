import React, { useState } from 'react';
import { getInitials } from '../../lib/utils';
import { UserRole, Profile } from '../../types/database';

interface UserAvatarProps {
  profile?: Profile | null;
  src?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  role?: UserRole;
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  profile,
  src,
  name,
  size = 'md',
  role,
  className = '',
}) => {
  const [imageError, setImageError] = useState(false);

  const resolvedSrc = src || profile?.profile_image;
  const resolvedName = name || profile?.full_name || 'User';
  const resolvedRole = role || profile?.role || 'student';

  // Size mapping
  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-24 h-24 text-3xl',
  };

  // Role gradient backgrounds
  const getGradient = (userRole?: UserRole) => {
    switch (userRole) {
      case 'alumni':
        return 'from-emerald-600 to-teal-700 text-white';
      case 'admin':
      case 'faculty':
        return 'from-purple-700 to-indigo-800 text-white';
      case 'student':
      default:
        return 'from-blue-600 to-indigo-700 text-white';
    }
  };

  const showImage = Boolean(resolvedSrc && !imageError);

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl overflow-hidden font-bold select-none shadow-xs transition-all ${
        sizeClasses[size]
      } ${!showImage ? `bg-gradient-to-tr ${getGradient(resolvedRole)}` : 'bg-slate-100'} ${className}`}
    >
      {showImage ? (
        <img
          src={resolvedSrc}
          alt={resolvedName}
          onError={() => setImageError(true)}
          className="w-full h-full object-cover rounded-2xl"
        />
      ) : (
        <span>{getInitials(resolvedName)}</span>
      )}
    </div>
  );
};
