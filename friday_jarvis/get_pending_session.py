"""
Get pending session to detect session type and context
"""
from supabase_storage import get_supabase_client
from typing import Optional, Dict
import logging

logger = logging.getLogger(__name__)

def get_pending_session(user_id: str = "default_user") -> Optional[Dict]:
    """
    Get the most recent pending session for a user.
    This is used to detect session type and context before the session starts.
    
    Args:
        user_id: User identifier
        
    Returns:
        Pending session dictionary or None if no pending session exists
    """
    supabase = get_supabase_client()
    if not supabase:
        logger.warning("Cannot get pending session: Supabase client not available")
        return None
    
    try:
        query = supabase.table("therapy_sessions").select("*")
        query = query.eq("user_id", user_id)
        query = query.eq("status", "pending")
        query = query.order("created_at", desc=True)
        query = query.limit(1)
        
        result = query.execute()
        
        if result.data and len(result.data) > 0:
            session = result.data[0]
            logger.info(f"Found pending session: {session.get('id')} (type: {session.get('session_type')})")
            return {
                "id": str(session.get("id")),
                "session_type": session.get("session_type", "therapy"),
                "session_number": session.get("session_number"),
                "phase": session.get("phase"),
            }
        else:
            logger.info("No pending session found")
            return None
            
    except Exception as e:
        logger.error(f"Error getting pending session: {e}")
        return None

