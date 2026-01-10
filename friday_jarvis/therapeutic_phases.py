"""
Therapeutic Session Phase System

Defines structured phases of therapy and tracks session progression.
"""

from enum import Enum
from typing import Dict, List, Optional
from datetime import datetime
import json
import os
from supabase_storage import get_supabase_client, load_past_sessions_from_supabase


class SessionPhase(Enum):
    """Therapeutic session phases"""
    INTAKE = "intake"  # Sessions 1-2: Goal setting, knowledge base population
    SKILL_BUILDING = "skill_building"  # Sessions 3-5: Personalized interventions
    DEEP_DIVE = "deep_dive"  # Sessions 6-7: Pattern recognition, processing
    TRANSITION = "transition"  # Sessions 8+: Discharge preparation, growth tracking


class SessionStatus(Enum):
    """Session completion status"""
    ACTIVE = "active"  # Currently in progress
    COMPLETE = "complete"  # Finished, report generated
    ARCHIVED = "archived"  # Old, completed sessions


def get_session_phase(session_number: int) -> SessionPhase:
    """
    Determine which phase a session is in based on session number.
    
    Phase 1: Intake & Goal Setting (Sessions 1–2)
    Phase 2: Skill Building (Sessions 3–5)
    Phase 3: Deep Dive & Processing (Sessions 6–7)
    Phase 4: Transition & Discharge (Session 8+)
    """
    if session_number <= 2:
        return SessionPhase.INTAKE
    elif session_number <= 5:
        return SessionPhase.SKILL_BUILDING
    elif session_number <= 7:
        return SessionPhase.DEEP_DIVE
    else:
        return SessionPhase.TRANSITION


def get_phase_goals(phase: SessionPhase) -> Dict:
    """Get goals and approach for each phase"""
    goals = {
        SessionPhase.INTAKE: {
            "goal": "Populate the Knowledge Base with high-quality, structured data",
            "focus": [
                "Family history and background",
                "Core trauma identification",
                "Clinical goals and objectives",
                "Key relationship dynamics",
                "Triggers and patterns",
                "Current coping mechanisms"
            ],
            "approach": "Conduct structured intake, ask specific questions to extract entities",
            "output": "Create vector embedding of client's history"
        },
        SessionPhase.SKILL_BUILDING: {
            "goal": "Personalize interventions based on the baseline",
            "focus": [
                "Apply knowledge from intake to current situations",
                "Build coping skills",
                "Address specific triggers identified",
                "Practice techniques in context"
            ],
            "approach": "Reference intake data, tailor strategies to specific triggers",
            "output": "Personalized skill-building exercises"
        },
        SessionPhase.DEEP_DIVE: {
            "goal": "Connect dots across sessions, identify patterns",
            "focus": [
                "Pattern recognition across sessions",
                "Recurring themes and triggers",
                "Underlying issues and connections",
                "Deep emotional processing"
            ],
            "approach": "Perform similarity search across all sessions, identify patterns",
            "output": "Pattern analysis and connections"
        },
        SessionPhase.TRANSITION: {
            "goal": "Quantify growth and prepare for independence",
            "focus": [
                "Progress measurement",
                "Skill consolidation",
                "Relapse prevention",
                "Future planning"
            ],
            "approach": "Comparative analysis between early and recent sessions",
            "output": "Progress report and discharge planning"
        }
    }
    return goals.get(phase, {})


