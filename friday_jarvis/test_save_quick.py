# Quick Test: Save and Verify Report

from dotenv import load_dotenv
load_dotenv()

from supabase_storage import (
    save_session_report_to_supabase,
    load_past_sessions_from_supabase
)

def quick_test():
    """Quick test: save a report and verify it's loaded"""
    print("=" * 60)
    print("Quick Test: Save Report to Supabase")
    print("=" * 60)
    
    # Create test report
    test_report = {
        "timestamp": "2026-01-03 16:00:00",
        "sessionSummary": "Quick test session to verify save functionality",
        "keyInsights": ["Test insight"],
        "identifiedTraumas": [],
        "emotionalPatterns": ["Test pattern"],
        "recommendations": ["Test recommendation"]
    }
    
    print("\n1. Getting initial session count...")
    initial_count = len(load_past_sessions_from_supabase())
    print(f"   Sessions before save: {initial_count}")
    
    print("\n2. Saving test report...")
    success = save_session_report_to_supabase(test_report)
    
    if not success:
        print("[FAIL] Save failed!")
        return
    
    print("[OK] Report saved!")
    
    print("\n3. Verifying save by loading sessions...")
    final_count = len(load_past_sessions_from_supabase())
    print(f"   Sessions after save: {final_count}")
    
    if final_count > initial_count:
        print("[SUCCESS] Report was saved and can be loaded!")
        print(f"   Added {final_count - initial_count} session(s)")
        
        # Show latest session
        sessions = load_past_sessions_from_supabase()
        if sessions:
            latest = sessions[0]
            print(f"\n   Latest session timestamp: {latest.get('timestamp')}")
            print(f"   Summary preview: {latest.get('sessionSummary', '')[:50]}...")
    else:
        print("[WARNING] Session count didn't increase. Check Supabase dashboard.")
    
    print("\n" + "=" * 60)
    print("Test complete! Check Supabase dashboard to see the saved report.")
    print("=" * 60)

if __name__ == "__main__":
    quick_test()

