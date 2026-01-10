import { type ReceivedMessage } from '@livekit/components-react';

interface ReportData {
  timestamp: string;
  sessionSummary: string;
  keyInsights: string[];
  identifiedTraumas: Array<{
    type: string;
    description: string;
    severity: 'Low' | 'Medium' | 'High';
  }>;
  emotionalPatterns: string[];
  recommendations: string[];
}

/**
 * Analyzes conversation transcript and generates a therapy session report
 */
export function generateReportFromTranscript(messages: ReceivedMessage[]): ReportData {
  // Filter out system messages and get user/agent conversation
  const conversation = messages
    .filter(msg => msg.message && msg.message.trim().length > 0)
    .map(msg => ({
      speaker: msg.from?.isLocal ? 'user' : 'agent',
      text: msg.message,
      timestamp: msg.timestamp
    }));

  if (conversation.length === 0) {
    return createEmptyReport();
  }

  // Build session summary
  const sessionSummary = generateSessionSummary(conversation);
  
  // Extract insights from conversation
  const keyInsights = extractKeyInsights(conversation);
  
  // Identify potential traumas mentioned
  const identifiedTraumas = identifyTraumas(conversation);
  
  // Detect emotional patterns
  const emotionalPatterns = detectEmotionalPatterns(conversation);
  
  // Generate recommendations
  const recommendations = generateRecommendations(conversation, identifiedTraumas, emotionalPatterns);

  return {
    timestamp: new Date().toLocaleString(),
    sessionSummary,
    keyInsights,
    identifiedTraumas,
    emotionalPatterns,
    recommendations
  };
}

function createEmptyReport(): ReportData {
  return {
    timestamp: new Date().toLocaleString(),
    sessionSummary: 'This was a brief session with limited conversation.',
    keyInsights: ['Session was too short to generate meaningful insights.'],
    identifiedTraumas: [],
    emotionalPatterns: ['Limited data available for pattern analysis.'],
    recommendations: [
      'Consider having a longer session for more comprehensive insights.',
      'Try to share more about what\'s on your mind in future sessions.'
    ]
  };
}

function generateSessionSummary(conversation: any[]): string {
  const userMessages = conversation.filter(c => c.speaker === 'user');
  const totalExchanges = Math.floor(conversation.length / 2);
  
  // Get topics discussed based on keywords
  const allText = conversation.map(c => c.text).join(' ').toLowerCase();
  const topics = detectTopics(allText);
  
  let summary = `This therapy session lasted approximately ${totalExchanges} exchanges. `;
  
  if (topics.length > 0) {
    summary += `The conversation centered around ${topics.join(', ')}. `;
  }
  
  summary += `Throughout the session, the participant shared their thoughts and feelings in an open and reflective manner. `;
  summary += `The dialogue explored both surface-level concerns and deeper emotional experiences.`;
  
  return summary;
}

function detectTopics(text: string): string[] {
  const topics: string[] = [];
  
  const topicKeywords = {
    'work and career stress': ['work', 'job', 'boss', 'career', 'colleagues', 'office', 'professional'],
    'relationships and family': ['relationship', 'partner', 'family', 'parents', 'mother', 'father', 'spouse', 'marriage'],
    'anxiety and worry': ['anxious', 'anxiety', 'worry', 'worried', 'nervous', 'stress', 'stressed'],
    'depression and sadness': ['sad', 'depressed', 'depression', 'hopeless', 'lonely', 'empty'],
    'self-esteem and identity': ['myself', 'self-esteem', 'confidence', 'identity', 'who i am', 'worthless'],
    'past trauma and memories': ['past', 'childhood', 'memory', 'memories', 'trauma', 'abuse', 'hurt'],
    'life transitions': ['change', 'transition', 'moving', 'new', 'different', 'starting'],
    'personal growth': ['better', 'improve', 'growth', 'develop', 'change', 'learn']
  };
  
  for (const [topic, keywords] of Object.entries(topicKeywords)) {
    if (keywords.some(keyword => text.includes(keyword))) {
      topics.push(topic);
    }
  }
  
  return topics.slice(0, 3); // Return top 3 topics
}

