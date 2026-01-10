"""
Tools for structured data extraction and pattern recognition
"""

from livekit.agents import function_tool, RunContext
from therapeutic_phases import (
    search_patterns_across_sessions, 
    find_recurring_themes,
    compare_sessions,
    extract_knowledge_base_entities
)
from tools import load_past_sessions_from_file
from typing import List, Dict
import logging

logger = logging.getLogger(__name__)


@function_tool()
async def search_past_sessions_for_pattern(
    context: RunContext,
    search_query: str,
    session_count: int = 10
) -> str:
    """
    Search across past sessions for specific patterns, themes, or topics.
    
    Useful for finding when client discussed specific issues, triggers, or themes.
    
    Args:
        search_query: What to search for (e.g., "work stress", "anxiety triggers", "family conflict")
        session_count: Number of past sessions to search (default: 10)
    
    Returns:
        Summary of matching sessions and patterns found
    """
    try:
        past_sessions = load_past_sessions_from_file()
        if not past_sessions:
            return "No past sessions available to search."
        
        # Limit to specified count
        sessions_to_search = past_sessions[:session_count]
        
        # Search for patterns
        matches = search_patterns_across_sessions(search_query, sessions_to_search)
        
        if not matches:
            return f"No sessions found matching '{search_query}'. Try a different search term or check if this topic was discussed in previous sessions."
        
        # Format results
        result = f"Found {len(matches)} session(s) matching '{search_query}':\n\n"
        
        for idx, match in enumerate(matches[:5], 1):  # Show top 5 matches
            session = match["session"]
            timestamp = session.get("timestamp", "Unknown date")
            score = match["relevance_score"]
            
            result += f"Session {idx} ({timestamp}) - Relevance: {score}/10\n"
            
            # Get relevant excerpt
            summary = session.get("sessionSummary", session.get("session_summary", ""))
            if search_query.lower() in summary.lower():
                # Find context around the match
                words = summary.split()
                query_words = search_query.lower().split()
                for i, word in enumerate(words):
                    if any(qw in word.lower() for qw in query_words):
                        start = max(0, i - 20)
                        end = min(len(words), i + 20)
                        excerpt = " ".join(words[start:end])
                        result += f"  Context: ...{excerpt}...\n"
                        break
            
            result += "\n"
        
        return result
        
    except Exception as e:
        logger.error(f"Error searching past sessions: {e}")
        return f"Error searching past sessions: {str(e)}"


@function_tool()
async def identify_recurring_themes(
    context: RunContext
) -> str:
    """
    Identify recurring themes across all past sessions.
    
    Helps identify patterns that appear in multiple sessions, which may indicate
    core issues or ongoing challenges.
    
    Returns:
        List of recurring themes with frequency
    """
    try:
        past_sessions = load_past_sessions_from_file()
        if len(past_sessions) < 2:
            return "Need at least 2 sessions to identify recurring themes. Current sessions: " + str(len(past_sessions))
        
        themes = find_recurring_themes(past_sessions)
        
        if not themes:
            return "No recurring themes identified across sessions. This could mean each session focused on different topics, or more sessions are needed to identify patterns."
        
        result = f"Found {len(themes)} recurring theme(s) across {len(past_sessions)} session(s):\n\n"
        
        for theme_info in themes[:10]:  # Show top 10
            theme = theme_info["theme"]
            frequency = theme_info["frequency"]
            result += f"- {theme}: Appeared in {frequency} session(s)\n"
        
        result += "\nThese recurring themes suggest core areas that continue to be relevant across sessions."
        
        return result
        
    except Exception as e:
        logger.error(f"Error identifying recurring themes: {e}")
        return f"Error identifying recurring themes: {str(e)}"


@function_tool()
async def compare_progress(
    context: RunContext
) -> str:
    """
    Compare progress between early sessions and recent sessions.
    
    Shows growth, improvement, and changes over time. Useful in transition/discharge phase.
    
    Returns:
        Comparative analysis of progress
    """
    try:
        past_sessions = load_past_sessions_from_file()
        if len(past_sessions) < 2:
            return "Need at least 2 sessions to compare progress. Current sessions: " + str(len(past_sessions))
        
        # Get earliest and most recent sessions
        early_session = past_sessions[-1]  # Oldest
        recent_session = past_sessions[0]   # Most recent
        
        comparison = compare_sessions(early_session, recent_session)
        
        result = "Progress Comparison:\n\n"
        result += f"Early Session ({comparison['early_session']['timestamp']}):\n"
        result += f"  - Traumas identified: {comparison['early_session']['trauma_count']}\n"
        result += f"  - Emotional patterns: {comparison['early_session']['pattern_count']}\n"
        result += f"  - Trauma severities: {', '.join(comparison['early_session']['trauma_severities']) or 'None'}\n\n"
        
        result += f"Recent Session ({comparison['recent_session']['timestamp']}):\n"
        result += f"  - Traumas identified: {comparison['recent_session']['trauma_count']}\n"
        result += f"  - Emotional patterns: {comparison['recent_session']['pattern_count']}\n"
        result += f"  - Trauma severities: {', '.join(comparison['recent_session']['trauma_severities']) or 'None'}\n\n"
        
        progress = comparison['progress']
        result += "Progress:\n"
        result += f"  - Trauma count change: {progress['trauma_count_change']:+d}\n"
        result += f"  - Trauma severity: {progress['trauma_severity_improvement']}\n"
        result += f"  - Pattern count change: {progress['pattern_count_change']:+d}\n"
        
        return result
        
    except Exception as e:
        logger.error(f"Error comparing progress: {e}")
        return f"Error comparing progress: {str(e)}"


@function_tool()
async def extract_session_entities(
    context: RunContext,
    session_data: Dict
) -> str:
    """
    Extract structured entities from a session for knowledge base.
    
    Extracts: family history, traumas, goals, relationships, triggers, patterns.
    Used to populate knowledge base in intake phase.
    
    Args:
        session_data: Dictionary containing session report data
    
    Returns:
        Structured entities extracted from the session
    """
    try:
        entities = extract_knowledge_base_entities(session_data)
        
        result = "Extracted Knowledge Base Entities:\n\n"
        
        if entities.get("core_traumas"):
            result += "Core Traumas:\n"
            for trauma in entities["core_traumas"]:
                result += f"  - {trauma['type']} ({trauma['severity']}): {trauma['description'][:100]}...\n"
            result += "\n"
        
        if entities.get("clinical_goals"):
            result += "Clinical Goals: " + ", ".join(entities["clinical_goals"]) + "\n\n"
        
        if entities.get("patterns"):
            result += "Emotional Patterns:\n"
            for pattern in entities["patterns"][:5]:
                result += f"  - {pattern}\n"
            result += "\n"
        
        if entities.get("family_history"):
            result += "Family History: Mentioned in session\n\n"
        
        return result
        
    except Exception as e:
        logger.error(f"Error extracting entities: {e}")
        return f"Error extracting entities: {str(e)}"

