import React, { useEffect, useRef, useState } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  MonitorUp,
  ExternalLink,
  Copy,
  Check,
  PhoneIncoming,
  Sparkles,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { CallSignalPayload, UserRole } from '../../types/database';
import { publishCallSignal, sendThreadMessage, subscribeCallSignals } from '../../lib/supabase';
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

export function buildJitsiRoomUrl(connectionId: string): string {
  const safe = connectionId.replace(/[^a-zA-Z0-9_-]/g, '-');
  return `https://meet.jit.si/RISE-BEC-ISE-${safe}`;
}

export const VideoCallStudio: React.FC<VideoCallStudioProps> = ({ session, onClose }) => {
  const [callStatus, setCallStatus] = useState<'ringing' | 'connecting' | 'connected' | 'ended'>(
    'ringing'
  );
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaWarning, setMediaWarning] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [hasRemoteStream, setHasRemoteStream] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const startedLoggedRef = useRef(false);
  const endedLoggedRef = useRef(false);
  const elapsedRef = useRef(0);

  useEffect(() => {
    elapsedRef.current = elapsedSec;
  }, [elapsedSec]);

  useEffect(() => {
    if (!session) return;

    let active = true;
    setCallStatus(session.direction === 'incoming' ? 'connecting' : 'ringing');
    setCamEnabled(session.mode === 'video');
    setMicEnabled(true);
    setScreenSharing(false);
    setMediaWarning(null);
    setElapsedSec(0);
    setHasRemoteStream(false);
    startedLoggedRef.current = false;
    endedLoggedRef.current = false;

    const createPeerConnection = (stream: MediaStream | null) => {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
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
        if (remoteVideoRef.current && remoteStream) {
          remoteVideoRef.current.srcObject = remoteStream;
          setHasRemoteStream(true);
          setCallStatus('connected');
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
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
            type: 'ice',
            candidate: event.candidate.toJSON(),
            timestamp: Date.now(),
          });
        }
      };

      return pc;
    };

    const startMediaAndSignaling = async () => {
      let stream: MediaStream | null = null;
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: session.mode === 'video',
            audio: true,
          });
        } catch {
          try {
            // Fallback to audio-only if camera is unavailable
            stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
            setCamEnabled(false);
            setMediaWarning(
              'Camera not detected or permission denied — running in audio mode. You can also launch the Jitsi Meet room below.'
            );
          } catch {
            setCamEnabled(false);
            setMicEnabled(false);
            setMediaWarning(
              'Camera/Microphone permission unavailable in this browser context. Use the instant Jitsi Meet Room button for live external video calling.'
            );
          }
        }
      } else {
        setMediaWarning(
          'Media devices API unavailable. Use the instant Jitsi Meet Room button below.'
        );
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

      if (session.direction === 'outgoing') {
        if (!startedLoggedRef.current) {
          startedLoggedRef.current = true;
          sendThreadMessage({
            connection_id: session.connectionId,
            sender_id: session.currentUser.id,
            sender_name: session.currentUser.name,
            sender_role: session.currentUser.role,
            receiver_id: session.peer.id,
            receiver_name: session.peer.name,
            receiver_role: session.peer.role,
            content: `${session.mode === 'video' ? '📹 Video' : '📞 Audio'} call started with ${session.peer.name}`,
            message_type: 'call_event',
            call_meta: {
              callId: session.callId,
              mode: session.mode,
              status: 'started',
              jitsiUrl: session.jitsiUrl,
            },
          });
        }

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
          type: 'invite',
          jitsiUrl: session.jitsiUrl,
          timestamp: Date.now(),
        });
      } else {
        // Incoming call accepted -> notify caller to create WebRTC offer
        setCallStatus('connected');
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
          type: 'accept',
          jitsiUrl: session.jitsiUrl,
          timestamp: Date.now(),
        });
      }

      const unsub = subscribeCallSignals(async (signal) => {
        if (!active || signal.callId !== session.callId) return;
        if (signal.callerId === session.currentUser.id) return;

        try {
          if (signal.type === 'accept' && session.direction === 'outgoing') {
            setCallStatus('connected');
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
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
              type: 'offer',
              sdp: offer,
              timestamp: Date.now(),
            });
          } else if (signal.type === 'offer' && signal.sdp) {
            setCallStatus('connected');
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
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
              type: 'answer',
              sdp: answer,
              timestamp: Date.now(),
            });
          } else if (signal.type === 'answer' && signal.sdp) {
            setCallStatus('connected');
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          } else if (signal.type === 'ice' && signal.candidate) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } else if (signal.type === 'decline' || signal.type === 'end') {
            setCallStatus('ended');
            setTimeout(() => {
              if (active) onClose();
            }, 900);
          }
        } catch {
          // Ignore transient WebRTC negotiation errors
        }
      });

      return unsub;
    };

    let unsubSignals: (() => void) | undefined;
    startMediaAndSignaling().then((unsub) => {
      unsubSignals = unsub;
    });

    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    return () => {
      active = false;
      clearInterval(timer);
      if (unsubSignals) unsubSignals();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      pcRef.current?.close();
    };
  }, [session?.callId]);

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
        sender.replaceTrack(screenTrack);
      }
      screenTrack.onended = () => {
        setScreenSharing(false);
        if (localVideoRef.current && localStreamRef.current) {
          localVideoRef.current.srcObject = localStreamRef.current;
        }
      };
    } catch {
      // User cancelled screen share picker
    }
  };

  const handleEndCall = () => {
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
      type: 'end',
      timestamp: Date.now(),
    });

    if (!endedLoggedRef.current) {
      endedLoggedRef.current = true;
      sendThreadMessage({
        connection_id: session.connectionId,
        sender_id: session.currentUser.id,
        sender_name: session.currentUser.name,
        sender_role: session.currentUser.role,
        receiver_id: session.peer.id,
        receiver_name: session.peer.name,
        receiver_role: session.peer.role,
        content: `${session.mode === 'video' ? '📹 Video' : '📞 Audio'} call ended • Duration ${formatDuration(
          elapsedRef.current
        )}`,
        message_type: 'call_event',
        call_meta: {
          callId: session.callId,
          mode: session.mode,
          status: 'ended',
          durationSec: elapsedRef.current,
          jitsiUrl: session.jitsiUrl,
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

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-6 animate-in fade-in">
      <div className="w-full max-w-4xl rounded-3xl overflow-hidden bg-slate-900 border border-slate-700/80 shadow-2xl flex flex-col">
        {/* Top Call Bar */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
              <Video className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold">
                  {session.mode === 'video' ? 'RISE Live Video Call' : 'RISE Live Audio Call'} —{' '}
                  {session.peer.name}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {callStatus === 'connected'
                    ? 'Live'
                    : callStatus === 'ended'
                    ? 'Ended'
                    : callStatus === 'connecting'
                    ? 'Connecting...'
                    : 'Ringing...'}
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                <span>BEC ISE Mentorship Call Studio • {formatDuration(elapsedSec)}</span>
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
              <span>{copiedLink ? 'Link Copied' : 'Copy Meet Link'}</span>
            </button>
            <a
              href={session.jitsiUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Jitsi Room</span>
            </a>
          </div>
        </div>

        {/* Warning Banner if camera/mic blocked */}
        {mediaWarning && (
          <div className="px-5 py-2.5 bg-amber-500/15 border-b border-amber-500/30 text-amber-200 text-xs flex items-center justify-between gap-2">
            <span>{mediaWarning}</span>
          </div>
        )}

        {/* Video Stage */}
        <div className="relative bg-slate-950 p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[340px]">
          {/* Remote Participant Tile */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center min-h-[250px]">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className={`w-full h-full object-cover ${hasRemoteStream ? 'block' : 'hidden'}`}
            />
            {!hasRemoteStream && (
              <div className="text-center p-6 space-y-3">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-indigo-500/30">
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
                      ? 'Ringing recipient... (They can answer from another open tab or join the Jitsi room)'
                      : 'Waiting for peer video stream...'}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-300 text-[11px] font-medium border border-indigo-500/20">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>WebRTC + Jitsi Hybrid Ready</span>
                </div>
              </div>
            )}
            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-white text-xs font-semibold">
              {session.peer.name} ({session.peer.role})
            </span>
          </div>

          {/* Local Participant Tile */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center min-h-[250px]">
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
                  {session.mode === 'audio' ? (
                    <Volume2 className="w-7 h-7 text-emerald-400" />
                  ) : (
                    <VideoOff className="w-7 h-7 text-slate-400" />
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-300">
                  {screenSharing
                    ? 'Sharing Screen'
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
            onClick={toggleMic}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2 transition ${
              micEnabled
                ? 'bg-slate-800 hover:bg-slate-700 text-white'
                : 'bg-red-500/20 text-red-300 border border-red-500/40'
            }`}
          >
            {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span>{micEnabled ? 'Mute' : 'Unmuted Off'}</span>
          </button>

          <button
            type="button"
            onClick={toggleCamera}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2 transition ${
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
  onAcceptCall: (session: ActiveCallSession) => void;
}

export const GlobalIncomingCallOverlay: React.FC<GlobalIncomingCallOverlayProps> = ({
  currentUser,
  onAcceptCall,
}) => {
  const [incomingSignal, setIncomingSignal] = useState<CallSignalPayload | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = subscribeCallSignals((signal) => {
      if (signal.type === 'invite') {
        const isForMe =
          signal.calleeId === currentUser.id ||
          (signal.calleeId === 'admin' &&
            (currentUser.role === 'admin' || currentUser.role === 'faculty'));
        if (isForMe && signal.callerId !== currentUser.id) {
          setIncomingSignal(signal);
        }
      } else if (
        (signal.type === 'end' || signal.type === 'decline') &&
        incomingSignal?.callId === signal.callId
      ) {
        setIncomingSignal(null);
      }
    });
    return unsub;
  }, [currentUser?.id, currentUser?.role, incomingSignal?.callId]);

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
    publishCallSignal({
      ...incomingSignal,
      callerId: currentUser.id,
      callerName: currentUser.name,
      callerRole: currentUser.role,
      calleeId: incomingSignal.callerId,
      calleeName: incomingSignal.callerName,
      calleeRole: incomingSignal.callerRole,
      type: 'decline',
      timestamp: Date.now(),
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
          className="flex-1 py-2 px-3 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 text-xs font-bold transition"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => handleAccept(incomingSignal.mode)}
          className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-1.5"
        >
          <Video className="w-3.5 h-3.5" />
          <span>Answer</span>
        </button>
      </div>
    </div>
  );
};
