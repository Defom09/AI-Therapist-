# Test Saving Session Report to Supabase

from dotenv import load_dotenv
import os

# Load environment variables
load_dotenv()

from supabase_storage import save_session_report_to_supabase

def test_save_realistic_report():
    """Test saving a realistic session report"""
    print("=" * 50)
    print("Testing Session Report Save to Supabase")
    print("=" * 50)
    
    # Create a realistic test report
    test_report = {
        "timestamp": "2026-01-03 15:30:00",
        "sessionSummary": "Client discussed work-related stress and perfectionism. Explored patterns of self-criticism that emerge under pressure. Identified connections between current workplace dynamics and childhood experiences with high parental expectations.",
        "keyInsights": [
            "Perfectionism serves as a protective mechanism against feelings of inadequacy",
            "Strong self-awareness demonstrated when discussing emotional patterns",
            "Work stress triggers deeper fears about self-worth and acceptance"
        ],
        "identifiedTraumas": [
            {
                "type": "Childhood emotional neglect",
                "description": "Parents were emotionally unavailable and focused primarily on academic achievement. Praise was conditional on performance.",
                "severity": "Medium"
            }
        ],
        "emotionalPatterns": [
            "Anxiety spikes in anticipation of performance reviews",
            "Self-criticism intensifies when receiving feedback",
            "Tendency to overthink decisions due to fear of making mistakes"
        ],
        "recommendations": [
            "Practice self-compassion exercises: treat yourself with the same kindness you'd offer a good friend",
            "Consider working with a licensed therapist specializing in anxiety and perfectionism",
            "Try mindfulness techniques to stay present with emotions rather than analyzing them",
            "Experiment with small boundary-setting in low-stakes situations to build confidence"
        ]
    }
    
    print("\nAttempting to save test report to Supabase...")
    print(f"Report summary: {test_report['sessionSummary'][:100]}...")
    
    success = save_session_report_to_supabase(test_report)
    
    if success:
        print("\n[SUCCESS] Report saved to Supabase!")
        print("\nNext steps:")
        print("1. Check your Supabase dashboard -> Table Editor -> therapy_sessions")
        print("2. You should see a new row with the test report")
        print("3. Run the load test again to verify it can be retrieved")
        return True
    else:
        print("\n[FAIL] Failed to save report to Supabase")
        print("Check the error messages above for details")
        return False

if __name__ == "__main__":
    test_save_realistic_report()

