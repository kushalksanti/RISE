import React, { useEffect, useRef, useState } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  PhoneCall,
  MonitorUp,
  ExternalLink,
  Copy,
  Check,
  PhoneIncoming,
  ShieldCheck,
  Volume2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { CallSignalPayload, UserRole } from '../../types/database';
import {
  joinCallSignalingRoom,
  leaveCallSignalingRoom,
  publishCallSignal,
  recordCallSessionLifecycle,
  sendThreadMessage,
  subscribeCallSignals,
} from '../../lib/supabase';
import { formatDuration } from '../../lib/mediaStorage';

export interface ActiveCallSession {
  callId: string;
  connectionId: string;
  mode: 'video' | 'audio';
  direction: 'outgoing' | 'incoming';
  currentUser: {
    id: string;
    name: string;
    role: UserRole;
  };
  peer: {
    id: string;
    name: string;
    role: UserRole;
  };
  jitsiUrl: string;
}

interface VideoCallStudioProps {
  session: ActiveCallSession | null;
  onClose: () => void;
}

type CallStatus =
  | 'ringing'
  | 'connecting'
  | 'connected'
  | 'ended'
  | 'declined'
  | 'missed'
  | 'busy'
  | 'failed';

export function buildJitsiRoomUrl(connectionId: string): string {
  const safe = connectionId.replace(/[^a-zA-Z0-9_-]/g, '-');
  return `https://meet.jit.si/RISE-BEC-ISE-${safe}`;
}

function getIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
  ];

  const turnUrl = ((import.meta as any).env?.VITE_TURN_URL || '').trim();
  const turnUser = ((import.meta as any).env?.VITE_TURN_USERNAME || '').trim();
  const turnCred = ((import.meta as any).env?.VITE_TURN_CREDENTIAL || '').trim();

  if (turnUrl) {
    servers.push({
      urls: turnUrl.split(',').map((u: string) => u.trim()),
      username: turnUser || undefined,
      credential: turnCred || undefined,
    });
  }

  return servers;
}

const RING_TIMEOUT_MS = 35000;

