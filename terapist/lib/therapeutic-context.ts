import { type ReceivedMessage } from '@livekit/components-react';

interface PastSession {
  id: string;
  timestamp: string;
  sessionSummary: string;
  keyInsights: string[];
  identifiedTraumas: Array<{
    type: string;
    description: string;
    severity: string;
  }>;
  emotionalPatterns: string[];
  recommendations: string[];
}

/**
 * Loads past session reports from localStorage
 */
export function loadPastSessions(): PastSession[] {
  try {
    const stored = localStorage.getItem('therapy_sessions');
    if (!stored) return [];
    return JSON.parse(stored);
  } catch (error) {
    console.error('Error loading past sessions:', error);
    return [];
  }
}

/**
 * Generates a therapeutic context summary from past sessions
 * This helps the AI provide continuity across sessions
 */
export function generateTherapeuticContext(pastSessions: PastSession[]): string {
  if (pastSessions.length === 0) {
    return "This is the client's first session. No previous session data available.";
  }

  const recentSessions = pastSessions.slice(0, 3); // Last 3 sessions
  const totalSessions = pastSessions.length;

  let context = `# Previous Session History (${totalSessions} total sessions)\n\n`;
  
  // Summary of recent sessions
  context += `## Recent Sessions Overview:\n\n`;
  recentSessions.forEach((session, index) => {
    context += `### Session ${index + 1} (${session.timestamp}):\n`;
    context += `**Summary:** ${session.sessionSummary.substring(0, 200)}...\n\n`;
    
    if (session.keyInsights.length > 0) {
      context += `**Key Insights:**\n`;
      session.keyInsights.slice(0, 3).forEach(insight => {
        context += `- ${insight}\n`;
      });
      context += '\n';
    }
    
    if (session.identifiedTraumas.length > 0) {
      context += `**Traumas Identified:**\n`;
      session.identifiedTraumas.forEach(trauma => {
        context += `- ${trauma.type} (${trauma.severity} severity)\n`;
      });
      context += '\n';
    }
    
    context += '---\n\n';
  });

  // Recurring themes across all sessions
  context += `## Recurring Themes:\n`;
  const allTraumas = pastSessions.flatMap(s => s.identifiedTraumas);
  const traumaTypes = [...new Set(allTraumas.map(t => t.type))];
  if (traumaTypes.length > 0) {
    context += `**Ongoing Traumas:** ${traumaTypes.join(', ')}\n\n`;
  }

  const allPatterns = pastSessions.flatMap(s => s.emotionalPatterns);
  const commonPatterns = getCommonPatterns(allPatterns);
  if (commonPatterns.length > 0) {
    context += `**Common Emotional Patterns:** ${commonPatterns.join(', ')}\n\n`;
  }

  // Previous recommendations
  const lastSession = recentSessions[0];
  if (lastSession.recommendations.length > 0) {
    context += `## Recommendations from Last Session:\n`;
    lastSession.recommendations.slice(0, 3).forEach(rec => {
      context += `- ${rec}\n`;
    });
    context += '\n';
  }

  context += `\n**Therapeutic Guidance:** Use this information to provide continuity. Reference previous discussions when relevant, track progress on past issues, and follow up on previous recommendations. However, let the conversation flow naturally - don't force references to past sessions.`;

  return context;
}

/**
 * Finds common patterns across sessions
 */
function getCommonPatterns(patterns: string[]): string[] {
  const keywords = [
    'anxiety',
    'depression',
    'perfectionism',
    'self-criticism',
    'avoidance',
    'overthinking',
    'trust issues',
    'emotional regulation',
    'boundaries'
  ];

  const found: string[] = [];
  const allText = patterns.join(' ').toLowerCase();

  keywords.forEach(keyword => {
    if (allText.includes(keyword)) {
      found.push(keyword);
    }
  });

  return found.slice(0, 5);
}

/**
 * Saves therapeutic context to session storage for the current session
 */
export function saveTherapeuticContext(context: string): void {
  try {
    sessionStorage.setItem('current_therapeutic_context', context);
  } catch (error) {
    console.error('Error saving therapeutic context:', error);
  }
}

/**
 * Loads therapeutic context for current session
 */
export function loadTherapeuticContext(): string | null {
  try {
    return sessionStorage.getItem('current_therapeutic_context');
  } catch (error) {
    console.error('Error loading therapeutic context:', error);
    return null;
  }
}

