import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

/**
 * Creates a pending session entry in Supabase before the session starts.
 * This allows the backend to detect the session type.
 */
export async function POST(req: NextRequest) {
  try {
    const { sessionType = 'therapy' } = await req.json();

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: 'Supabase credentials not configured' },
        { status: 500 }
      );
    }

    // Calculate session number and phase (only for therapy sessions)
    let sessionNumber: number | null = null;
    let phase: string | null = null;
    
    if (sessionType === 'therapy') {
      try {
        // Load past THERAPY sessions to count (exclude chat sessions)
        const pastSessionsResponse = await fetch(`${supabaseUrl}/rest/v1/therapy_sessions?select=id&order=created_at.desc&user_id=eq.default_user&session_type=eq.therapy`, {
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
          },
        });
        
        if (pastSessionsResponse.ok) {
          const pastSessions = await pastSessionsResponse.json();
          // Filter out pending sessions when counting
          const completedSessions = pastSessions.filter((s: any) => s.status !== 'pending');
          const calculatedSessionNumber = completedSessions.length + 1;
          sessionNumber = calculatedSessionNumber;
          
          // Determine phase based on session number
          if (calculatedSessionNumber <= 2) {
            phase = 'intake';
          } else if (calculatedSessionNumber <= 5) {
            phase = 'skill_building';
          } else if (calculatedSessionNumber <= 7) {
            phase = 'deep_dive';
          } else {
            phase = 'transition';
          }
        } else {
          // No past sessions, this is session 1
          sessionNumber = 1;
          phase = 'intake';
        }
      } catch (error) {
        console.error('Error calculating session number:', error);
        // Continue without session number/phase if error occurs
      }
    }

    // Create pending session entry
    const response = await fetch(`${supabaseUrl}/rest/v1/therapy_sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=representation',
      },
      body: JSON.stringify({
        timestamp: new Date().toLocaleString(),
        session_summary: 'Session in progress...',
        key_insights: [],
        identified_traumas: [],
        emotional_patterns: [],
        recommendations: [],
        session_number: sessionNumber,
        phase: phase,
        status: 'pending', // Pending until AI determines if goals were met
        session_type: sessionType,
        user_id: 'default_user',
        created_at: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Failed to create pending session:', errorText);
      return NextResponse.json(
        { error: 'Failed to create pending session', details: errorText },
        { status: response.status }
      );
    }

    const pendingSession = await response.json();
    
    return NextResponse.json({
      success: true,
      sessionId: pendingSession[0]?.id || pendingSession.id,
      sessionNumber: sessionNumber ?? null,
      phase: phase ?? null,
    });
  } catch (error) {
    console.error('Error creating pending session:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

