export type SessionReport = {
  id?: string;
  timestamp: string;
  session_summary: string;
  key_insights: string[];
  identified_traumas: Array<{
    type: string;
    description: string;
    severity: 'Low' | 'Medium' | 'High';
  }>;
  emotional_patterns: string[];
  recommendations: string[];
  session_number?: number;
  phase?: 'intake' | 'skill_building' | 'deep_dive' | 'transition';
  status?: 'active' | 'complete' | 'archived';
  session_type?: 'therapy' | 'chat';
};

