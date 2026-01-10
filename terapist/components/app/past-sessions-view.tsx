'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, FileText, Calendar, Download, ChartLineUp, Funnel } from '@phosphor-icons/react';
import { Button } from '@/components/livekit/button';
import { SessionReport as SessionReportComponent } from '@/components/app/session-report';
import { ScrollArea } from '@/components/livekit/scroll-area/scroll-area';
import { ProgressTimeline } from './progress-timeline';
import { SessionReport } from '@/types/session-report';
import { loadPastSessions } from '@/lib/therapeutic-context';
import { cn } from '@/lib/utils';

type ViewMode = 'list' | 'timeline';
type PhaseFilter = 'all' | 'intake' | 'skill_building' | 'deep_dive' | 'transition';
type StatusFilter = 'all' | 'active' | 'complete' | 'archived';
type SessionTypeFilter = 'all' | 'therapy' | 'chat';

interface PastSessionsViewProps {
  onBack: () => void;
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

export const PastSessionsView = ({ onBack, ref }: React.ComponentProps<'div'> & PastSessionsViewProps) => {
  const [sessions, setSessions] = useState<SessionReport[]>([]);
  const [selectedSession, setSelectedSession] = useState<SessionReport | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionTypeFilter>('all');

  useEffect(() => {
    // Load sessions from localStorage
    const loadedSessions = loadPastSessions();
    // Convert to SessionReport format
    const convertedSessions: SessionReport[] = loadedSessions.map((s: any) => ({
      id: s.id,
      timestamp: s.timestamp,
      session_summary: s.sessionSummary,
      key_insights: s.keyInsights || [],
      identified_traumas: s.identifiedTraumas || [],
      emotional_patterns: s.emotionalPatterns || [],
      recommendations: s.recommendations || [],
      session_number: s.sessionNumber || s.session_number,
      phase: s.phase,
      status: s.status || 'complete',
      session_type: s.session_type || s.sessionType || 'therapy',
    }));
    setSessions(convertedSessions);
  }, []);

  const handleViewSession = (session: SessionReport) => {
    // Convert SessionReport to SessionReportData format
    const reportData = {
      timestamp: session.timestamp,
      sessionSummary: session.session_summary,
      keyInsights: session.key_insights || [],
      identifiedTraumas: session.identified_traumas || [],
      emotionalPatterns: session.emotional_patterns || [],
      recommendations: session.recommendations || [],
      sessionNumber: session.session_number,
      phase: session.phase,
      status: session.status,
    };
    setSelectedSession(reportData as any);
    setReportOpen(true);
  };

  // Filter sessions
  const filteredSessions = sessions.filter(session => {
    if (phaseFilter !== 'all' && session.phase !== phaseFilter) return false;
    if (statusFilter !== 'all' && session.status !== statusFilter) return false;
    if (sessionTypeFilter !== 'all' && session.session_type !== sessionTypeFilter) return false;
    return true;
  });

  return (
    <div ref={ref} className="flex h-full w-full flex-col">
      <div className="bg-background flex flex-col items-center justify-start p-8">
        {/* Header */}
        <div className="w-full max-w-4xl mb-8">
          <Button
            variant="ghost"
            onClick={onBack}
            className="mb-6 flex items-center gap-2"
          >
            <ArrowLeft size={20} />
            Back to Home
          </Button>

          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-foreground text-3xl font-semibold mb-2">
                Past Sessions
              </h1>
              <p className="text-muted-foreground">
                Review your previous therapy session reports
              </p>
            </div>

            {/* View Mode Toggle */}
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'list' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <FileText size={16} className="mr-2" />
                List
              </Button>
              <Button
                variant={viewMode === 'timeline' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setViewMode('timeline')}
              >
                <ChartLineUp size={16} className="mr-2" />
                Timeline
              </Button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-3 mb-6">
            <div className="flex items-center gap-2">
              <Funnel size={16} className="text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Phase:</span>
              <select
                value={phaseFilter}
                onChange={(e) => setPhaseFilter(e.target.value as PhaseFilter)}
                className="bg-background border border-white/10 rounded px-3 py-1 text-sm"
              >
                <option value="all">All</option>
                <option value="intake">Intake</option>
                <option value="skill_building">Skill Building</option>
                <option value="deep_dive">Deep Dive</option>
                <option value="transition">Transition</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="bg-background border border-white/10 rounded px-3 py-1 text-sm"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="complete">Complete</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
        </div>

        {/* Sessions List or ChartLineUp */}
        <ScrollArea className="w-full max-w-4xl h-[calc(100vh-300px)]">
          {filteredSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <FileText size={64} className="text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-foreground text-xl font-medium mb-2">
                No Sessions Found
              </h3>
              <p className="text-muted-foreground max-w-md">
                {sessions.length === 0
                  ? "Your session reports will appear here after you complete a therapy session."
                  : "No sessions match the current filters."}
              </p>
            </div>
          ) : viewMode === 'timeline' ? (
            <ProgressTimeline
              sessions={filteredSessions}
              onSessionClick={handleViewSession}
            />
          ) : (
            <div className="space-y-4 pb-8">
              {filteredSessions.map((session) => {
                const phase = session.phase || 'intake';
                const phaseColor = PHASE_COLORS[phase] || PHASE_COLORS.intake;
                const phaseLabel = PHASE_LABELS[phase] || 'Intake';

                return (
                  <motion.div
                    key={session.id || session.timestamp}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-white/10 rounded-xl p-6 bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-blue-500/10 p-2 mt-1">
                          <FileText size={24} className="text-blue-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            {session.session_type === 'therapy' && session.session_number && (
                              <h3 className="text-foreground text-lg font-medium">
                                Session {session.session_number}
                              </h3>
                            )}
                            {session.session_type === 'chat' && (
                              <h3 className="text-foreground text-lg font-medium">
                                Chat Session
                              </h3>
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
                              <span className={cn("text-xs px-2 py-1 rounded-full border", phaseColor)}>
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
                            <Calendar size={16} />
                            <span>{session.timestamp}</span>
                          </div>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewSession(session)}
                      >
                        View Report
                      </Button>
                    </div>

                    <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                      {session.session_summary}
                    </p>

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
                  </motion.div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Session Report Modal */}
      <SessionReportComponent
        reportData={selectedSession as any}
        isOpen={reportOpen}
        onClose={() => {
          setReportOpen(false);
          setSelectedSession(null);
        }}
      />
    </div>
  );
};
