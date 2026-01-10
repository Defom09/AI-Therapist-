import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

interface Message {
  speaker: string;
  text: string;
  timestamp: number;
}

export async function POST(req: NextRequest) {
  try {
    if (!OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'OpenRouter API key not configured' },
        { status: 500 }
      );
    }

    const { messages, therapeuticContext, sessionType = 'therapy', pendingSessionId } = await req.json();

    if (!messages || messages.length === 0) {
      return NextResponse.json(
        { error: 'No conversation data provided' },
        { status: 400 }
      );
    }

    // Format conversation for AI analysis
    const conversationText = messages
      .map((msg: Message) => `${msg.speaker.toUpperCase()}: ${msg.text}`)
      .join('\n\n');

    // Get session goals based on phase (for therapy sessions)
    let sessionGoals = '';
    let phaseInfo = '';
    
    if (sessionType === 'therapy') {
      // Determine phase goals based on session number
      try {
        const pastSessionsResponse = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/therapy_sessions?select=session_number,phase&order=created_at.desc&user_id=eq.default_user&session_type=eq.therapy&limit=1`,
          {
            headers: {
              'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
              'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''}`,
            },
          }
        );
        
        if (pastSessionsResponse.ok) {
          const pastSessions = await pastSessionsResponse.json();
          const nextSessionNumber = pastSessions.length > 0 ? (pastSessions[0].session_number || pastSessions.length) + 1 : 1;
          
          let phase = 'intake';
          if (nextSessionNumber <= 2) {
            phase = 'intake';
            phaseInfo = 'Phase: Intake & Goal Setting';
            sessionGoals = `Session Goals:
- Gather comprehensive client history and background
- Identify core traumas and patterns
- Establish clinical goals and objectives
- Understand key relationship dynamics
- Identify triggers and current coping mechanisms
- Build rapport and create safe therapeutic space`;
          } else if (nextSessionNumber <= 5) {
            phase = 'skill_building';
            phaseInfo = 'Phase: Skill Building';
            sessionGoals = `Session Goals:
- Apply knowledge from intake to current situations
- Build personalized coping skills
- Address specific triggers identified
- Practice techniques in real-world context
- Reinforce positive patterns`;
          } else if (nextSessionNumber <= 7) {
            phase = 'deep_dive';
            phaseInfo = 'Phase: Deep Dive & Processing';
            sessionGoals = `Session Goals:
- Connect patterns across sessions
- Identify recurring themes and triggers
- Explore underlying issues and connections
- Facilitate deep emotional processing
- Gain insight into root causes`;
          } else {
            phase = 'transition';
            phaseInfo = 'Phase: Transition & Discharge';
            sessionGoals = `Session Goals:
- Measure and acknowledge progress
- Consolidate learned skills
- Plan for relapse prevention
- Prepare for independence
- Celebrate growth and resilience`;
          }
        }
      } catch (error) {
        console.error('Error determining phase goals:', error);
      }
    } else {
      // Chat session - no specific goals
      phaseInfo = 'Session Type: Casual Chat';
      sessionGoals = `Session Goals:
- Have a natural, supportive conversation
- Provide emotional support and active listening
- No structured therapeutic goals`;
    }

    const systemPrompt = `You are an expert psychotherapist analyzing a ${sessionType} session transcript. Your task is to provide a comprehensive, insightful analysis of the conversation AND determine if the session goals were met.

${phaseInfo ? `\n## CURRENT SESSION CONTEXT:\n${phaseInfo}\n${sessionGoals}\n` : ''}

${therapeuticContext ? `\n## CLIENT HISTORY AND CONTEXT:\n${therapeuticContext}\n\nIMPORTANT: Use this history to:
- Provide continuity with previous sessions
- Track progress on ongoing issues
- Note improvements or regressions
- Reference past traumas and patterns
- Build on previous insights rather than repeating them
- Acknowledge growth and changes since last sessions
\n---\n` : ''}

Analyze the conversation carefully and provide a detailed report in the following JSON format:

