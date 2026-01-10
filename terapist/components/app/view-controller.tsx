'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSessionContext } from '@livekit/components-react';
import type { AppConfig } from '@/app-config';
import { SessionView } from '@/components/app/session-view';
import { WelcomeView } from '@/components/app/welcome-view';
import { PastSessionsView } from '@/components/app/past-sessions-view';

const MotionWelcomeView = motion.create(WelcomeView);
const MotionSessionView = motion.create(SessionView);
const MotionPastSessionsView = motion.create(PastSessionsView);

const VIEW_MOTION_PROPS = {
  variants: {
    visible: {
      opacity: 1,
    },
    hidden: {
      opacity: 0,
    },
  },
  initial: 'hidden',
  animate: 'visible',
  exit: 'hidden',
  transition: {
    duration: 0.5,
    ease: 'linear',
  },
};

interface ViewControllerProps {
  appConfig: AppConfig;
}

type ViewState = 'welcome' | 'session' | 'past-sessions';

export function ViewController({ appConfig }: ViewControllerProps) {
  const { isConnected, start } = useSessionContext();
  const [currentView, setCurrentView] = useState<ViewState>('welcome');
  const [sessionType, setSessionType] = useState<'therapy' | 'chat'>('therapy');

  const handleViewPastSessions = () => {
    setCurrentView('past-sessions');
  };

  const handleBackToWelcome = () => {
    setCurrentView('welcome');
  };

  const handleStartCall = async (type: 'therapy' | 'chat' = 'therapy') => {
    setSessionType(type);
    
    // Create pending session entry before starting
    try {
      const response = await fetch('/api/create-pending-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionType: type }),
      });
      
      if (response.ok) {
        const data = await response.json();
        // Store session ID for later update
        sessionStorage.setItem('current_pending_session_id', data.sessionId);
        console.log('Pending session created:', data.sessionId);
      } else {
        console.error('Failed to create pending session');
      }
    } catch (error) {
      console.error('Error creating pending session:', error);
    }
    
    start();
  };

  return (
    <AnimatePresence mode="wait">
      {/* Welcome view */}
      {!isConnected && currentView === 'welcome' && (
        <MotionWelcomeView
          key="welcome"
          {...VIEW_MOTION_PROPS}
          startButtonText={appConfig.startButtonText}
          onStartCall={handleStartCall}
          onViewPastSessions={handleViewPastSessions}
        />
      )}
      
      {/* Past Sessions view */}
      {!isConnected && currentView === 'past-sessions' && (
        <MotionPastSessionsView
          key="past-sessions"
          {...VIEW_MOTION_PROPS}
          onBack={handleBackToWelcome}
        />
      )}
      
      {/* Session view */}
      {isConnected && (
        <MotionSessionView key="session-view" {...VIEW_MOTION_PROPS} appConfig={appConfig} sessionType={sessionType} />
      )}
    </AnimatePresence>
  );
}
