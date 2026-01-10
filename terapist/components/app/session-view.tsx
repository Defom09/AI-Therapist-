'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useSessionContext, useSessionMessages } from '@livekit/components-react';
import type { AppConfig } from '@/app-config';
import { ChatTranscript } from '@/components/app/chat-transcript';
import { PreConnectMessage } from '@/components/app/preconnect-message';
import { TileLayout } from '@/components/app/tile-layout';
import { SessionReport } from '@/components/app/session-report';
import { ReportLoadingScreen } from '@/components/app/report-loading-screen';
import { SessionContinuityBanner } from '@/components/app/session-continuity-banner';
import {
  AgentControlBar,
  type ControlBarControls,
} from '@/components/livekit/agent-control-bar/agent-control-bar';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../livekit/scroll-area/scroll-area';
import { 
  loadPastSessions, 
  generateTherapeuticContext, 
  saveTherapeuticContext 
} from '@/lib/therapeutic-context';

const MotionBottom = motion.create('div');

const BOTTOM_VIEW_MOTION_PROPS = {
  variants: {
    visible: {
      opacity: 1,
      translateY: '0%',
    },
    hidden: {
      opacity: 0,
      translateY: '100%',
    },
  },
  initial: 'hidden',
  animate: 'visible',
  exit: 'hidden',
  transition: {
    duration: 0.3,
    delay: 0.5,
    ease: 'easeOut',
  },
};

interface FadeProps {
  top?: boolean;
  bottom?: boolean;
  className?: string;
}

export function Fade({ top = false, bottom = false, className }: FadeProps) {
  return (
    <div
      className={cn(
        'from-background pointer-events-none h-4 bg-linear-to-b to-transparent',
        top && 'bg-linear-to-b',
        bottom && 'bg-linear-to-t',
        className
      )}
    />
  );
}

interface SessionViewProps {
  appConfig: AppConfig;
  sessionType?: 'therapy' | 'chat';
}