function extractKeyInsights(conversation: any[]): string[] {
  const insights: string[] = [];
  const allText = conversation.map(c => c.text).join(' ').toLowerCase();
  
  // Pattern: Repeated themes
  if (allText.match(/always|never|every time|constantly/gi)) {
    insights.push('Participant uses absolutist language, suggesting strongly held beliefs or patterns that feel unchangeable');
  }
  
  // Pattern: Self-criticism
  if (allText.match(/my fault|i should|i shouldn't|i'm bad|i'm terrible|i'm stupid/gi)) {
    insights.push('Notable self-critical thinking patterns that may impact self-esteem and emotional wellbeing');
  }
  
  // Pattern: Avoidance
  if (allText.match(/avoid|ignore|don't want to think about|try not to|stay away/gi)) {
    insights.push('Evidence of avoidance behaviors, possibly as a coping mechanism for uncomfortable emotions or situations');
  }
  
  // Pattern: Past affecting present
  if (allText.match(/childhood|growing up|when i was young|my parents|back then/gi)) {
    insights.push('Clear connections between past experiences and current emotional responses or behaviors');
  }
  
  // Pattern: Relationship struggles
  if (allText.match(/don't trust|scared of|afraid of getting hurt|push people away/gi)) {
    insights.push('Difficulties with trust and intimacy in relationships, likely stemming from past experiences');
  }
  
  // Pattern: Self-awareness
  if (allText.match(/i realize|i notice|i think maybe|perhaps|i wonder if/gi)) {
    insights.push('Strong self-awareness and willingness to examine thoughts and behaviors—a significant strength');
  }
  
  // Pattern: Emotional regulation
  if (allText.match(/can't control|overwhelming|too much|can't handle/gi)) {
    insights.push('Challenges with emotional regulation, particularly when emotions feel intense or overwhelming');
  }
  
  // Add general insight if few patterns detected
  if (insights.length < 3) {
    insights.push('Participant demonstrated courage in sharing personal experiences and emotions');
    insights.push('The conversation revealed areas of both struggle and resilience');
  }
  
  return insights.slice(0, 6);
}

function identifyTraumas(conversation: any[]): Array<{type: string; description: string; severity: 'Low' | 'Medium' | 'High'}> {
  const traumas: Array<{type: string; description: string; severity: 'Low' | 'Medium' | 'High'}> = [];
  const allText = conversation.map(c => c.text).join(' ').toLowerCase();
  
  // Childhood trauma indicators
  if (allText.match(/childhood|growing up|when i was young|as a child/gi) && 
      allText.match(/hurt|pain|scared|afraid|abuse|neglect|ignored/gi)) {
    traumas.push({
      type: 'Childhood emotional neglect or trauma',
      description: 'References to difficult childhood experiences that may have impacted emotional development and current coping strategies',
      severity: allText.match(/always|every day|constant/gi) ? 'High' : 'Medium'
    });
  }
  
  // Relationship trauma
  if (allText.match(/betrayed|cheated|lied|left me|abandoned|rejected/gi)) {
    traumas.push({
      type: 'Relationship betrayal or abandonment',
      description: 'Past relationship experiences involving breach of trust that continue to affect current relationship patterns',
      severity: allText.match(/can't trust|don't trust anyone|scared of relationships/gi) ? 'High' : 'Medium'
    });
  }
  
  // Loss and grief
  if (allText.match(/died|death|lost|passed away|grief/gi)) {
    traumas.push({
      type: 'Loss and grief',
      description: 'Experiences of significant loss that may still be affecting emotional wellbeing',
      severity: allText.match(/can't get over|still think about|miss them/gi) ? 'Medium' : 'Low'
    });
  }
  
  // Social trauma (bullying, rejection)
  if (allText.match(/bullied|bullying|made fun of|excluded|rejected|left out/gi)) {
    traumas.push({
      type: 'Social rejection or bullying',
      description: 'Past experiences of social rejection or bullying that created lasting impacts on self-perception and social confidence',
      severity: allText.match(/social situations|people|everyone/gi) ? 'Medium' : 'Low'
    });
  }
  
  return traumas;
}

function detectEmotionalPatterns(conversation: any[]): string[] {
  const patterns: string[] = [];
  const allText = conversation.map(c => c.text).join(' ').toLowerCase();
  
  if (allText.match(/anxious|anxiety|worry|worried|panic/gi)) {
    patterns.push('Heightened anxiety responses, particularly in anticipation of events or social situations');
  }
  
  if (allText.match(/shut down|numb|don't feel|can't feel/gi)) {
    patterns.push('Emotional numbing or shutdown as a protective response to overwhelming feelings');
  }
  
  if (allText.match(/angry|mad|frustrated|irritated/gi)) {
    patterns.push('Anger or frustration as a secondary emotion, possibly masking vulnerability or hurt');
  }
  
  if (allText.match(/overthink|can't stop thinking|ruminate|replay/gi)) {
    patterns.push('Tendency toward rumination and overthinking, particularly about past events or future possibilities');
  }
  
  if (allText.match(/cry|tears|sad|down|blue/gi)) {
    patterns.push('Periods of sadness or tearfulness that may indicate underlying grief or unprocessed emotions');
  }
  
  if (allText.match(/perfection|perfect|good enough|not enough/gi)) {
    patterns.push('Perfectionist tendencies that may be driven by fear of judgment or feelings of inadequacy');
  }
  
  if (patterns.length === 0) {
    patterns.push('Varied emotional responses appropriate to the topics discussed');
    patterns.push('Ability to identify and articulate emotions, demonstrating emotional awareness');
  }
  
  return patterns.slice(0, 6);
}

function generateRecommendations(
  conversation: any[], 
  traumas: any[], 
  patterns: string[]
): string[] {
  const recommendations: string[] = [];
  const allText = conversation.map(c => c.text).join(' ').toLowerCase();
  
  // Always include professional support
  recommendations.push(
    'Consider working with a licensed therapist or counselor who can provide personalized, professional support for your journey'
  );
  
  // Based on anxiety patterns
  if (allText.match(/anxious|anxiety|worry/gi)) {
    recommendations.push(
      'Practice grounding techniques when anxiety arises: the 5-4-3-2-1 method (name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste)'
    );
    recommendations.push(
      'Consider mindfulness meditation apps like Headspace or Calm to build daily anxiety management skills'
    );
  }
  
  // Based on self-criticism
  if (allText.match(/my fault|should have|shouldn't have/gi)) {
    recommendations.push(
      'Practice self-compassion: speak to yourself as you would to a good friend facing the same challenges'
    );
    recommendations.push(
      'Journal about your inner critic: when does it appear? What does it say? Where did these messages originate?'
    );
  }
  
  // Based on relationship issues
  if (allText.match(/trust|relationship|partner/gi) && traumas.length > 0) {
    recommendations.push(
      'Explore attachment theory to understand how past experiences shape current relationship patterns'
    );
    recommendations.push(
      'Practice setting small, healthy boundaries in low-stakes situations to build confidence'
    );
  }
  
  // Based on trauma
  if (traumas.length > 0) {
    recommendations.push(
      'Consider trauma-focused therapy approaches like EMDR, CBT, or somatic experiencing with a qualified professional'
    );
    recommendations.push(
      'Create a self-care plan for difficult days: list of activities, people to call, and coping strategies that help'
    );
  }
  
  // General recommendations
  recommendations.push(
    'Continue this self-exploration journey: regular therapy sessions can deepen insights and support lasting change'
  );
  
  recommendations.push(
    'Be patient and gentle with yourself: healing is not linear, and setbacks are part of the process'
  );
  
  return recommendations.slice(0, 8);
}

