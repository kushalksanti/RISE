import React, { useRef, useState } from 'react';
import { Camera, Trash2, Upload, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { UserRole } from '../../types/database';

interface ProfilePhotoUploaderProps {
  currentPhotoUrl?: string;
  userName?: string;
  fullName?: string;
  role?: UserRole;
  onPhotoSelected: (dataUrl: string) => void;
  onPhotoRemoved: () => void;
  disabled?: boolean;
}

export const ProfilePhotoUploader: React.FC<ProfilePhotoUploaderProps> = ({
  currentPhotoUrl,
  userName,
  fullName,
  role = 'student',
  onPhotoSelected,
  onPhotoRemoved,
  disabled = false,
}) => {
  const displayName = userName || fullName || 'User';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (file: File) => {
    setError(null);

    // 1. Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }

    // 2. Validate file size (max 3MB)
    const maxSizeInBytes = 3 * 1024 * 1024;
    if (file.size > maxSizeInBytes) {
      setError('Image file size must be less than 3 MB.');
      return;
    }

    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          // Resize & compress onto an HTML5 canvas (400x400 square)
          const canvas = document.createElement('canvas');
          const maxDim = 400;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
            onPhotoSelected(compressedDataUrl);
          } else {
            onPhotoSelected(e.target?.result as string);
          }
        } catch {
          onPhotoSelected(e.target?.result as string);
        } finally {
          setIsProcessing(false);
        }
      };
      img.onerror = () => {
        setError('Failed to load image file. Please try another image.');
        setIsProcessing(false);
      };
      img.src = e.target?.result as string;
    };
    reader.onerror = () => {
      setError('Error reading file. Please try again.');
      setIsProcessing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold text-slate-700">
        Profile Photo & Avatar
      </label>

      {error && (
        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`p-4 rounded-2xl border-2 border-dashed transition-all flex flex-col sm:flex-row items-center gap-4 ${
          isDragging
            ? 'border-blue-500 bg-blue-50/50'
            : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
        }`}
      >
        {/* Avatar Display */}
        <div className="relative group cursor-pointer" onClick={() => !disabled && fileInputRef.current?.click()}>
          <UserAvatar
            src={currentPhotoUrl}
            name={displayName}
            role={role}
            size="xl"
            className="border-2 border-white ring-2 ring-slate-200 shadow-sm"
          />

          {!disabled && (
            <div className="absolute inset-0 bg-slate-900/40 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-5 h-5 text-white" />
            </div>
          )}

          {isProcessing && (
            <div className="absolute inset-0 bg-slate-900/60 rounded-2xl flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-white animate-spin" />
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex-1 text-center sm:text-left space-y-2">
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Upload your photograph</span>
            <p className="text-[11px] text-slate-400 mt-0.5">
              JPG, PNG, or WebP up to 3MB. Standard square crop recommended.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={disabled}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileChange(e.target.files[0]);
                }
              }}
            />

            <button
              type="button"
              disabled={disabled || isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-xs disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Choose Photo</span>
            </button>

            {currentPhotoUrl && (
              <button
                type="button"
                disabled={disabled || isProcessing}
                onClick={onPhotoRemoved}
                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
