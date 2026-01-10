'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Calendar, CheckCircle, Circle, FileText } from '@phosphor-icons/react';
import { SessionReport } from '@/types/session-report';
import { cn } from '@/lib/utils';

interface ProgressTimelineProps {
  sessions: SessionReport[];
  onSessionClick?: (session: SessionReport) => void;
}

const PHASE_COLORS = {
  intake: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  skill_building: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  deep_dive: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  transition: 'bg-green-500/20 text-green-400 border-green-500/30',
};

const PHASE_LABELS = {
  intake: 'Intake',
  skill_building: 'Skill Building',
  deep_dive: 'Deep Dive',
  transition: 'Transition',
};

export function ProgressTimeline({ sessions, onSessionClick }: ProgressTimelineProps) {
  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Circle size={64} className="text-muted-foreground mb-4 opacity-50" />
        <h3 className="text-foreground text-xl font-medium mb-2">
          No Sessions Yet
        </h3>
        <p className="text-muted-foreground max-w-md">
          Your progress timeline will appear here as you complete sessions.
        </p>
      </div>
    );
  }

  // Sort sessions by session_number or date (newest first)
  const sortedSessions = [...sessions].sort((a, b) => {
    if (a.session_number && b.session_number) {
      return b.session_number - a.session_number;
    }
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });

  return (
    <div className="w-full max-w-4xl">
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-white/10" />

        {/* Sessions */}
        <div className="space-y-8">
          {sortedSessions.map((session, index) => {
            const phase = session.phase || 'intake';
            const phaseColor = PHASE_COLORS[phase] || PHASE_COLORS.intake;
            const phaseLabel = PHASE_LABELS[phase] || 'Intake';
            const isComplete = session.status === 'complete' || !session.status;

            return (
              <motion.div
                key={session.id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative flex gap-6"
                onClick={() => onSessionClick?.(session)}
              >
                {/* Timeline dot */}
                <div className="relative z-10 flex-shrink-0">
                  <div className={cn(
                    "w-16 h-16 rounded-full flex items-center justify-center border-2",
                    isComplete 
                      ? "bg-green-500/20 border-green-500/50" 
                      : "bg-yellow-500/20 border-yellow-500/50"
                  )}>
                    {isComplete ? (
                      <CheckCircle size={24} className="text-green-400" weight="fill" />
                    ) : (
                      <Circle size={24} className="text-yellow-400" weight="fill" />
                    )}
                  </div>
                </div>

                {/* Session content */}
                <div className={cn(
                  "flex-1 pb-8 cursor-pointer",
                  onSessionClick && "hover:opacity-80 transition-opacity"
                )}>
                  <div className={cn(
                    "rounded-xl p-5 border",
                    phaseColor,
                    onSessionClick && "hover:scale-[1.02] transition-transform"
                  )}>
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-3 mb-1 flex-wrap">
                          {session.session_type === 'therapy' && session.session_number && (
                            <span className="text-sm font-semibold">
                              Session {session.session_number}
                            </span>
                          )}
                          {session.session_type === 'chat' && (
                            <span className="text-sm font-semibold">
                              Chat Session
                            </span>
                          )}
                          {session.session_type && (
                            <span className={cn(
                              "text-xs px-2 py-1 rounded-full",
                              session.session_type === 'therapy'
                                ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                                : "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                            )}>
                              {session.session_type === 'therapy' ? 'Therapy' : 'Chat'}
                            </span>
                          )}
                          {session.phase && session.session_type === 'therapy' && (
                            <span className={cn(
                              "text-xs px-2 py-1 rounded-full border",
                              phaseColor
                            )}>
                              {phaseLabel}
                            </span>
                          )}
                          {session.status && (
                            <span className={cn(
                              "text-xs px-2 py-1 rounded-full",
                              session.status === 'complete' 
                                ? "bg-green-500/20 text-green-400"
                                : session.status === 'archived'
                                ? "bg-gray-500/20 text-gray-400"
                                : "bg-yellow-500/20 text-yellow-400"
                            )}>
                              {session.status}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground text-sm">
                          <Calendar size={14} />
                          <span>{session.timestamp}</span>
                        </div>
                      </div>
                    </div>

                    {/* Summary */}
                    <p className="text-sm text-foreground/80 line-clamp-2 mb-3">
                      {session.session_summary || session.sessionSummary}
                    </p>

                    {/* Stats */}
                    <div className="flex flex-wrap gap-2">
                      {session.key_insights && session.key_insights.length > 0 && (
                        <span className="text-xs bg-yellow-500/10 text-yellow-400 px-2 py-1 rounded">
                          {session.key_insights.length} Insights
                        </span>
                      )}
                      {session.identified_traumas && session.identified_traumas.length > 0 && (
                        <span className="text-xs bg-purple-500/10 text-purple-400 px-2 py-1 rounded">
                          {session.identified_traumas.length} Traumas
                        </span>
                      )}
                      {session.emotional_patterns && session.emotional_patterns.length > 0 && (
                        <span className="text-xs bg-pink-500/10 text-pink-400 px-2 py-1 rounded">
                          {session.emotional_patterns.length} Patterns
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