def extract_knowledge_base_entities(session_data: Dict) -> Dict:
    """
    Extract structured entities from session for knowledge base.
    
    Entities to extract:
    - Family history
    - Core traumas
    - Clinical goals
    - Key relationships
    - Triggers
    - Coping mechanisms
    - Patterns
    """
    entities = {
        "family_history": [],
        "core_traumas": [],
        "clinical_goals": [],
        "key_relationships": [],
        "triggers": [],
        "coping_mechanisms": [],
        "patterns": []
    }
    
    # Extract from session summary and insights
    summary = session_data.get("sessionSummary", session_data.get("session_summary", ""))
    insights = session_data.get("keyInsights", session_data.get("key_insights", []))
    traumas = session_data.get("identifiedTraumas", session_data.get("identified_traumas", []))
    patterns = session_data.get("emotionalPatterns", session_data.get("emotional_patterns", []))
    
    # Extract traumas
    for trauma in traumas:
        entities["core_traumas"].append({
            "type": trauma.get("type"),
            "description": trauma.get("description"),
            "severity": trauma.get("severity")
        })
    
    # Extract patterns
    entities["patterns"] = patterns
    
    # Extract from insights (would need NLP for full extraction, but basic version)
    text = summary + " " + " ".join(insights)
    text_lower = text.lower()
    
    # Basic keyword extraction (could be enhanced with NLP)
    if any(word in text_lower for word in ["family", "parent", "sibling", "childhood"]):
        entities["family_history"].append("Mentioned in session")
    
    if any(word in text_lower for word in ["goal", "want to", "hope to", "objective"]):
        entities["clinical_goals"].append("Goals discussed in session")
    
    return entities


def search_patterns_across_sessions(query: str, sessions: List[Dict]) -> List[Dict]:
    """
    Search for patterns across all sessions using similarity matching.
    
    Args:
        query: Search term or pattern to find
        sessions: List of past session reports
    
    Returns:
        List of sessions matching the pattern, with relevance scores
    """
    query_lower = query.lower()
    matches = []
    
    for session in sessions:
        relevance_score = 0
        
        # Search in summary
        summary = session.get("sessionSummary", session.get("session_summary", "")).lower()
        if query_lower in summary:
            relevance_score += 3
        
        # Search in insights
        insights = session.get("keyInsights", session.get("key_insights", []))
        for insight in insights:
            if query_lower in insight.lower():
                relevance_score += 2
        
        # Search in patterns
        patterns = session.get("emotionalPatterns", session.get("emotional_patterns", []))
        for pattern in patterns:
            if query_lower in pattern.lower():
                relevance_score += 2
        
        # Search in traumas
        traumas = session.get("identifiedTraumas", session.get("identified_traumas", []))
        for trauma in traumas:
            trauma_text = (trauma.get("type", "") + " " + trauma.get("description", "")).lower()
            if query_lower in trauma_text:
                relevance_score += 2
        
        if relevance_score > 0:
            matches.append({
                "session": session,
                "relevance_score": relevance_score,
                "timestamp": session.get("timestamp")
            })
    
    # Sort by relevance
    matches.sort(key=lambda x: x["relevance_score"], reverse=True)
    return matches


def find_recurring_themes(sessions: List[Dict]) -> List[Dict]:
    """
    Find recurring themes across sessions.
    
    Returns themes that appear in multiple sessions.
    """
    theme_counts = {}
    
    # Collect all patterns, traumas, and key topics
    for session in sessions:
        # Traumas
        traumas = session.get("identifiedTraumas", session.get("identified_traumas", []))
        for trauma in traumas:
            theme = trauma.get("type", "")
            if theme:
                theme_counts[theme] = theme_counts.get(theme, 0) + 1
        
        # Patterns
        patterns = session.get("emotionalPatterns", session.get("emotional_patterns", []))
        for pattern in patterns:
            # Extract key words from pattern
            keywords = ["anxiety", "depression", "perfectionism", "self-criticism", 
                       "avoidance", "trust", "boundaries", "anger", "sadness"]
            for keyword in keywords:
                if keyword in pattern.lower():
                    theme_counts[keyword] = theme_counts.get(keyword, 0) + 1
    
    # Return themes that appear in 2+ sessions
    recurring = [
        {"theme": theme, "frequency": count, "sessions": count}
        for theme, count in theme_counts.items()
        if count >= 2
    ]
    
    recurring.sort(key=lambda x: x["frequency"], reverse=True)
    return recurring


