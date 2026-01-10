import os
from dotenv import load_dotenv
from supabase import create_client, Client
from typing import List, Dict, Optional
import logging

# Load environment variables from .env file
load_dotenv()

logger = logging.getLogger(__name__)

# Supabase configuration
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

def get_supabase_client() -> Optional[Client]:
    """Create and return Supabase client"""
    if not SUPABASE_URL or not SUPABASE_KEY:
        logger.warning("Supabase credentials not configured. Set SUPABASE_URL and SUPABASE_KEY environment variables.")
        return None
    
    try:
        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
        return supabase
    except Exception as e:
        logger.error(f"Error creating Supabase client: {e}")
        return None


def save_session_report_to_supabase(session_report: Dict, user_id: Optional[str] = None) -> bool:
    """
    Save a session report to Supabase database.
    
    Args:
        session_report: Dictionary containing session report data
        user_id: Optional user identifier (for multi-user support)
    
    Returns:
        True if successful, False otherwise
    """
    supabase = get_supabase_client()
    if not supabase:
        logger.error("Cannot save to Supabase: client not available")
        return False
    
    try:
        # Prepare data for Supabase
        report_data = {
            "timestamp": session_report.get("timestamp"),
            "session_summary": session_report.get("sessionSummary") or session_report.get("session_summary"),
            "key_insights": session_report.get("keyInsights") or session_report.get("key_insights", []),
            "identified_traumas": session_report.get("identifiedTraumas") or session_report.get("identified_traumas", []),
            "emotional_patterns": session_report.get("emotionalPatterns") or session_report.get("emotional_patterns", []),
            "recommendations": session_report.get("recommendations", []),
            "user_id": user_id or "default_user",  # Default user for single-user setup
            "created_at": session_report.get("timestamp") or None
        }
        
        # Insert into sessions table
        result = supabase.table("therapy_sessions").insert(report_data).execute()
        
        logger.info(f"Session report saved to Supabase successfully. ID: {result.data[0].get('id') if result.data else 'unknown'}")
        return True
        
    except Exception as e:
        logger.error(f"Error saving session report to Supabase: {e}")
        return False


def load_past_sessions_from_supabase(user_id: Optional[str] = None, limit: int = 3) -> List[Dict]:
    """
    Load past session reports from Supabase.
    
    Args:
        user_id: Optional user identifier (for multi-user support)
        limit: Number of recent sessions to retrieve (default: 3)
    
    Returns:
        List of session report dictionaries
    """
    supabase = get_supabase_client()
    if not supabase:
        logger.warning("Cannot load from Supabase: client not available. Returning empty list.")
        return []
    
    try:
        query = supabase.table("therapy_sessions").select("*")
        
        # Filter by user_id if provided
        if user_id:
            query = query.eq("user_id", user_id)
        else:
            query = query.eq("user_id", "default_user")
        
        # Exclude pending sessions (only get completed sessions for context)
        query = query.neq("status", "pending")
        
        # Order by created_at descending and limit
        result = query.order("created_at", desc=True).limit(limit).execute()
        
        # Convert Supabase format to our format
        sessions = []
        for row in result.data:
            session = {
                "id": str(row.get("id")),
                "timestamp": row.get("timestamp") or row.get("created_at"),
                "sessionSummary": row.get("session_summary"),
                "keyInsights": row.get("key_insights", []),
                "identifiedTraumas": row.get("identified_traumas", []),
                "emotionalPatterns": row.get("emotional_patterns", []),
                "recommendations": row.get("recommendations", [])
            }
            sessions.append(session)
        
        logger.info(f"Loaded {len(sessions)} past sessions from Supabase")
        return sessions
        
    except Exception as e:
        logger.error(f"Error loading past sessions from Supabase: {e}")
        return []


def get_all_past_sessions_from_supabase(user_id: Optional[str] = None) -> List[Dict]:
    """
    Load all past session reports from Supabase (for report generation context).
    
    Args:
        user_id: Optional user identifier
    
    Returns:
        List of all session report dictionaries
    """
    supabase = get_supabase_client()
    if not supabase:
        logger.warning("Cannot load from Supabase: client not available. Returning empty list.")
        return []
    
    try:
        query = supabase.table("therapy_sessions").select("*")
        
        if user_id:
            query = query.eq("user_id", user_id)
        else:
            query = query.eq("user_id", "default_user")
        
        result = query.order("created_at", desc=True).execute()
        
        sessions = []
        for row in result.data:
            session = {
                "id": str(row.get("id")),
                "timestamp": row.get("timestamp") or row.get("created_at"),
                "sessionSummary": row.get("session_summary"),
                "keyInsights": row.get("key_insights", []),
                "identifiedTraumas": row.get("identified_traumas", []),
                "emotionalPatterns": row.get("emotional_patterns", []),
                "recommendations": row.get("recommendations", [])
            }
            sessions.append(session)
        
        logger.info(f"Loaded {len(sessions)} total sessions from Supabase")
        return sessions
        
    except Exception as e:
        logger.error(f"Error loading all sessions from Supabase: {e}")
        return []

