import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Send,
  Paperclip,
  Video,
  Phone,
  Mic,
  Square,
  Smile,
  FileText,
  Download,
  X,
  Reply,
  Search,
  ShieldAlert,
  Eye,
  Film,
  Image as ImageIcon,
  CheckCheck,
  Check,
  Maximize2,
  ExternalLink,
  Camera,
  UploadCloud,
  Flag,
  CheckCircle2,
  EyeOff,
} from 'lucide-react';
import { ChatAttachment, ChatMessage, UserRole } from '../../types/database';
import {
  broadcastTyping,
  fetchThreadMessagesSync,
  getTypingUsers,
  markThreadAsRead,
  sendThreadMessage,
  toggleMessageReaction,
  db,
} from '../../lib/supabase';
import {
  formatDuration,
  formatFileSize,
  getMediaObjectUrl,
  prepareChatAttachment,
} from '../../lib/mediaStorage';
import { UserAvatar } from '../common/UserAvatar';
import { ActiveCallSession, buildJitsiRoomUrl } from './VideoCallStudio';

interface RichChatPaneProps {
  connectionId: string;
  title: string;
  subtitle?: string;
  currentUser: {
    id: string;
    name: string;
    role: UserRole;
  };
  receiver: {
    id: string;
    name: string;
    role: UserRole;
  };
  readOnly?: boolean;
  onStartCall?: (session: ActiveCallSession) => void;
  onClose?: () => void;
  headerExtra?: React.ReactNode;
}

const QUICK_EMOJIS = ['👍', '❤️', '🎉', '🔥', '💡', '👏', '😊', '🚀', '✅', '🙏', '💻', '📚'];
const REACTION_EMOJIS = ['👍', '❤️', '🎉', '🔥', '💡'];

