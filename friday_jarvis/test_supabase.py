# Test Supabase Connection

from dotenv import load_dotenv
import os

# Load environment variables from .env file
load_dotenv()

from supabase_storage import (
    get_supabase_client,
    load_past_sessions_from_supabase,
    save_session_report_to_supabase
)

def test_connection():
    """Test Supabase connection"""
    print("Testing Supabase connection...")
    client = get_supabase_client()
    
    if client:
        print("[OK] Supabase client created successfully!")
        return True
    else:
        print("[FAIL] Failed to create Supabase client")
        print("   Make sure SUPABASE_URL and SUPABASE_KEY are set in .env")
        return False

def test_load_sessions():
    """Test loading sessions from Supabase"""
    print("\nTesting session loading...")
    sessions = load_past_sessions_from_supabase()
    
    if sessions is not None:
        print(f"[OK] Successfully loaded {len(sessions)} sessions")
        if sessions:
            print(f"   Latest session: {sessions[0].get('timestamp', 'Unknown')}")
        return True
    else:
        print("[FAIL] Failed to load sessions")
        return False

def test_save_session():
    """Test saving a session to Supabase"""
    print("\nTesting session save...")
    
    test_session = {
        "timestamp": "2026-01-03 15:30:00",
        "sessionSummary": "Test session for Supabase integration",
        "keyInsights": ["Test insight 1", "Test insight 2"],
        "identifiedTraumas": [],
        "emotionalPatterns": ["Test pattern"],
        "recommendations": ["Test recommendation"]
    }
    
    success = save_session_report_to_supabase(test_session)
    
    if success:
        print("[OK] Test session saved successfully!")
        return True
    else:
        print("[FAIL] Failed to save test session")
        return False

if __name__ == "__main__":
    print("=" * 50)
    print("Supabase Integration Test")
    print("=" * 50)
    
    # Test connection
    if not test_connection():
        print("\n[WARNING] Cannot continue without Supabase connection")
        print("\nPlease check:")
        print("1. .env file exists in friday_jarvis/ directory")
        print("2. SUPABASE_URL is set")
        print("3. SUPABASE_KEY is set")
        exit(1)
    
    # Test loading
    initial_count = len(load_past_sessions_from_supabase())
    print(f"Current sessions in database: {initial_count}")
    
    print("\n" + "=" * 50)
    print("Test completed!")
    print("=" * 50)
    print("\nTo test saving, run: python test_save_report.py")

