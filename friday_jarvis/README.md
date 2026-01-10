# 🧠 AI Therapy Assistant - Backend

Python-based backend agent for the AI Voice Therapy Assistant. This agent handles real-time voice conversations, session tracking, report generation, and therapeutic continuity.

## ✨ Features

- 🗣️ Real-time voice conversations using LiveKit
- 🎯 Therapeutic phase system (Intake → Skill Building → Deep Dive → Transition)
- 💬 Dual session modes (Therapy and Chat)
- 📊 Session tracking and report generation
- 🔄 Session continuity and memory across sessions
- 🔍 Pattern recognition and progress tracking
- 🗄️ Supabase database integration
- 📧 Email report sending (optional)

---

## 🚀 Quick Setup

### Prerequisites

- Python 3.9 or higher
- LiveKit account and credentials
- Google AI API key
- Supabase account and credentials
- (Optional) Gmail account for sending reports

### 1. Create Virtual Environment

```bash
python -m venv venv
```

### 2. Activate Virtual Environment

**Windows:**
```bash
venv\Scripts\activate
```

**Mac/Linux:**
```bash
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file in the `friday_jarvis` directory:

```env
# LiveKit Configuration (Required)
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-api-key
LIVEKIT_API_SECRET=your-api-secret

# Google AI for voice model (Required)
GOOGLE_API_KEY=your-google-api-key

# Supabase Database (Required)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-service-role-key

# Gmail for sending session reports (Optional)
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your-gmail-app-password
```

### Getting API Keys

#### LiveKit
1. Sign up at [livekit.io](https://livekit.io)
2. Create a project
3. Get your URL, API Key, and API Secret from project settings

#### Google AI
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create an API key
3. Enable the Gemini API

#### Supabase
1. Sign up at [supabase.com](https://supabase.com)
2. Create a new project
3. Get your project URL from Settings → API
4. Get your service role key from Settings → API → Service Role Key
5. Set up the database schema by following the [Supabase Setup Guide](../SUPABASE_SETUP_GUIDE.md)

#### Gmail App Password (Optional)
1. Enable 2-Factor Authentication on your Google Account
2. Go to: Security → App Passwords
3. Generate password for "Mail"
4. Use generated password in `GMAIL_APP_PASSWORD`

---

## 🎯 Usage

### Starting the Agent

```bash
python agent.py
```

The agent will:
- Connect to LiveKit
- Wait for sessions from the frontend
- Handle voice conversations
- Generate session reports
- Save reports to Supabase

### Running with LiveKit Cloud

To deploy to LiveKit Cloud:

```bash
lk agent deploy
```

Make sure to set environment variables in LiveKit Cloud dashboard:
- Settings → Environment Variables
- Add all variables from `.env` file

---

## 📁 Project Structure

```
friday_jarvis/
├── agent.py                    # Main agent entry point
├── prompts.py                  # AI instructions and prompts
├── tools.py                    # Function tools (weather, search, email, reports)
├── therapeutic_phases.py       # Phase system and session progression
├── therapeutic_tools.py        # Pattern recognition tools
├── supabase_storage.py         # Database integration
├── get_pending_session.py      # Session type detection
├── requirements.txt            # Python dependencies
├── livekit.toml               # LiveKit configuration
└── README.md                  # This file
```

---

## 🔧 Key Components

### agent.py

Main agent that handles:
- Session lifecycle management
- Session type detection (therapy/chat)
- Phase determination
- Therapeutic context loading
- Agent initialization with appropriate instructions

### prompts.py

Contains AI instructions:
- `AGENT_INSTRUCTION`: Base therapeutic instructions
- `SESSION_INSTRUCTION`: Session greeting instructions
- `END_SESSION_INSTRUCTION`: Report generation instructions
- `CHAT_INSTRUCTION`: Casual conversation instructions

### tools.py

Function tools available to the AI:
- `get_weather()`: Weather checking
- `search_web()`: Web search
- `send_email()`: Email sending
- `generate_session_report()`: Report generation
- `send_session_report_email()`: Email reports
- `initialize_therapeutic_context()`: Load past sessions
- `get_therapeutic_context()`: Get current context

### therapeutic_phases.py

Therapeutic phase system:
- `SessionPhase` enum (INTAKE, SKILL_BUILDING, DEEP_DIVE, TRANSITION)
- `get_session_phase()`: Determine current phase
- `get_session_phase_instructions()`: Get phase-specific instructions
- `get_session_number()`: Calculate session number

### therapeutic_tools.py

Advanced tools for pattern recognition:
- `search_past_sessions_for_pattern()`: Search across sessions
- `identify_recurring_themes()`: Find recurring patterns
- `compare_progress()`: Compare early vs recent sessions
- `extract_session_entities()`: Extract structured data

### supabase_storage.py

Database operations:
- `get_supabase_client()`: Create Supabase client
- `save_session_report_to_supabase()`: Save reports
- `load_past_sessions_from_supabase()`: Load past sessions

---

## 🎭 Session Types

### Therapy Sessions

- Follow structured therapeutic phases
- Numbered sequentially (Session 1, 2, 3...)
- Phase-based instructions and goals
- Progress tracking enabled

### Chat Sessions

- Casual, unstructured conversations
- No session numbering
- No phase progression
- Still generates reports

---

## 🔄 Session Flow

1. **Session Start**
   - Frontend creates pending session in Supabase
   - Backend detects session type from pending session
   - Loads therapeutic context from past sessions
   - Determines session phase (therapy sessions only)
   - Initializes agent with appropriate instructions

2. **During Session**
   - Handles real-time voice conversation
   - Tracks conversation turns
   - Uses tools as needed (search, weather, etc.)
   - Maintains session context

3. **Session End**
   - Frontend sends conversation transcript
   - AI generates comprehensive report
   - Report saved to Supabase
   - Session status updated (done/pending)

---

## 🧪 Testing

### Test Supabase Connection

```bash
python test_supabase.py
```

This will:
- Test Supabase connection
- Test loading sessions
- Optionally test saving a session

### Test Backend Loading

```bash
python test_backend_loading.py
```

This verifies that:
- Past sessions load correctly
- Therapeutic context generates properly
- Session continuity works

---

## 🔍 Debugging

### Enable Debug Logging

The agent uses Python's logging module. Logs include:
- Session type detection
- Phase determination
- Therapeutic context loading
- Session lifecycle events

### Common Issues

**Agent not connecting:**
- Check LiveKit credentials in `.env`
- Verify LiveKit server is accessible
- Check network connectivity

**Past sessions not loading:**
- Verify Supabase credentials
- Check database connection
- Ensure `therapy_sessions` table exists
- Run `test_supabase.py` to diagnose

**Session type not detected:**
- Ensure frontend creates pending session
- Check `get_pending_session()` function
- Verify Supabase query works

---

## 📊 Database Schema

The backend uses the `therapy_sessions` table in Supabase:

```sql
therapy_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL DEFAULT 'default_user',
  timestamp TEXT,
  session_summary TEXT,
  key_insights JSONB,
  identified_traumas JSONB,
  emotional_patterns JSONB,
  recommendations JSONB,
  session_number INTEGER,
  phase TEXT,
  status TEXT DEFAULT 'complete',
  session_type TEXT DEFAULT 'therapy',
  status_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ
)
```

See [SUPABASE_SETUP_GUIDE.md](../SUPABASE_SETUP_GUIDE.md) for complete setup.

---

## 🛠️ Development

### Adding New Tools

1. Create function in `tools.py`:
```python
@function_tool()
async def my_new_tool(context: RunContext, param: str) -> str:
    """Tool description"""
    # Implementation
    return result
