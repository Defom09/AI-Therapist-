'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ClockCounterClockwise, CheckCircle } from '@phosphor-icons/react';
import { loadPastSessions } from '@/lib/therapeutic-context';

export function SessionContinuityBanner() {
  const [pastSessionCount, setPastSessionCount] = useState(0);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    const sessions = loadPastSessions();
    setPastSessionCount(sessions.length);
    
    if (sessions.length > 0) {
      setShowBanner(true);
      // Hide after 5 seconds
      setTimeout(() => setShowBanner(false), 5000);
    }
  }, []);

  return (
    <AnimatePresence>
      {showBanner && pastSessionCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50"
        >
          <div className="bg-gradient-to-r from-purple-500/90 to-blue-500/90 backdrop-blur-sm text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-3">
            <ClockCounterClockwise size={20} weight="duotone" />
            <span className="text-sm font-medium">
              Reviewing {pastSessionCount} past {pastSessionCount === 1 ? 'session' : 'sessions'}...
            </span>
            <CheckCircle size={20} weight="fill" className="text-green-300" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