const AttachmentView: React.FC<{
  attachment: ChatAttachment;
  isMine: boolean;
  onPreviewImage: (url: string, name: string) => void;
}> = ({ attachment, isMine, onPreviewImage }) => {
  const [url, setUrl] = useState<string | null>(attachment.url || attachment.previewUrl || null);

  useEffect(() => {
    let active = true;
    getMediaObjectUrl(attachment.id, attachment.previewUrl || attachment.url).then((resolved) => {
      if (active && resolved) setUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, [attachment.id, attachment.previewUrl, attachment.url]);

  const handleDownload = () => {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = attachment.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (attachment.kind === 'image') {
    return (
      <div className="group relative overflow-hidden rounded-xl border border-black/10 bg-black/5">
        {url ? (
          <img
            src={url}
            alt={attachment.name}
            onClick={() => onPreviewImage(url, attachment.name)}
            className="max-h-64 w-full cursor-pointer object-cover transition duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-32 w-56 items-center justify-center text-xs opacity-70">
            Loading image...
          </div>
        )}
        <div className="flex items-center justify-between gap-2 bg-black/45 px-2.5 py-1 text-[11px] text-white backdrop-blur-xs">
          <span className="truncate">{attachment.name}</span>
          <div className="flex items-center gap-1 shrink-0">
            {url && (
              <button
                type="button"
                onClick={() => onPreviewImage(url, attachment.name)}
                className="rounded p-1 hover:bg-white/20"
                title="Zoom"
              >
                <Maximize2 className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={handleDownload}
              className="rounded p-1 hover:bg-white/20"
              title="Download"
            >
              <Download className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (attachment.kind === 'video') {
    return (
      <div className="overflow-hidden rounded-xl border border-black/15 bg-slate-950 text-white">
        {url ? (
          <video
            src={url}
            controls
            playsInline
            preload="metadata"
            className="max-h-64 w-full bg-black object-contain"
          />
        ) : (
          <div className="flex h-36 w-64 items-center justify-center text-xs text-slate-400">
            Loading video...
          </div>
        )}
        <div className="flex items-center justify-between gap-2 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5 truncate">
            <Film className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            <span className="truncate">{attachment.name}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] text-slate-400">
              {attachment.durationSec ? `${formatDuration(attachment.durationSec)} • ` : ''}
              {formatFileSize(attachment.size)}
            </span>
            <button
              type="button"
              onClick={handleDownload}
              className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
              title="Download video"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (attachment.kind === 'audio') {
    return (
      <div
        className={`rounded-xl border p-2.5 ${
          isMine
            ? 'border-white/20 bg-white/10 text-white'
            : 'border-slate-200 bg-slate-50 text-slate-800'
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
          <span className="flex items-center gap-1.5 font-semibold truncate">
            <Mic className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{attachment.name}</span>
          </span>
          <span className="text-[10px] opacity-80 shrink-0">
            {attachment.durationSec ? formatDuration(attachment.durationSec) : formatFileSize(attachment.size)}
          </span>
        </div>
        {url ? (
          <audio src={url} controls className="h-8 w-60 max-w-full" />
        ) : (
          <span className="text-[11px] opacity-70">Loading audio...</span>
        )}
      </div>
    );
  }

  const ext = (attachment.name.split('.').pop() || 'FILE').toUpperCase().slice(0, 5);
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
        isMine
          ? 'border-white/20 bg-white/15 text-white'
          : 'border-slate-200 bg-slate-50 text-slate-800'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-black ${
            isMine ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
          }`}
        >
          {ext}
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold">{attachment.name}</p>
          <p className={`text-[10px] ${isMine ? 'text-indigo-100' : 'text-slate-500'}`}>
            {formatFileSize(attachment.size)}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {url && attachment.mimeType === 'application/pdf' && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className={`rounded-lg p-1.5 transition ${
              isMine ? 'hover:bg-white/20 text-white' : 'hover:bg-slate-200 text-slate-700'
            }`}
            title="Open PDF"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
        <button
          type="button"
          onClick={handleDownload}
          disabled={!url}
          className={`rounded-lg p-1.5 transition ${
            isMine ? 'hover:bg-white/20 text-white' : 'hover:bg-slate-200 text-slate-700'
          }`}
          title="Download file"
        >
          <Download className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export const RichChatPane: React.FC<RichChatPaneProps> = ({
  connectionId,
  title,
  subtitle,
  currentUser,
  receiver,
  readOnly = false,
  onStartCall,
  onClose,
  headerExtra,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    connectionId ? fetchThreadMessagesSync(connectionId) : []
  );
  const [newMessage, setNewMessage] = useState('');
  const [stagedAttachments, setStagedAttachments] = useState<ChatAttachment[]>([]);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [sending, setSending] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);
  const [chatNotice, setChatNotice] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  // Message / user reporting state
  const [reportTargetMsg, setReportTargetMsg] = useState<ChatMessage | null>(null);
  const [reportUserOnly, setReportUserOnly] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate or disrespectful message');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  const currentProfile = db.getCurrentUser()?.profile;
  const isOnlineVisible = currentProfile?.online_status_visible !== false;
  const isReceiverOnline = db.isUserOnline(receiver.id);

  // Voice recording state
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioRecordSec, setAudioRecordSec] = useState(0);
  const audioRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioTimerRef = useRef<number | null>(null);

  // Video clip recorder modal state
  const [showVideoRecorder, setShowVideoRecorder] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [videoRecordSec, setVideoRecordSec] = useState(0);
  const [videoPreviewError, setVideoPreviewError] = useState<string | null>(null);
  const videoRecPreviewRef = useRef<HTMLVideoElement | null>(null);
  const videoRecStreamRef = useRef<MediaStream | null>(null);
  const videoRecorderRef = useRef<MediaRecorder | null>(null);
  const videoChunksRef = useRef<Blob[]>([]);
  const videoTimerRef = useRef<number | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  const syncMessages = () => {
    if (!connectionId) return;
    setMessages(fetchThreadMessagesSync(connectionId));
    setTypingUsers(getTypingUsers(connectionId, currentUser.id));
  };

  useEffect(() => {
    syncMessages();
    markThreadAsRead(connectionId, currentUser.id, readOnly);

    const unsub = db.subscribe(() => {
      syncMessages();
    });
    const timer = window.setInterval(() => {
      syncMessages();
    }, 1500);

    return () => {
      unsub();
      clearInterval(timer);
    };
  }, [connectionId, currentUser.id, readOnly]);

  useEffect(() => {
    if (!readOnly && connectionId) {
      markThreadAsRead(connectionId, currentUser.id, false);
    }
  }, [messages.length, connectionId, currentUser.id, readOnly]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, connectionId]);

  // Cleanup recorders on unmount
  useEffect(() => {
    return () => {
      if (audioTimerRef.current) clearInterval(audioTimerRef.current);
      if (videoTimerRef.current) clearInterval(videoTimerRef.current);
      videoRecStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const filteredMessages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.content.toLowerCase().includes(q) ||
        m.sender_name.toLowerCase().includes(q) ||
        (m.attachments || []).some((a) => a.name.toLowerCase().includes(q))
    );
  }, [messages, searchTerm]);

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0 || readOnly) return;
    setUploadingFiles(true);
    setChatNotice(null);
    try {
      const prepared = await Promise.all(files.map((f) => prepareChatAttachment(f)));
      setStagedAttachments((prev) => [...prev, ...prepared]);
    } catch (err: any) {
      setChatNotice({ type: 'error', text: err?.message || 'Unable to attach file.' });
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (readOnly || sending) return;
    const trimmed = newMessage.trim();
    if (!trimmed && stagedAttachments.length === 0) return;

    setSending(true);
    try {
      const created = await sendThreadMessage({
        connection_id: connectionId,
        sender_id: currentUser.id,
        sender_name: currentUser.name,
        sender_role: currentUser.role,
        receiver_id: receiver.id,
        receiver_name: receiver.name,
        receiver_role: receiver.role,
        content: trimmed,
        attachments: stagedAttachments.length > 0 ? stagedAttachments : undefined,
        reply_to: replyTo
          ? {
              id: replyTo.id,
              sender_name: replyTo.sender_name,
              content:
                replyTo.content ||
                (replyTo.attachments?.[0]?.name
                  ? `Attachment: ${replyTo.attachments[0].name}`
                  : 'Message'),
            }
          : undefined,
      });

      setMessages((prev) => [...prev, created]);
      setNewMessage('');
      setStagedAttachments([]);
      setReplyTo(null);
      setShowEmojis(false);
    } finally {
      setSending(false);
    }
  };

  // Voice Note Recording
  const startAudioRecording = async () => {
    if (readOnly) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (audioTimerRef.current) clearInterval(audioTimerRef.current);
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size > 0) {
          const att = await prepareChatAttachment(
            blob,
            `voice-note-${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).replace(/[:\s]/g, '-')}.webm`
          );
          setStagedAttachments((prev) => [...prev, att]);
        }
        setIsRecordingAudio(false);
        setAudioRecordSec(0);
      };
      audioRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingAudio(true);
      setAudioRecordSec(0);
      audioTimerRef.current = window.setInterval(() => {
        setAudioRecordSec((s) => s + 1);
      }, 1000);
    } catch {
      setChatNotice({
        type: 'error',
        text: 'Microphone permission is required to record a voice message.',
      });
    }
  };

  const stopAudioRecording = () => {
    audioRecorderRef.current?.stop();
  };

  // Video Clip Recording
  const openVideoClipRecorder = async () => {
    if (readOnly) return;
    setShowVideoRecorder(true);
    setVideoPreviewError(null);
    setVideoRecordSec(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      videoRecStreamRef.current = stream;
      if (videoRecPreviewRef.current) {
        videoRecPreviewRef.current.srcObject = stream;
      }
    } catch {
      setVideoPreviewError(
        'Camera/Microphone access unavailable. You can still upload any video file from your device!'
      );
    }
  };

  const closeVideoClipRecorder = () => {
    if (isRecordingVideo && videoRecorderRef.current) {
      videoRecorderRef.current.stop();
    }
    if (videoTimerRef.current) clearInterval(videoTimerRef.current);
    videoRecStreamRef.current?.getTracks().forEach((t) => t.stop());
    videoRecStreamRef.current = null;
    setIsRecordingVideo(false);
    setShowVideoRecorder(false);
  };

  const startVideoClipCapture = () => {
    const stream = videoRecStreamRef.current;
    if (!stream) return;
    const recorder = new MediaRecorder(stream);
    videoChunksRef.current = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) videoChunksRef.current.push(ev.data);
    };
    recorder.onstop = async () => {
      if (videoTimerRef.current) clearInterval(videoTimerRef.current);
      const blob = new Blob(videoChunksRef.current, { type: recorder.mimeType || 'video/webm' });
      if (blob.size > 0) {
        const att = await prepareChatAttachment(blob, `video-clip-${Date.now()}.webm`);
        setStagedAttachments((prev) => [...prev, att]);
      }
      videoRecStreamRef.current?.getTracks().forEach((t) => t.stop());
      videoRecStreamRef.current = null;
      setIsRecordingVideo(false);
      setShowVideoRecorder(false);
      setVideoRecordSec(0);
    };
    videoRecorderRef.current = recorder;
    recorder.start();
    setIsRecordingVideo(true);
    setVideoRecordSec(0);
    videoTimerRef.current = window.setInterval(() => {
      setVideoRecordSec((s) => s + 1);
    }, 1000);
  };

  const stopVideoClipCapture = () => {
    videoRecorderRef.current?.stop();
  };

  const handleLaunchCall = (mode: 'video' | 'audio') => {
    if (!onStartCall || readOnly) return;
    onStartCall({
      callId: `call_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      connectionId,
      mode,
      direction: 'outgoing',
      currentUser,
      peer: receiver,
      jitsiUrl: buildJitsiRoomUrl(connectionId),
    });
  };

  const getRoleBadgeStyle = (role: UserRole) => {
    if (role === 'alumni') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (role === 'admin' || role === 'faculty') return 'bg-purple-100 text-purple-800 border-purple-200';
    return 'bg-blue-100 text-blue-800 border-blue-200';
  };

  const formatDayDivider = (iso: string) => {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date(Date.now() - 86400000);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const mediaTotal = useMemo(
    () => messages.reduce((sum, m) => sum + (m.attachments?.length || 0), 0),
    [messages]
  );

  return (
    <div
      className="relative flex h-full flex-col overflow-hidden bg-white"
      onDragOver={(e) => {
        if (readOnly) return;
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        if (readOnly) return;
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files?.length) {
          processFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 px-5 py-3.5 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <UserAvatar name={title} role={receiver.role} size="md" className="ring-2 ring-white/20" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-bold">{title}</h3>
              {!readOnly && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                    isReceiverOnline
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/20'
                      : 'bg-slate-700/60 text-slate-300 border-slate-600/50'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isReceiverOnline ? 'bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  {isReceiverOnline ? 'Online' : 'Offline'}
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-indigo-200">
              {subtitle ||
                (readOnly
                  ? 'Read-Only View'
                  : 'Private BEC ISE Channel • End-to-End Access Protected')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {headerExtra}
          {!readOnly && (
            <button
              type="button"
              onClick={() => void db.setOnlineVisibility(!isOnlineVisible)}
              className={`rounded-xl px-2.5 py-1.5 text-[10px] font-bold border transition flex items-center gap-1 ${
                isOnlineVisible
                  ? 'bg-white/10 text-emerald-200 border-white/15 hover:bg-white/20'
                  : 'bg-amber-500/20 text-amber-200 border-amber-400/30 hover:bg-amber-500/30'
              }`}
              title="Toggle whether others can see your online status"
            >
              {isOnlineVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              <span className="hidden md:inline">{isOnlineVisible ? 'Status On' : 'Status Hidden'}</span>
            </button>
          )}
          {!readOnly && receiver.id && receiver.id !== currentUser.id && (
            <button
              type="button"
              onClick={() => {
                setReportTargetMsg(null);
                setReportUserOnly(true);
                setReportReason('Harassment, spam, or inappropriate conduct');
                setReportDetails('');
              }}
              className="rounded-xl bg-white/10 p-2 text-indigo-100 hover:bg-rose-500/30 hover:text-white transition"
              title="Report user or conversation"
            >
              <Flag className="h-4 w-4" />
            </button>
          )}
          {!readOnly && onStartCall && (
            <>
              <button
                type="button"
                onClick={() => handleLaunchCall('audio')}
                className="rounded-xl bg-white/10 p-2 text-indigo-100 hover:bg-white/20 hover:text-white transition"
                title="Start Audio Call"
              >
                <Phone className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleLaunchCall('video')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition"
                title="Start Live Video Call"
              >
                <Video className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Video Call</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowSearch((s) => !s)}
            className={`rounded-xl p-2 transition ${
              showSearch ? 'bg-white/25 text-white' : 'bg-white/10 text-indigo-100 hover:bg-white/20'
            }`}
            title="Search conversation"
          >
            <Search className="h-4 w-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-white/10 p-2 text-indigo-100 hover:bg-white/20 hover:text-white transition"
              title="Close"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Notice / Error Toast */}
      {chatNotice && (
        <div
          className={`flex items-center justify-between gap-2 px-4 py-2 text-xs font-semibold border-b ${
            chatNotice.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {chatNotice.type === 'error' ? (
              <ShieldAlert className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{chatNotice.text}</span>
          </span>
          <button type="button" onClick={() => setChatNotice(null)} className="p-0.5">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search Bar */}
      {showSearch && (
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2">
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search messages, sender, or filenames..."
            className="flex-1 bg-transparent text-xs text-slate-800 focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="text-[11px] font-semibold text-indigo-600 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Read-Only Mode Banner */}
      {readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-gradient-to-r from-amber-50 to-purple-50 px-4 py-2.5 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 shrink-0 text-purple-700" />
            <span>
              <strong>Read-Only Conversation View</strong>
            </span>
          </div>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700 border border-amber-200">
            {messages.length} msgs • {mediaTotal} files/media
          </span>
        </div>
      )}

      {/* Drag & Drop Overlay */}
      {isDragging && !readOnly && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-indigo-900/75 backdrop-blur-xs text-white">
          <UploadCloud className="h-12 w-12 text-indigo-200 animate-bounce mb-2" />
          <p className="text-base font-bold">Drop files, photos, or videos to attach</p>
          <p className="text-xs text-indigo-200 mt-1">PDF, DOCX, MP4, PNG, ZIP, Audio & more</p>
        </div>
      )}

      {/* Messages Timeline */}
      <div className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-slate-50 to-slate-100/70 p-4 sm:p-5">
        {filteredMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500 border border-indigo-100">
              <ImageIcon className="h-7 w-7" />
            </div>
            <h4 className="text-sm font-bold text-slate-700">
              {searchTerm ? 'No matching messages' : 'Start the conversation'}
            </h4>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              {readOnly
                ? 'No messages have been exchanged in this Student–Alumni thread yet.'
                : 'Send messages, share resumes or PDFs, upload project demo videos, record voice notes, or start a live video call!'}
            </p>
          </div>
        ) : (
          filteredMessages.map((msg, idx) => {
            const prevMsg = idx > 0 ? filteredMessages[idx - 1] : null;
            const showDateDivider =
              !prevMsg ||
              new Date(prevMsg.created_at).toDateString() !==
                new Date(msg.created_at).toDateString();

            // In readOnly oversight mode, place Student on left and Alumni on right for clear dialogue reading
            const isMine = readOnly
              ? msg.sender_role === 'alumni'
              : msg.sender_id === currentUser.id;

            if (msg.message_type === 'call_event') {
              return (
                <React.Fragment key={msg.id}>
                  {showDateDivider && (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-slate-200/80 px-3 py-0.5 text-[10px] font-bold text-slate-600">
                        {formatDayDivider(msg.created_at)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-center py-1">
                    <div className="inline-flex flex-wrap items-center gap-2.5 rounded-2xl border border-indigo-200 bg-white px-4 py-2 text-xs shadow-xs">
                      <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                        {msg.call_meta?.mode === 'audio' ? (
                          <Phone className="h-3.5 w-3.5" />
                        ) : (
                          <Video className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800">{msg.content}</p>
                        <p className="text-[10px] text-slate-400">
                          {msg.sender_name} •{' '}
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      {msg.call_meta?.jitsiUrl && msg.call_meta.status === 'started' && (
                        <a
                          href={msg.call_meta.jitsiUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700 transition"
                        >
                          Join Room
                        </a>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            }

            const seenByPeer =
              !readOnly &&
              isMine &&
              (msg.read_by || []).some((id) => id !== currentUser.id);
            const deliveredToPeer =
              !readOnly &&
              isMine &&
              (msg.delivered_to || []).some((id) => id !== currentUser.id);

            return (
              <React.Fragment key={msg.id}>
                {showDateDivider && (
                  <div className="my-2 flex justify-center">
                    <span className="rounded-full bg-slate-200/80 px-3 py-0.5 text-[10px] font-bold text-slate-600">
                      {formatDayDivider(msg.created_at)}
                    </span>
                  </div>
                )}

                <div className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">{msg.sender_name}</span>
                    <span
                      className={`rounded-md border px-1.5 py-0 text-[9px] font-bold uppercase ${getRoleBadgeStyle(
                        msg.sender_role
                      )}`}
                    >
                      {msg.sender_role === 'admin' ? 'Faculty Admin' : msg.sender_role}
                    </span>
                    <span>
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className={`flex items-end gap-1.5 max-w-[85%] ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-sm shadow-xs space-y-2 ${
                        isMine
                          ? readOnly
                            ? 'rounded-br-none bg-emerald-600 text-white'
                            : 'rounded-br-none bg-gradient-to-br from-indigo-600 to-blue-600 text-white'
                          : 'rounded-bl-none border border-slate-200 bg-white text-slate-800'
                      }`}
                    >
                      {/* Reply Quote */}
                      {msg.reply_to && (
                        <div
                          className={`rounded-xl border-l-4 px-2.5 py-1.5 text-[11px] ${
                            isMine
                              ? 'border-white/60 bg-black/15 text-indigo-50'
                              : 'border-indigo-500 bg-slate-100 text-slate-600'
                          }`}
                        >
                          <p className="font-bold">{msg.reply_to.sender_name}</p>
                          <p className="truncate">{msg.reply_to.content}</p>
                        </div>
                      )}

                      {/* Attachments */}
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="space-y-2">
                          {msg.attachments.map((att) => (
                            <AttachmentView
                              key={att.id}
                              attachment={att}
                              isMine={isMine}
                              onPreviewImage={(url, name) => setLightboxImage({ url, name })}
                            />
                          ))}
                        </div>
                      )}

                      {/* Text Content */}
                      {msg.content && (
                        <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                          {msg.content}
                        </p>
                      )}

                      {/* Footer: Delivery & Read status */}
                      {!readOnly && isMine && (
                        <div className="flex justify-end items-center gap-1 text-[10px] text-indigo-100/90">
                          {seenByPeer ? (
                            <>
                              <CheckCheck className="h-3 w-3 text-emerald-300" />
                              <span>Read</span>
                            </>
                          ) : deliveredToPeer ? (
                            <>
                              <CheckCheck className="h-3 w-3 text-indigo-200" />
                              <span>Delivered</span>
                            </>
                          ) : (
                            <>
                              <Check className="h-3 w-3" />
                              <span>Sent</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Hover Actions (Reply + React + Report) */}
                    {!readOnly && (
                      <div className="hidden group-hover:flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white p-0.5 shadow-sm">
                        {REACTION_EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => toggleMessageReaction(msg.id, em, currentUser.id)}
                            className="rounded-lg px-1 py-0.5 text-xs hover:bg-slate-100 transition"
                            title={`React ${em}`}
                          >
                            {em}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setReplyTo(msg)}
                          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="Reply"
                        >
                          <Reply className="h-3.5 w-3.5" />
                        </button>
                        {!isMine && (
                          <button
                            type="button"
                            onClick={() => {
                              setReportUserOnly(false);
                              setReportTargetMsg(msg);
                              setReportReason('Inappropriate or disrespectful message');
                              setReportDetails('');
                            }}
                            className="rounded-lg p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            title="Report this message"
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Active Reactions Row */}
                  {msg.reactions && msg.reactions.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {msg.reactions.map((r) => {
                        const reacted = r.userIds.includes(currentUser.id);
                        return (
                          <button
                            key={r.emoji}
                            type="button"
                            disabled={readOnly}
                            onClick={() => toggleMessageReaction(msg.id, r.emoji, currentUser.id)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                              reacted
                                ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <span>{r.emoji}</span>
                            <span>{r.userIds.length}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })
        )}

        {/* Typing Indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-slate-500 italic">
            <span className="inline-flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce" />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:300ms]" />
            </span>
            <span>{typingUsers.join(', ')} is typing...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer Area */}
      {!readOnly && (
        <div className="border-t border-slate-200 bg-white">
          {/* Reply-To Preview */}
          {replyTo && (
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-indigo-50/70 px-4 py-2 text-xs">
              <div className="min-w-0 border-l-2 border-indigo-600 pl-2">
                <span className="font-bold text-indigo-900">Replying to {replyTo.sender_name}</span>
                <p className="truncate text-slate-600">
                  {replyTo.content || replyTo.attachments?.[0]?.name || 'Attachment'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-indigo-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Staged Attachments Preview Tray */}
          {(stagedAttachments.length > 0 || uploadingFiles) && (
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
              {stagedAttachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-2xs"
                >
                  {att.kind === 'image' ? (
                    <ImageIcon className="h-4 w-4 text-blue-600" />
                  ) : att.kind === 'video' ? (
                    <Film className="h-4 w-4 text-purple-600" />
                  ) : att.kind === 'audio' ? (
                    <Mic className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <FileText className="h-4 w-4 text-indigo-600" />
                  )}
                  <div className="max-w-[150px] truncate font-medium text-slate-800">
                    {att.name}
                  </div>
                  <span className="text-[10px] text-slate-400">{formatFileSize(att.size)}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setStagedAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    className="rounded-full p-0.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {uploadingFiles && (
                <span className="text-xs font-medium text-indigo-600 animate-pulse">
                  Preparing files...
                </span>
              )}
            </div>
          )}

          {/* Emoji Picker Popover */}
          {showEmojis && (
            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setNewMessage((prev) => prev + em)}
                  className="rounded-lg p-1.5 text-base hover:bg-white hover:shadow-2xs transition"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          {/* Hidden File Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) processFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={mediaInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) processFiles(e.target.files);
              e.target.value = '';
            }}
          />

          <form onSubmit={handleSend} className="p-3 space-y-2">
            <div className="flex items-end gap-2">
              {/* Attachment & Media Toolbar */}
              <div className="flex items-center gap-1 pb-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition"
                  title="Send any file (PDF, DOCX, ZIP, code, etc.)"
                >
                  <Paperclip className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => mediaInputRef.current?.click()}
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-purple-600 transition"
                  title="Send photos or videos"
                >
                  <Film className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={openVideoClipRecorder}
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition"
                  title="Record & send a video clip"
                >
                  <Camera className="h-4 w-4" />
                </button>
                {isRecordingAudio ? (
                  <button
                    type="button"
                    onClick={stopAudioRecording}
                    className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-2.5 py-1.5 text-[11px] font-bold text-white animate-pulse"
                    title="Stop voice recording"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    <span>{formatDuration(audioRecordSec)}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startAudioRecording}
                    className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition"
                    title="Record voice message"
                  >
                    <Mic className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowEmojis((s) => !s)}
                  className={`rounded-xl p-2 transition ${
                    showEmojis
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-amber-600'
                  }`}
                  title="Insert emoji"
                >
                  <Smile className="h-4 w-4" />
                </button>
              </div>

              {/* Input Box */}
              <textarea
                rows={1}
                value={newMessage}
                onChange={(e) => {
                  setNewMessage(e.target.value);
                  broadcastTyping(connectionId, currentUser.id, currentUser.name);
                }}
                onPaste={(e) => {
                  const files = Array.from(e.clipboardData.files || []);
                  if (files.length > 0) {
                    e.preventDefault();
                    processFiles(files);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Write a message, drop files/videos, or paste screenshot..."
                className="max-h-28 min-h-[40px] flex-1 resize-none rounded-2xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />

              {/* Send Button */}
              <button
                type="submit"
                disabled={(!newMessage.trim() && stagedAttachments.length === 0) || sending}
                className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 text-xs sm:text-sm font-bold text-white shadow-sm hover:from-indigo-700 hover:to-blue-700 disabled:opacity-45 transition"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-h-[90vh] max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 rounded-xl bg-white/15 p-2 text-white hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.name}
              className="max-h-[82vh] rounded-2xl object-contain shadow-2xl"
            />
            <p className="mt-2 text-center text-xs text-slate-300">{lightboxImage.name}</p>
          </div>
        </div>
      )}

      {/* Video Clip Recorder Modal */}
      {showVideoRecorder && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-slate-900 text-white border border-slate-700 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-indigo-400" />
                <span className="text-sm font-bold">Record Video Message</span>
              </div>
              <button
                type="button"
                onClick={closeVideoClipRecorder}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {videoPreviewError ? (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{videoPreviewError}</span>
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-2xl bg-black aspect-video">
                  <video
                    ref={videoRecPreviewRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-cover -scale-x-100"
                  />
                  {isRecordingVideo && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white">
                      <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                      REC {formatDuration(videoRecordSec)}
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeVideoClipRecorder}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                {!videoPreviewError &&
                  (isRecordingVideo ? (
                    <button
                      type="button"
                      onClick={stopVideoClipCapture}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span>Stop & Attach Video</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startVideoClipCapture}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Start Recording</span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Report Message / Account Modal */}
      {(reportTargetMsg || reportUserOnly) && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-xs">
            <div className="p-4 bg-rose-900 text-white flex items-center justify-between">
              <span className="font-bold flex items-center gap-2 text-sm">
                <Flag className="w-4 h-4" />
                <span>{reportTargetMsg ? 'Report Message to Moderation' : 'Report Account / Conduct'}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setReportTargetMsg(null);
                  setReportUserOnly(false);
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setReporting(true);
                const msgIndex = reportTargetMsg
                  ? messages.findIndex((m) => m.id === reportTargetMsg.id)
                  : -1;
                const contextSlice =
                  msgIndex >= 0
                    ? messages.slice(Math.max(0, msgIndex - 2), msgIndex + 3).map((m) => ({
                        sender_name: m.sender_name,
                        content: m.content || '[Media attachment]',
                        created_at: m.created_at,
                      }))
                    : undefined;

                const res = await db.submitModerationReport({
                  reportedUserId: reportTargetMsg ? reportTargetMsg.sender_id : receiver.id,
                  targetType: reportTargetMsg ? 'message' : 'account',
                  targetId: reportTargetMsg ? reportTargetMsg.id : receiver.id,
                  threadId: connectionId,
                  reason: reportReason,
                  details: reportDetails.trim(),
                  evidenceSnapshot: reportTargetMsg
                    ? {
                        message_content: reportTargetMsg.content,
                        message_sender_name: reportTargetMsg.sender_name,
                        message_created_at: reportTargetMsg.created_at,
                        context_messages: contextSlice,
                      }
                    : undefined,
                });
                setReporting(false);
                setReportTargetMsg(null);
                setReportUserOnly(false);
                setChatNotice(
                  res.ok
                    ? {
                        type: 'info',
                        text: 'Report submitted safely. Only the reported evidence was shared with faculty moderators.',
                      }
                    : { type: 'error', text: res.error || 'Could not submit report.' }
                );
              }}
              className="p-5 space-y-3"
            >
              <p className="text-slate-600 leading-relaxed">
                Private conversations are confidential. Submitting this report shares only the selected message &amp; immediate context with BEC ISE administrators for moderation review.
              </p>
              {reportTargetMsg && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                  <strong>Reported Message:</strong> &ldquo;{reportTargetMsg.content || '[Media]'}&rdquo;
                </div>
              )}
              <div>
                <label className="font-semibold block mb-1">Reason *</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="Inappropriate or disrespectful message">Inappropriate or disrespectful message</option>
                  <option value="Spam or commercial solicitation">Spam or commercial solicitation</option>
                  <option value="Fake identity or misrepresentation">Fake identity or misrepresentation</option>
                  <option value="Harassment or unsafe conduct">Harassment or unsafe conduct</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Additional Details</label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Optional context for the faculty moderation team..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setReportTargetMsg(null);
                    setReportUserOnly(false);
                  }}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
                >
                  {reporting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