export const VideoCallStudio: React.FC<VideoCallStudioProps> = ({ session, onClose }) => {
  const [callStatus, setCallStatus] = useState<CallStatus>('ringing');
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaWarning, setMediaWarning] = useState<string | null>(null);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [hasRemoteStream, setHasRemoteStream] = useState(false);
  const [hasRemoteAudio, setHasRemoteAudio] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteTrackReadyRef = useRef(false);
  const iceConnectedRef = useRef(false);
  const startedLoggedRef = useRef(false);
  const endedLoggedRef = useRef(false);
  const elapsedRef = useRef(0);
  const statusRef = useRef<CallStatus>('ringing');

  useEffect(() => {
    elapsedRef.current = elapsedSec;
  }, [elapsedSec]);

  useEffect(() => {
    statusRef.current = callStatus;
  }, [callStatus]);

  // Only count call duration once genuine media/WebRTC connection is established
  useEffect(() => {
    if (!session || callStatus !== 'connected') return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [session?.callId, callStatus]);

  useEffect(() => {
    if (!session) return;

    let active = true;
    const initialStatus: CallStatus = session.direction === 'incoming' ? 'connecting' : 'ringing';
    setCallStatus(initialStatus);
    statusRef.current = initialStatus;
    setCamEnabled(session.mode === 'video');
    setMicEnabled(true);
    setScreenSharing(false);
    setMediaWarning(null);
    setMicPermissionDenied(false);
    setElapsedSec(0);
    setHasRemoteStream(false);
    setHasRemoteAudio(false);
    pendingIceRef.current = [];
    remoteTrackReadyRef.current = false;
    iceConnectedRef.current = false;
    startedLoggedRef.current = false;
    endedLoggedRef.current = false;

    joinCallSignalingRoom(session.callId);

    const checkConnected = () => {
      if (!active) return;
      // Only enter 'connected' state when BOTH ICE transport is connected AND remote audio/video track is present
      if (iceConnectedRef.current && remoteTrackReadyRef.current) {
        if (statusRef.current !== 'connected') {
          setCallStatus('connected');
          statusRef.current = 'connected';
          void recordCallSessionLifecycle({
            callId: session.callId,
            connectionId: session.connectionId,
            mode: session.mode,
            callerId:
              session.direction === 'outgoing' ? session.currentUser.id : session.peer.id,
            calleeId:
              session.direction === 'outgoing' ? session.peer.id : session.currentUser.id,
            status: 'connected',
          });
        }
      }
    };

    const flushPendingIce = async (pc: RTCPeerConnection) => {
      if (!pc.remoteDescription) return;
      const queued = [...pendingIceRef.current];
      pendingIceRef.current = [];
      for (const cand of queued) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch {
          // Ignore stale ICE candidates
        }
      }
    };

    const sendSignal = (
      type: CallSignalPayload['type'],
      extra?: Partial<CallSignalPayload>
    ) => {
      publishCallSignal({
        callId: session.callId,
        connectionId: session.connectionId,
        mode: session.mode,
        callerId: session.currentUser.id,
        callerName: session.currentUser.name,
        callerRole: session.currentUser.role,
        calleeId: session.peer.id,
        calleeName: session.peer.name,
        calleeRole: session.peer.role,
        type,
        jitsiUrl: session.jitsiUrl,
        timestamp: Date.now(),
        ...extra,
      });
    };

    const createPeerConnection = (stream: MediaStream | null) => {
      const pc = new RTCPeerConnection({
        iceServers: getIceServers(),
        iceCandidatePoolSize: 10,
      });
      pcRef.current = pc;

      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      pc.ontrack = (event) => {
        if (!active) return;
        const [remoteStream] = event.streams;
        const targetStream = remoteStream || new MediaStream([event.track]);

        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = targetStream;
          void remoteAudioRef.current.play().catch(() => {});
        }
        if (remoteVideoRef.current && targetStream.getVideoTracks().length > 0) {
          remoteVideoRef.current.srcObject = targetStream;
        }

        if (targetStream.getAudioTracks().length > 0 || event.track.kind === 'audio') {
          setHasRemoteAudio(true);
        }
        if (targetStream.getVideoTracks().length > 0) {
          setHasRemoteStream(true);
        }
        remoteTrackReadyRef.current = true;
        checkConnected();
      };

      pc.onconnectionstatechange = () => {
        if (!active) return;
        const st = pc.connectionState;
        if (st === 'connected') {
          iceConnectedRef.current = true;
          checkConnected();
        } else if (st === 'failed') {
          setCallStatus('failed');
          setMediaWarning('Network connection failed (NAT/firewall). Check TURN configuration or retry.');
        } else if (st === 'disconnected' && statusRef.current === 'connected') {
          setMediaWarning('Connection interrupted — attempting to reconnect...');
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (!active) return;
        const ist = pc.iceConnectionState;
        if (ist === 'connected' || ist === 'completed') {
          iceConnectedRef.current = true;
          setMediaWarning((prev) =>
            prev?.includes('interrupted') ? null : prev
          );
          checkConnected();
        } else if (ist === 'failed') {
          setCallStatus('failed');
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal('ice', { candidate: event.candidate.toJSON() });
        }
      };

      return pc;
    };

    let ringTimeoutId: number | undefined;
    let unsubSignals: (() => void) | undefined;

    const startMediaAndSignaling = async () => {
      let stream: MediaStream | null = null;
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicPermissionDenied(true);
        setMicEnabled(false);
        setCamEnabled(false);
        setMediaWarning(
          'WebRTC microphone access requires HTTPS or localhost in a modern browser.'
        );
        if (session.direction === 'incoming') {
          sendSignal('decline', { reason: 'Microphone unavailable' });
          setCallStatus('failed');
        }
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: session.mode === 'video',
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch (err: any) {
        if (session.mode === 'video') {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: false,
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
            });
            setCamEnabled(false);
            setMediaWarning('Camera unavailable — continuing with audio-only stream.');
          } catch (audioErr: any) {
            setMicPermissionDenied(true);
            setCamEnabled(false);
            setMicEnabled(false);
            const isDenied =
              audioErr?.name === 'NotAllowedError' ||
              audioErr?.name === 'PermissionDeniedError';
            setMediaWarning(
              isDenied
                ? 'Microphone permission was denied. Please allow microphone access in browser settings and click Retry.'
                : 'No microphone device found or access blocked.'
            );
            if (session.direction === 'incoming') {
              sendSignal('decline', { reason: 'Microphone permission denied' });
            }
            setCallStatus('failed');
            return;
          }
        } else {
          setMicPermissionDenied(true);
          setCamEnabled(false);
          setMicEnabled(false);
          const isDenied =
            err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
          setMediaWarning(
            isDenied
              ? 'Microphone permission was denied. Allow microphone access in your browser and click Retry.'
              : 'Microphone device unavailable. Please connect a mic and click Retry.'
          );
          if (session.direction === 'incoming') {
            sendSignal('decline', { reason: 'Microphone permission denied' });
          }
          setCallStatus('failed');
          return;
        }
      }

      if (!active) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }

      localStreamRef.current = stream;
      if (localVideoRef.current && stream) {
        localVideoRef.current.srcObject = stream;
      }

      const pc = createPeerConnection(stream);

      unsubSignals = subscribeCallSignals(async (signal) => {
        if (!active || signal.callId !== session.callId) return;
        if (signal.callerId === session.currentUser.id) return;

        try {
          if (signal.type === 'accept' && session.direction === 'outgoing') {
            if (ringTimeoutId) clearTimeout(ringTimeoutId);
            setCallStatus('connecting');
            statusRef.current = 'connecting';
            const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: session.mode === 'video' });
            await pc.setLocalDescription(offer);
            sendSignal('offer', { sdp: offer });
          } else if (signal.type === 'offer' && signal.sdp) {
            setCallStatus('connecting');
            statusRef.current = 'connecting';
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            await flushPendingIce(pc);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendSignal('answer', { sdp: answer });
          } else if (signal.type === 'answer' && signal.sdp) {
            setCallStatus('connecting');
            statusRef.current = 'connecting';
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            await flushPendingIce(pc);
          } else if (signal.type === 'ice' && signal.candidate) {
            if (pc.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
            } else {
              pendingIceRef.current.push(signal.candidate);
            }
          } else if (signal.type === 'decline') {
            if (ringTimeoutId) clearTimeout(ringTimeoutId);
            setCallStatus('declined');
            void recordCallSessionLifecycle({
              callId: session.callId,
              connectionId: session.connectionId,
              mode: session.mode,
              callerId: session.currentUser.id,
              calleeId: session.peer.id,
              status: 'rejected',
            });
            window.setTimeout(() => {
              if (active) onClose();
            }, 1400);
          } else if (signal.type === 'busy') {
            if (ringTimeoutId) clearTimeout(ringTimeoutId);
            setCallStatus('busy');
            window.setTimeout(() => {
              if (active) onClose();
            }, 1800);
          } else if (signal.type === 'end' || signal.type === 'cancel') {
            if (ringTimeoutId) clearTimeout(ringTimeoutId);
            setCallStatus('ended');
            window.setTimeout(() => {
              if (active) onClose();
            }, 1000);
          }
        } catch {
          // Ignore transient negotiation race
        }
      });

      if (session.direction === 'outgoing') {
        void recordCallSessionLifecycle({
          callId: session.callId,
          connectionId: session.connectionId,
          mode: session.mode,
          callerId: session.currentUser.id,
          calleeId: session.peer.id,
          status: 'ringing',
        });

        if (!startedLoggedRef.current) {
          startedLoggedRef.current = true;
          void sendThreadMessage({
            connection_id: session.connectionId,
            sender_id: session.currentUser.id,
            sender_name: session.currentUser.name,
            sender_role: session.currentUser.role,
            receiver_id: session.peer.id,
            receiver_name: session.peer.name,
            receiver_role: session.peer.role,
            content: `${session.mode === 'video' ? '📹 Video' : '📞 Audio'} call initiated with ${session.peer.name}`,
            message_type: 'call_event',
            call_meta: {
              callId: session.callId,
              mode: session.mode,
              status: 'started',
              jitsiUrl: session.jitsiUrl,
            },
          });
        }

        sendSignal('invite');

        // Ringing timeout -> Missed call
        ringTimeoutId = window.setTimeout(() => {
          if (!active || statusRef.current !== 'ringing') return;
          setCallStatus('missed');
          sendSignal('cancel', { reason: 'No answer' });
          void recordCallSessionLifecycle({
            callId: session.callId,
            connectionId: session.connectionId,
            mode: session.mode,
            callerId: session.currentUser.id,
            calleeId: session.peer.id,
            status: 'missed',
          });
          if (!endedLoggedRef.current) {
            endedLoggedRef.current = true;
            void sendThreadMessage({
              connection_id: session.connectionId,
              sender_id: session.currentUser.id,
              sender_name: session.currentUser.name,
              sender_role: session.currentUser.role,
              receiver_id: session.peer.id,
              receiver_name: session.peer.name,
              receiver_role: session.peer.role,
              content: `📵 Missed ${session.mode} call with ${session.peer.name}`,
              message_type: 'call_event',
              call_meta: {
                callId: session.callId,
                mode: session.mode,
                status: 'missed',
              },
            });
          }
          window.setTimeout(() => {
            if (active) onClose();
          }, 1600);
        }, RING_TIMEOUT_MS);
      } else {
        // Incoming call accepted -> stay in 'connecting' until WebRTC ICE + audio track connect!
        setCallStatus('connecting');
        statusRef.current = 'connecting';
        void recordCallSessionLifecycle({
          callId: session.callId,
          connectionId: session.connectionId,
          mode: session.mode,
          callerId: session.peer.id,
          calleeId: session.currentUser.id,
          status: 'connecting',
        });
        sendSignal('accept');
      }
    };

    void startMediaAndSignaling();

    return () => {
      active = false;
      if (ringTimeoutId) clearTimeout(ringTimeoutId);
      if (unsubSignals) unsubSignals();
      leaveCallSignalingRoom(session.callId);
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      pcRef.current?.close();
      pcRef.current = null;
    };
  }, [session?.callId, retryToken]);

  if (!session) return null;

  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micEnabled;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
  };

  const toggleCamera = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camEnabled;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamEnabled(next);
  };

  const toggleScreenShare = async () => {
    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenSharing(false);
      if (localVideoRef.current && localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
      const camTrack = localStreamRef.current?.getVideoTracks()[0];
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && camTrack) {
        void sender.replaceTrack(camTrack);
      }
      return;
    }

    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        setMediaWarning('Screen sharing is not supported in this browser.');
        return;
      }
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = screenStream;
      setScreenSharing(true);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = screenStream;
      }
      const screenTrack = screenStream.getVideoTracks()[0];
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && screenTrack) {
        await sender.replaceTrack(screenTrack);
      }
      screenTrack.onended = () => {
        setScreenSharing(false);
        if (localVideoRef.current && localStreamRef.current) {
          localVideoRef.current.srcObject = localStreamRef.current;
        }
      };
    } catch {
      // Cancelled
    }
  };

  const handleEndCall = () => {
    const wasRinging = statusRef.current === 'ringing';
    publishCallSignal({
      callId: session.callId,
      connectionId: session.connectionId,
      mode: session.mode,
      callerId: session.currentUser.id,
      callerName: session.currentUser.name,
      callerRole: session.currentUser.role,
      calleeId: session.peer.id,
      calleeName: session.peer.name,
      calleeRole: session.peer.role,
      type: wasRinging && session.direction === 'outgoing' ? 'cancel' : 'end',
      timestamp: Date.now(),
    });

    const finalDuration = elapsedRef.current;
    void recordCallSessionLifecycle({
      callId: session.callId,
      connectionId: session.connectionId,
      mode: session.mode,
      callerId: session.direction === 'outgoing' ? session.currentUser.id : session.peer.id,
      calleeId: session.direction === 'outgoing' ? session.peer.id : session.currentUser.id,
      status: wasRinging ? 'missed' : 'ended',
      durationSec: finalDuration,
    });

    if (!endedLoggedRef.current) {
      endedLoggedRef.current = true;
      void sendThreadMessage({
        connection_id: session.connectionId,
        sender_id: session.currentUser.id,
        sender_name: session.currentUser.name,
        sender_role: session.currentUser.role,
        receiver_id: session.peer.id,
        receiver_name: session.peer.name,
        receiver_role: session.peer.role,
        content:
          finalDuration > 0
            ? `${session.mode === 'video' ? '📹 Video' : '📞 Audio'} call ended • Duration ${formatDuration(finalDuration)}`
            : `${session.mode === 'video' ? '📹 Video' : '📞 Audio'} call ended before connecting`,
        message_type: 'call_event',
        call_meta: {
          callId: session.callId,
          mode: session.mode,
          status: finalDuration > 0 ? 'ended' : 'missed',
          durationSec: finalDuration,
        },
      });
    }

    onClose();
  };

  const handleCopyJitsi = () => {
    navigator.clipboard.writeText(session.jitsiUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const statusBadge = (() => {
    switch (callStatus) {
      case 'connected':
        return { label: 'Connected • Live Audio', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400' };
      case 'connecting':
        return { label: 'Connecting...', cls: 'bg-amber-500/20 text-amber-200 border-amber-500/30', dot: 'bg-amber-400' };
      case 'ringing':
        return { label: 'Ringing...', cls: 'bg-blue-500/20 text-blue-200 border-blue-500/30', dot: 'bg-blue-400' };
      case 'declined':
        return { label: 'Call Declined', cls: 'bg-rose-500/20 text-rose-200 border-rose-500/30', dot: 'bg-rose-400' };
      case 'missed':
        return { label: 'No Answer (Missed)', cls: 'bg-rose-500/20 text-rose-200 border-rose-500/30', dot: 'bg-rose-400' };
      case 'busy':
        return { label: 'User Busy', cls: 'bg-amber-500/20 text-amber-200 border-amber-500/30', dot: 'bg-amber-400' };
      case 'failed':
        return { label: 'Connection Failed', cls: 'bg-rose-500/20 text-rose-200 border-rose-500/30', dot: 'bg-rose-400' };
      default:
        return { label: 'Ended', cls: 'bg-slate-600/30 text-slate-300 border-slate-500/30', dot: 'bg-slate-400' };
    }
  })();

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-6 animate-in fade-in">
      {/* Dedicated hidden audio element for reliable cross-browser audio playback */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      <div className="w-full max-w-4xl rounded-3xl overflow-hidden bg-slate-900 border border-slate-700/80 shadow-2xl flex flex-col">
        {/* Top Call Bar */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
              {session.mode === 'audio' ? (
                <PhoneCall className="w-5 h-5 text-emerald-300" />
              ) : (
                <Video className="w-5 h-5 text-indigo-300" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold">
                  {session.mode === 'video' ? 'RISE Video Call' : 'RISE Audio Call'} — {session.peer.name}
                </h3>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border flex items-center gap-1.5 ${statusBadge.cls}`}>
                  <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${statusBadge.dot}`} />
                  {statusBadge.label}
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                <span>
                  Encrypted WebRTC P2P •{' '}
                  {callStatus === 'connected' ? `Duration ${formatDuration(elapsedSec)}` : 'Waiting for connection'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyJitsi}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copied' : 'Backup Room Link'}</span>
            </button>
            <a
              href={session.jitsiUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Jitsi Fallback</span>
            </a>
          </div>
        </div>

        {/* Media / Permission Warning Banner */}
        {mediaWarning && (
          <div className="px-5 py-2.5 bg-amber-500/15 border-b border-amber-500/30 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{mediaWarning}</span>
            </span>
            {micPermissionDenied && (
              <button
                type="button"
                onClick={() => setRetryToken((v) => v + 1)}
                className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry Microphone</span>
              </button>
            )}
          </div>
        )}

        {/* Call Stage */}
        <div className="relative bg-slate-950 p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[320px]">
          {/* Remote Participant Tile */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center min-h-[240px]">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className={`w-full h-full object-cover ${hasRemoteStream && session.mode === 'video' ? 'block' : 'hidden'}`}
            />
            {(!hasRemoteStream || session.mode === 'audio') && (
              <div className="text-center p-6 space-y-3">
                <div
                  className={`w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center text-white text-2xl font-black shadow-lg ${
                    callStatus === 'connected' ? 'ring-4 ring-emerald-500/50' : ''
                  }`}
                >
                  {session.peer.name
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{session.peer.name}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {callStatus === 'ringing'
                      ? 'Ringing recipient across devices...'
                      : callStatus === 'connecting'
                      ? 'Exchanging encrypted audio ICE/SDP keys...'
                      : callStatus === 'connected'
                      ? hasRemoteAudio
                        ? 'Live two-way audio connected'
                        : 'Connected'
                      : callStatus === 'declined'
                      ? 'Recipient declined the call'
                      : callStatus === 'missed'
                      ? 'Recipient did not answer'
                      : callStatus === 'busy'
                      ? 'Recipient is currently on another call'
                      : 'Call ended'}
                  </p>
                </div>
                {callStatus === 'connected' && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30">
                    <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                    <span>Audio Stream Active • {formatDuration(elapsedSec)}</span>
                  </div>
                )}
              </div>
            )}
            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-white text-xs font-semibold">
              {session.peer.name} ({session.peer.role})
            </span>
          </div>

          {/* Local Participant Tile */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center min-h-[240px]">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className={`w-full h-full object-cover ${
                (camEnabled || screenSharing) && localStreamRef.current ? 'block' : 'hidden'
              } ${!screenSharing ? '-scale-x-100' : ''}`}
            />
            {(!camEnabled && !screenSharing) || !localStreamRef.current ? (
              <div className="text-center p-6 space-y-2">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
                  {micEnabled && localStreamRef.current ? (
                    <Mic className="w-7 h-7 text-emerald-400" />
                  ) : (
                    <MicOff className="w-7 h-7 text-rose-400" />
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-300">
                  {micPermissionDenied
                    ? 'Microphone permission required'
                    : screenSharing
                    ? 'Sharing Screen'
                    : session.mode === 'audio'
                    ? micEnabled
                      ? 'Microphone Active'
                      : 'Microphone Muted'
                    : camEnabled
                    ? 'Initializing camera...'
                    : 'Camera Off'}
                </p>
              </div>
            ) : null}
            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-white text-xs font-semibold">
              You ({session.currentUser.name}) {screenSharing ? '• Screen' : ''}
            </span>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="px-6 py-4 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={!localStreamRef.current}
            onClick={toggleMic}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2 transition disabled:opacity-40 ${
              micEnabled
                ? 'bg-slate-800 hover:bg-slate-700 text-white'
                : 'bg-red-500/20 text-red-300 border border-red-500/40'
            }`}
          >
            {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span>{micEnabled ? 'Mute Mic' : 'Mic Muted'}</span>
          </button>

          {session.mode === 'video' && (
            <>
              <button
                type="button"
                disabled={!localStreamRef.current}
                onClick={toggleCamera}
                className={`px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2 transition disabled:opacity-40 ${
                  camEnabled
                    ? 'bg-slate-800 hover:bg-slate-700 text-white'
                    : 'bg-red-500/20 text-red-300 border border-red-500/40'
                }`}
              >
                {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                <span>{camEnabled ? 'Camera On' : 'Camera Off'}</span>
              </button>

              <button
                type="button"
                onClick={toggleScreenShare}
                className={`px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2 transition ${
                  screenSharing
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                <MonitorUp className="w-4 h-4" />
                <span>{screenSharing ? 'Stop Sharing' : 'Share Screen'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleEndCall}
            className="px-6 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-red-600/30 transition"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End Call</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface GlobalIncomingCallOverlayProps {
  currentUser: {
    id: string;
    name: string;
    role: UserRole;
  } | null;
  hasActiveCall?: boolean;
  onAcceptCall: (session: ActiveCallSession) => void;
}

export const GlobalIncomingCallOverlay: React.FC<GlobalIncomingCallOverlayProps> = ({
  currentUser,
  hasActiveCall = false,
  onAcceptCall,
}) => {
  const [incomingSignal, setIncomingSignal] = useState<CallSignalPayload | null>(null);
  const incomingRef = useRef<CallSignalPayload | null>(null);

  useEffect(() => {
    incomingRef.current = incomingSignal;
  }, [incomingSignal]);

  // Subtle Web Audio ringtone chime while ringing
  useEffect(() => {
    if (!incomingSignal) return;
    let ctx: AudioContext | null = null;
    let intervalId: number | undefined;

    const playChime = () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        ctx = ctx || new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
      } catch {
        // Browser autoplay policy may mute until interaction
      }
    };

    playChime();
    intervalId = window.setInterval(playChime, 2400);

    // Auto-clear stale ringing after 40s
    const autoTimeout = window.setTimeout(() => {
      setIncomingSignal(null);
    }, 40000);

    return () => {
      if (intervalId) clearInterval(intervalId);
      clearTimeout(autoTimeout);
      if (ctx) void ctx.close().catch(() => {});
    };
  }, [incomingSignal?.callId]);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = subscribeCallSignals((signal) => {
      if (signal.type === 'invite') {
        const isForMe =
          signal.calleeId === currentUser.id ||
          (signal.calleeId === 'admin' &&
            (currentUser.role === 'admin' || currentUser.role === 'faculty'));
        if (isForMe && signal.callerId !== currentUser.id) {
          if (hasActiveCall || (incomingRef.current && incomingRef.current.callId !== signal.callId)) {
            joinCallSignalingRoom(signal.callId);
            publishCallSignal({
              ...signal,
              callerId: currentUser.id,
              callerName: currentUser.name,
              callerRole: currentUser.role,
              calleeId: signal.callerId,
              calleeName: signal.callerName,
              calleeRole: signal.callerRole,
              type: 'busy',
              timestamp: Date.now(),
            });
            return;
          }
          setIncomingSignal(signal);
        }
      } else if (
        (signal.type === 'end' || signal.type === 'decline' || signal.type === 'cancel') &&
        incomingRef.current?.callId === signal.callId
      ) {
        setIncomingSignal(null);
      }
    });
    return unsub;
  }, [currentUser?.id, currentUser?.role, hasActiveCall]);

  if (!currentUser || !incomingSignal) return null;

  const handleAccept = (mode: 'video' | 'audio') => {
    const sig = incomingSignal;
    setIncomingSignal(null);
    onAcceptCall({
      callId: sig.callId,
      connectionId: sig.connectionId,
      mode,
      direction: 'incoming',
      currentUser,
      peer: {
        id: sig.callerId,
        name: sig.callerName,
        role: sig.callerRole,
      },
      jitsiUrl: sig.jitsiUrl || buildJitsiRoomUrl(sig.connectionId),
    });
  };

  const handleDecline = () => {
    const sig = incomingSignal;
    joinCallSignalingRoom(sig.callId);
    publishCallSignal({
      ...sig,
      callerId: currentUser.id,
      callerName: currentUser.name,
      callerRole: currentUser.role,
      calleeId: sig.callerId,
      calleeName: sig.callerName,
      calleeRole: sig.callerRole,
      type: 'decline',
      timestamp: Date.now(),
    });
    void recordCallSessionLifecycle({
      callId: sig.callId,
      connectionId: sig.connectionId,
      mode: sig.mode,
      callerId: sig.callerId,
      calleeId: currentUser.id,
      status: 'rejected',
    });
    setIncomingSignal(null);
  };

  return (
    <div className="fixed bottom-5 right-5 z-[65] w-80 sm:w-96 rounded-3xl bg-slate-900 text-white border border-indigo-500/40 shadow-2xl p-5 animate-in slide-in-from-bottom">
      <div className="flex items-start gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shrink-0 animate-bounce">
          <PhoneIncoming className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
            Incoming {incomingSignal.mode === 'video' ? 'Video' : 'Audio'} Call
          </p>
          <h4 className="text-base font-bold truncate mt-0.5">{incomingSignal.callerName}</h4>
          <p className="text-xs text-slate-400 capitalize">{incomingSignal.callerRole}</p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={handleDecline}
          className="flex-1 py-2.5 px-3 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 text-xs font-bold transition"
        >
          Reject
        </button>
        <button
          type="button"
          onClick={() => handleAccept(incomingSignal.mode)}
          className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-1.5"
        >
          {incomingSignal.mode === 'audio' ? (
            <PhoneCall className="w-3.5 h-3.5" />
          ) : (
            <Video className="w-3.5 h-3.5" />
          )}
          <span>Accept</span>
        </button>
      </div>
    </div>
  );
};
