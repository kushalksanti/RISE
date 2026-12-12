import React, { useState } from 'react';
import { UserRole } from '../types/database';
import { RichChatPane } from './messaging/RichChatPane';
import { ActiveCallSession, VideoCallStudio } from './messaging/VideoCallStudio';

interface MentorshipChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  connectionId: string;
  threadTitle: string;
  currentUser: {
    id: string;
    name: string;
    role: UserRole;
  };
  receiverId: string;
  receiverName?: string;
  receiverRole?: UserRole;
  readOnly?: boolean;
}

export const MentorshipChatModal: React.FC<MentorshipChatModalProps> = ({
  isOpen,
  onClose,
  connectionId,
  threadTitle,
  currentUser,
  receiverId,
  receiverName,
  receiverRole,
  readOnly = false,
}) => {
  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);

  if (!isOpen) return null;

  const inferredReceiverRole: UserRole =
    receiverRole ||
    (receiverId === 'admin' || receiverId.startsWith('admin')
      ? 'admin'
      : currentUser.role === 'student'
      ? 'alumni'
      : 'student');

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-5 backdrop-blur-xs animate-in fade-in">
        <div className="flex h-[620px] max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl shadow-2xl border border-slate-200 bg-white">
          <RichChatPane
            connectionId={connectionId}
            title={threadTitle}
            currentUser={currentUser}
            receiver={{
              id: receiverId,
              name: receiverName || threadTitle.replace(/^(Chat with |Message )/i, ''),
              role: inferredReceiverRole,
            }}
            readOnly={readOnly}
            onStartCall={(session) => setActiveCall(session)}
            onClose={onClose}
          />
        </div>
      </div>

      <VideoCallStudio session={activeCall} onClose={() => setActiveCall(null)} />
    </>
  );
};