{
  "session_summary": "A thoughtful 2-3 paragraph summary of the session. Include: main themes discussed, the emotional journey of the conversation, what the client explored, and the overall tone and progress of the session.",
  
  "key_insights": [
    "Specific insight 1 - be personal and detailed, not generic",
    "Specific insight 2 - reference actual things said",
    "Specific insight 3 - explain patterns you noticed",
    "Specific insight 4 - connect past and present",
    "Specific insight 5 - note strengths or growth areas",
    "Specific insight 6 - additional observation if relevant"
  ],
  
  "identified_traumas": [
    {
      "type": "Type of trauma (e.g., 'Childhood emotional neglect', 'Relationship betrayal', 'Loss and grief', 'Social rejection')",
      "description": "Detailed description of what came up in the conversation and how it appears to be affecting the person currently",
      "severity": "Low, Medium, or High - based on how much it seems to impact their current life and functioning"
    }
  ],
  
  "emotional_patterns": [
    "Specific pattern 1 - describe the emotional response or coping mechanism",
    "Specific pattern 2 - explain when/how it appears",
    "Specific pattern 3 - note triggers or contexts",
    "Specific pattern 4 - describe any avoidance or defense mechanisms",
    "Specific pattern 5 - additional patterns observed"
  ],
  
  "recommendations": [
    "Specific recommendation 1 - actionable and personalized",
    "Specific recommendation 2 - based on what was discussed",
    "Specific recommendation 3 - include resources or techniques",
    "Specific recommendation 4 - consider their specific situation",
    "Specific recommendation 5 - professional support if needed",
    "Specific recommendation 6 - self-care practices",
    "Specific recommendation 7 - areas for future exploration",
    "Specific recommendation 8 - encourage continued growth"
  ],
  
  "session_status": "done" or "pending",
  "status_reason": "Brief explanation (1-2 sentences) of why the status is 'done' (goals met) or 'pending' (goals not fully met, needs follow-up)"
}

CRITICAL: Session Status Determination
Based on the session goals above and what actually happened in the conversation, determine if the session goals were met:

- **"done"**: Session goals were achieved. The conversation meaningfully addressed the goals, client made progress, or goals were appropriately met for this session type.
- **"pending"**: Session goals were NOT fully met. The conversation was cut short, goals were not addressed, client needs more time on these goals, or follow-up is needed.

For chat sessions, "done" is typically appropriate unless the conversation was clearly incomplete or the client expressed needing more support.

IMPORTANT GUIDELINES:
- Be specific and personal - reference actual content from the conversation
- If no clear traumas were discussed, use an empty array: []
- Base everything on what was ACTUALLY said, not assumptions
- Be compassionate and non-judgmental in your language
- Provide actionable, helpful insights
- If the session was brief, acknowledge that in your summary
- Focus on strengths as well as challenges
- Use professional but warm, accessible language
- Be honest about whether goals were met - "pending" is not a failure, it means more work is needed

Return ONLY the JSON object, no additional text.`;

    const userPrompt = `Please analyze this therapy session transcript and provide a comprehensive report:

${conversationText}

