# Test Backend Loading Past Sessions

from dotenv import load_dotenv
load_dotenv()

from tools import initialize_therapeutic_context, get_therapeutic_context

print("=" * 60)
print("Testing Backend Past Session Loading")
print("=" * 60)

print("\n1. Initializing therapeutic context...")
context = initialize_therapeutic_context()

print(f"\n2. Context length: {len(context)} characters")
print(f"\n3. First 500 characters of context:")
print("-" * 60)
print(context[:500])
print("-" * 60)

print("\n4. Checking if context contains session data...")
if "Previous Session History" in context:
    print("[OK] Context contains session history")
    if "first session" in context.lower():
        print("[INFO] This appears to be a first session message")
    else:
        print("[OK] Past sessions found in context")
        # Count sessions
        import re
        session_count = len(re.findall(r"### Session \d+", context))
        print(f"[OK] Found {session_count} session(s) in context")
else:
    print("[WARNING] Context doesn't contain 'Previous Session History'")

print("\n5. Testing get_therapeutic_context()...")
retrieved_context = get_therapeutic_context()
if retrieved_context == context:
    print("[OK] get_therapeutic_context() returns the same context")
else:
    print("[WARNING] Context mismatch!")

print("\n" + "=" * 60)
print("Test complete!")
print("=" * 60)
print("\nWhen you start the agent, check the logs for:")
print("- 'Initializing therapeutic context...'")
print("- 'Therapeutic context initialized with X past sessions'")
print("- 'Past sessions found - AI will have continuity' (if sessions exist)")