export const SessionView = ({
  appConfig,
  sessionType = 'therapy',
  ...props
}: React.ComponentProps<'section'> & SessionViewProps) => {
  const session = useSessionContext();
  const { messages } = useSessionMessages(session);
  const [chatOpen, setChatOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [sessionReport, setSessionReport] = useState<any>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [shouldDisconnect, setShouldDisconnect] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const hasGeneratedReportRef = useRef(false);

  const controls: ControlBarControls = {
    leave: true,
    microphone: true,
    chat: appConfig.supportsChatInput,
    camera: appConfig.supportsVideoInput,
    screenShare: appConfig.supportsVideoInput,
  };

  // Load past sessions and generate context when component mounts
  useEffect(() => {
    const pastSessions = loadPastSessions();
    const context = generateTherapeuticContext(pastSessions);
    saveTherapeuticContext(context);
    console.log('Therapeutic context prepared:', pastSessions.length, 'past sessions');
  }, []);

  const handleGenerateReportWithAI = async () => {
    if (isGeneratingReport || messages.length < 3 || hasGeneratedReportRef.current) {
      return;
    }

    hasGeneratedReportRef.current = true;
    setIsGeneratingReport(true);
    
    try {
      console.log('Generating AI report from', messages.length, 'messages');
      
      // Format messages for API
      const formattedMessages = messages
        .filter(msg => msg.message && msg.message.trim().length > 0)
        .map(msg => ({
          speaker: msg.from?.isLocal ? 'user' : 'therapist',
          text: msg.message,
          timestamp: msg.timestamp
        }));

      // Load therapeutic context from session storage
      const therapeuticContext = sessionStorage.getItem('current_therapeutic_context');

      // Get pending session ID if exists
      const pendingSessionId = sessionStorage.getItem('current_pending_session_id');

      // Call API to generate report
      const response = await fetch('/api/generate-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          messages: formattedMessages,
          therapeuticContext: therapeuticContext,
          sessionType: sessionType,
          pendingSessionId: pendingSessionId // Pass pending session ID for update
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate report');
      }

      const reportData = await response.json();
      
      const newReport = {
        id: Date.now().toString(),
        timestamp: reportData.timestamp || new Date().toLocaleString(),
        sessionSummary: reportData.session_summary || '',
        keyInsights: reportData.key_insights || [],
        identifiedTraumas: reportData.identified_traumas || [],
        emotionalPatterns: reportData.emotional_patterns || [],
        recommendations: reportData.recommendations || [],
        status: reportData.status || 'complete',
        status_reason: reportData.status_reason || '',
      };
      
      // Clear pending session ID from storage
      sessionStorage.removeItem('current_pending_session_id');
      
      setSessionReport(newReport);
      
      // Save to localStorage for past sessions
      try {
        const existingSessions = localStorage.getItem('therapy_sessions');
        const sessions = existingSessions ? JSON.parse(existingSessions) : [];
        sessions.unshift(newReport);
        // Keep only last 20 sessions
        if (sessions.length > 20) {
          sessions.pop();
        }
        localStorage.setItem('therapy_sessions', JSON.stringify(sessions));
        console.log('AI-generated report saved to localStorage');
      } catch (storageError) {
        console.error('Error saving session to localStorage:', storageError);
      }
      
      // Open the report modal
      setReportOpen(true);
      console.log('AI report generated successfully');
      
      // Now allow disconnection
      setShouldDisconnect(true);
    } catch (error) {
      console.error('Error generating AI report:', error);
      alert(`Failed to generate report: ${error instanceof Error ? error.message : 'Unknown error'}\n\nPlease check your API key and try again.`);
      // Still allow disconnection even on error
      setShouldDisconnect(true);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // Auto-disconnect after report is generated and CLOSED
  useEffect(() => {
    if (shouldDisconnect && !isGeneratingReport && !reportOpen) {
      session.end();
    }
  }, [shouldDisconnect, isGeneratingReport, reportOpen, session]);

  useEffect(() => {
    const lastMessage = messages.at(-1);
    const lastMessageIsLocal = lastMessage?.from?.isLocal === true;

    if (scrollAreaRef.current && lastMessageIsLocal) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <section className="bg-background relative z-10 h-full w-full overflow-hidden" {...props}>
      {/* Loading Screen */}
      {isGeneratingReport && <ReportLoadingScreen />}

      {/* Session Continuity Banner */}
      <SessionContinuityBanner />

      {/* Chat Transcript */}
      <div
        className={cn(
          'fixed inset-0 grid grid-cols-1 grid-rows-1',
          !chatOpen && 'pointer-events-none'
        )}
      >
        <Fade top className="absolute inset-x-4 top-0 h-40" />
        <ScrollArea ref={scrollAreaRef} className="px-4 pt-40 pb-[150px] md:px-6 md:pb-[200px]">
          <ChatTranscript
            hidden={!chatOpen}
            messages={messages}
            className="mx-auto max-w-2xl space-y-3 transition-opacity duration-300 ease-out"
          />
        </ScrollArea>
      </div>

      {/* Tile Layout */}
      <TileLayout chatOpen={chatOpen} />

      {/* Session Report Modal */}
      <SessionReport
        reportData={sessionReport}
        isOpen={reportOpen}
        onClose={() => {
          setReportOpen(false);
          // Allow disconnection after user closes the report
          if (shouldDisconnect) {
            setTimeout(() => session.end(), 100);
          }
        }}
      />

      {/* Bottom */}
      {!reportOpen && (
      <MotionBottom
        {...BOTTOM_VIEW_MOTION_PROPS}
        className="fixed inset-x-3 bottom-0 z-50 md:inset-x-12"
      >
        {appConfig.isPreConnectBufferEnabled && (
          <PreConnectMessage messages={messages} className="pb-4" />
        )}
        <div className="bg-background relative mx-auto max-w-2xl pb-3 md:pb-12">
          <Fade bottom className="absolute inset-x-0 top-0 h-4 -translate-y-full" />
          <AgentControlBar
            controls={controls}
            isConnected={session.isConnected}
              onDisconnect={() => {
                // Start generating report, don't disconnect immediately
                if (!hasGeneratedReportRef.current && messages.length > 3) {
                  handleGenerateReportWithAI();
                } else {
                  session.end();
                }
              }}
            onChatOpenChange={setChatOpen}
              onShowReport={() => setReportOpen(true)}
              hasReport={sessionReport !== null}
          />
        </div>
      </MotionBottom>
      )}
    </section>
  );
};