Remember to:
1. Be specific and reference actual content from the conversation
2. Identify patterns and connections
3. Note both challenges and strengths
4. Provide personalized, actionable recommendations
5. Be compassionate and professional
6. Return only the JSON object as specified`;

    // Call OpenRouter API
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
        'X-Title': 'AI Therapy Assistant',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-lite-preview-09-2025',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: userPrompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('OpenRouter API error:', errorData);
      return NextResponse.json(
        { error: 'Failed to generate report from AI' },
        { status: response.status }
      );
    }

    const data = await response.json();
    const aiResponse = data.choices[0]?.message?.content;

    if (!aiResponse) {
      return NextResponse.json(
        { error: 'No response from AI' },
        { status: 500 }
      );
    }

    // Extract JSON from response (in case AI adds extra text)
    let reportData;
    try {
      // Try to find JSON in the response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        reportData = JSON.parse(jsonMatch[0]);
      } else {
        reportData = JSON.parse(aiResponse);
      }
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
      console.error('AI Response:', aiResponse);
      return NextResponse.json(
        { error: 'Failed to parse AI response', details: aiResponse },
        { status: 500 }
      );
    }

    // Add timestamp
    reportData.timestamp = new Date().toLocaleString();

    // Determine status from AI analysis (default to 'done' if not provided)
    const aiStatus = reportData.session_status || 'done';
    const statusReason = reportData.status_reason || '';
    
    // Map AI status to database status
    // 'done' -> 'complete' (goals met, session finished)
    // 'pending' -> 'pending' (goals not met, needs follow-up)
    const dbStatus = aiStatus === 'pending' ? 'pending' : 'complete';

    // Get session number and phase from pending session if exists, otherwise calculate
    let sessionNumber: number | null = null;
    let phase: string | null = null;
    
    if (pendingSessionId) {
      // Try to get session info from pending session
      try {
        const pendingSessionResponse = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/therapy_sessions?id=eq.${pendingSessionId}&select=session_number,phase&limit=1`,
          {
            headers: {
              'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
              'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''}`,
            },
          }
        );
        
        if (pendingSessionResponse.ok) {
          const pendingSessions = await pendingSessionResponse.json();
          if (pendingSessions && pendingSessions.length > 0) {
            sessionNumber = pendingSessions[0].session_number;
            phase = pendingSessions[0].phase;
          }
        }
      } catch (error) {
        console.error('Error getting pending session info:', error);
      }
    }
    
    // If we don't have session number/phase from pending session, calculate it
    if (!sessionNumber && sessionType === 'therapy') {
      try {
        // Load past THERAPY sessions to count (exclude chat sessions and pending)
        const pastSessionsResponse = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/therapy_sessions?select=id&order=created_at.desc&user_id=eq.default_user&session_type=eq.therapy&status=neq.pending`,
          {
            headers: {
              'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
              'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''}`,
            },
          }
        );
        
        let calculatedSessionNumber = 1;
        
        if (pastSessionsResponse.ok) {
          const pastSessions = await pastSessionsResponse.json();
          calculatedSessionNumber = pastSessions.length + 1;
        }
        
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
      } catch (error) {
        console.error('Error calculating session number:', error);
        // Default values if error occurs
        sessionNumber = 1;
        phase = 'intake';
      }
    }

    // Save to Supabase database (update pending session if exists, otherwise create new)
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      
      if (supabaseUrl && supabaseKey) {
        // Check if we have a pending session ID to update
        let shouldUpdate = false;
        
        if (pendingSessionId) {
          // Verify the pending session exists
          const verifyResponse = await fetch(
            `${supabaseUrl}/rest/v1/therapy_sessions?id=eq.${pendingSessionId}&select=id,status&limit=1`,
            {
              headers: {
                'apikey': supabaseKey,
                'Authorization': `Bearer ${supabaseKey}`,
              },
            }
          );
          
          if (verifyResponse.ok) {
            const sessions = await verifyResponse.json();
            if (sessions && sessions.length > 0 && sessions[0].status === 'pending') {
              shouldUpdate = true;
            }
          }
        }

        if (shouldUpdate) {
          // Update existing pending session
          const updateResponse = await fetch(`${supabaseUrl}/rest/v1/therapy_sessions?id=eq.${pendingSessionId}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
              'Prefer': 'return=minimal',
            },
            body: JSON.stringify({
              timestamp: reportData.timestamp,
              session_summary: reportData.session_summary,
              key_insights: reportData.key_insights,
              identified_traumas: reportData.identified_traumas,
              emotional_patterns: reportData.emotional_patterns,
              recommendations: reportData.recommendations,
              session_number: sessionNumber ?? undefined,
              phase: phase ?? undefined,
              status: dbStatus, // Use AI-determined status
              session_type: sessionType || 'therapy',
            }),
          });

          if (updateResponse.ok) {
            console.log(`Session report updated in Supabase with status: ${dbStatus}`);
            if (statusReason) {
              console.log(`Status reason: ${statusReason}`);
            }
          } else {
            console.error('Failed to update session in Supabase:', await updateResponse.text());
          }
        } else {
          // Create new session entry
          const createResponse = await fetch(`${supabaseUrl}/rest/v1/therapy_sessions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
              'Prefer': 'return=minimal',
            },
            body: JSON.stringify({
              timestamp: reportData.timestamp,
              session_summary: reportData.session_summary,
              key_insights: reportData.key_insights,
              identified_traumas: reportData.identified_traumas,
              emotional_patterns: reportData.emotional_patterns,
              recommendations: reportData.recommendations,
              session_number: sessionNumber ?? undefined,
              phase: phase ?? undefined,
              status: dbStatus, // Use AI-determined status
              session_type: sessionType || 'therapy',
              user_id: 'default_user',
              created_at: new Date().toISOString(),
            }),
          });

          if (createResponse.ok) {
            console.log(`Session report saved to Supabase with status: ${dbStatus}`);
            if (statusReason) {
              console.log(`Status reason: ${statusReason}`);
            }
          } else {
            console.error('Failed to save to Supabase:', await createResponse.text());
          }
        }
      } else {
        console.warn('Supabase credentials not configured, skipping database save');
      }
    } catch (error) {
      console.error('Error saving to Supabase:', error);
      // Don't fail the request if Supabase save fails
    }

    // Add status to response
    reportData.status = dbStatus;
    reportData.status_reason = statusReason;

    return NextResponse.json(reportData);
  } catch (error) {
    console.error('Error generating report:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