```

2. Add to agent tools list in `agent.py`:
```python
tools=[
    # ... existing tools
    my_new_tool,
]
```

### Modifying Prompts

Edit `prompts.py` to change AI behavior:
- `AGENT_INSTRUCTION`: Base behavior
- `SESSION_INSTRUCTION`: Greeting style
- `END_SESSION_INSTRUCTION`: Report format
- `CHAT_INSTRUCTION`: Chat mode behavior

### Adding New Phases

Edit `therapeutic_phases.py`:
1. Add phase to `SessionPhase` enum
2. Update `get_session_phase()` logic
3. Add phase goals in `get_phase_goals()`

---

## 📚 Additional Resources

- [Main README](../README.md) - Full project documentation
- [Supabase Setup Guide](../SUPABASE_SETUP_GUIDE.md) - Database setup
- [Therapeutic Phases Guide](../THERAPEUTIC_PHASES_IMPLEMENTATION.md) - Phase system
- [Session Continuity Guide](../SESSION_CONTINUITY_FEATURE.md) - Memory system

---

## ⚠️ Important Notes

- The agent requires a persistent connection to LiveKit
- Session reports are generated asynchronously by the frontend
- The backend tracks sessions but doesn't generate reports directly
- All data is stored in Supabase for persistence

---

## 🤝 Contributing

Contributions should prioritize:
- User safety and privacy
- Ethical therapeutic practices
- Code quality and maintainability
- Comprehensive error handling

---

Built with ❤️ for mental health awareness and support.