def compare_sessions(session_early: Dict, session_recent: Dict) -> Dict:
    """
    Compare an early session with a recent session to show progress.
    
    Used in Phase 4 (Transition) to quantify growth.
    """
    comparison = {
        "early_session": {
            "timestamp": session_early.get("timestamp"),
            "trauma_count": len(session_early.get("identifiedTraumas", session_early.get("identified_traumas", []))),
            "trauma_severities": [t.get("severity") for t in session_early.get("identifiedTraumas", session_early.get("identified_traumas", []))],
            "pattern_count": len(session_early.get("emotionalPatterns", session_early.get("emotional_patterns", []))),
        },
        "recent_session": {
            "timestamp": session_recent.get("timestamp"),
            "trauma_count": len(session_recent.get("identifiedTraumas", session_recent.get("identified_traumas", []))),
            "trauma_severities": [t.get("severity") for t in session_recent.get("identifiedTraumas", session_recent.get("identified_traumas", []))],
            "pattern_count": len(session_recent.get("emotional_patterns", session_recent.get("emotional_patterns", []))),
        },
        "progress": {}
    }
    
    # Calculate progress metrics
    early_trauma_count = comparison["early_session"]["trauma_count"]
    recent_trauma_count = comparison["recent_session"]["trauma_count"]
    
    comparison["progress"] = {
        "trauma_count_change": recent_trauma_count - early_trauma_count,
        "trauma_severity_improvement": _calculate_severity_improvement(
            comparison["early_session"]["trauma_severities"],
            comparison["recent_session"]["trauma_severities"]
        ),
        "pattern_count_change": comparison["recent_session"]["pattern_count"] - comparison["early_session"]["pattern_count"]
    }
    
    return comparison


def _calculate_severity_improvement(early_severities: List[str], recent_severities: List[str]) -> str:
    """Calculate if trauma severities have improved"""
    severity_map = {"Low": 1, "Medium": 2, "High": 3}
    
    early_avg = sum(severity_map.get(s, 2) for s in early_severities) / len(early_severities) if early_severities else 2
    recent_avg = sum(severity_map.get(s, 2) for s in recent_severities) / len(recent_severities) if recent_severities else 2
    
    if recent_avg < early_avg:
        return "Improved"
    elif recent_avg == early_avg:
        return "Stable"
    else:
        return "Needs attention"


def get_session_number(user_id: str = "default_user") -> int:
    """Get the next session number for a user"""
    try:
        from supabase_storage import load_past_sessions_from_supabase
        sessions = load_past_sessions_from_supabase(user_id, limit=100)  # Get all sessions
    except:
        # Fallback to file-based loading
        from tools import load_past_sessions_from_file
        sessions = load_past_sessions_from_file()
    return len(sessions) + 1


def get_session_phase_instructions(session_number: int) -> str:
    """Get AI instructions for the current phase"""
    phase = get_session_phase(session_number)
    goals = get_phase_goals(phase)
    
    instructions = f"""
# Session Phase: {phase.value.upper()} (Session {session_number})

## Phase Goal:
{goals.get("goal", "")}

## Your Approach:
{goals.get("approach", "")}

## Focus Areas:
"""
    for focus in goals.get("focus", []):
        instructions += f"- {focus}\n"
    
    if phase == SessionPhase.INTAKE:
        instructions += """
## Intake Questions to Ask:
1. "Can you tell me about your family background and relationships growing up?"
2. "What brings you here today? What are your main goals for therapy?"
3. "Have you experienced any significant traumas or difficult experiences that still affect you?"
4. "What are your current coping mechanisms when you feel stressed or anxious?"
5. "Can you describe your key relationships - family, friends, romantic partners?"
6. "What are your triggers - situations or thoughts that cause distress?"

Ask these questions naturally in conversation, don't fire them off like a checklist.
"""
    elif phase == SessionPhase.SKILL_BUILDING:
        instructions += """
## Your Role:
- Reference specific triggers and patterns from the intake sessions
- Tailor coping strategies to the client's specific situation
- Build skills in context of their real-life challenges
- Connect current situations to baseline patterns identified in intake
"""
    elif phase == SessionPhase.DEEP_DIVE:
        instructions += """
## Your Role:
- Look for patterns across all previous sessions
- Connect current discussion to past themes
- Identify recurring triggers and responses
- Help client see connections: "I notice that in sessions 2, 4, and now, the theme of [X] keeps appearing..."
"""
    elif phase == SessionPhase.TRANSITION:
        instructions += """
## Your Role:
- Measure and acknowledge progress made
- Compare current state to initial sessions
- Consolidate skills learned
- Prepare for independence and maintenance
- Celebrate growth and achievements
"""
    
    return instructions

