# 🧠 AI Voice Therapy Assistant

An empathetic AI-powered therapeutic assistant that provides natural voice-based therapy sessions with comprehensive session reports, progress tracking, and therapeutic continuity.

## ✨ Key Features

### 🎭 Dual Session Modes
- **Therapy Sessions**: Structured therapeutic sessions with phase-based progression (Intake → Skill Building → Deep Dive → Transition)
- **Chat Sessions**: Casual, unstructured conversations for everyday support

### 🗣️ Natural Voice Conversations
- Real-time voice conversations using LiveKit WebRTC
- Google Gemini Realtime API for natural, empathetic responses
- Advanced noise cancellation for clear audio
- Video support for enhanced connection

### 📊 Comprehensive Session Reports
- **AI-Generated Reports**: Detailed analysis of each session using Google Gemini
- **Session Summary**: Overview of themes and discussions
- **Key Insights**: Important patterns and realizations
- **Identified Traumas**: "Echoes" from the past with severity levels
- **Emotional Patterns**: Recurring emotional responses
- **Recommendations**: Personalized suggestions for growth
- **Session Status**: AI-determined status (goals met/pending)

### 🔄 Session Continuity & Memory
- **Past Session Review**: AI reviews previous sessions before each new session
- **Progress Tracking**: Visual timeline showing therapeutic journey
- **Pattern Recognition**: Identifies recurring themes across sessions
- **Progress Comparison**: Tracks improvements over time

### 📈 Therapeutic Phase System
- **Intake (Sessions 1-2)**: Information gathering and goal setting
- **Skill Building (Sessions 3-5)**: Personalized coping strategies
- **Deep Dive (Sessions 6-7)**: Pattern recognition and deep processing
- **Transition (Sessions 8+)**: Progress consolidation and discharge preparation

### 📚 Past Sessions Management
- View all past sessions in list or timeline view
- Filter by phase, status, or session type
- Download session reports
- Track progress over time

### 🔒 Privacy & Safety
- All sessions stored securely in Supabase database
- Completely confidential conversations
- No medical diagnosis - only observational insights
- Clear disclaimers about professional help
- Encourages consultation with licensed therapists

---

## 🚀 Quick Setup

### Prerequisites

- **Python 3.9+** (for backend)
- **Node.js 18+** and **pnpm** (for frontend)
- **LiveKit Account** (free tier available)
- **Google AI API Key** (for voice model)
- **Supabase Account** (free tier available)
- **OpenRouter API Key** (for report generation)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd "ai voice terapy"
```

### 2. Set Up Backend

See [Backend Setup Guide](friday_jarvis/README.md) for detailed instructions.

```bash
cd friday_jarvis
python -m venv venv
# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create `.env` file with:
```env
LIVEKIT_URL=your-livekit-url
LIVEKIT_API_KEY=your-api-key
LIVEKIT_API_SECRET=your-api-secret
GOOGLE_API_KEY=your-google-api-key
SUPABASE_URL=your-supabase-url
SUPABASE_KEY=your-supabase-service-role-key
GMAIL_USER=your-email@gmail.com (optional)
GMAIL_APP_PASSWORD=your-app-password (optional)
```

### 3. Set Up Frontend

See [Frontend Setup Guide](terapist/README.md) for detailed instructions.

```bash
cd terapist
pnpm install
```

Create `.env.local` file with:
```env
NEXT_PUBLIC_LIVEKIT_URL=your-livekit-url
NEXT_PUBLIC_LIVEKIT_API_KEY=your-api-key
NEXT_PUBLIC_LIVEKIT_API_SECRET=your-api-secret
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
OPENROUTER_API_KEY=your-openrouter-api-key
```

### 4. Set Up Supabase Database

See [Supabase Setup Guide](SUPABASE_SETUP_GUIDE.md) for detailed instructions.

Run the SQL migration script in Supabase SQL Editor:
```sql
-- See SUPABASE_SETUP_GUIDE.md for complete setup
```

### 5. Start the Application

**Terminal 1 - Backend:**
```bash
cd friday_jarvis
python agent.py
```

**Terminal 2 - Frontend:**
```bash
cd terapist
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📖 Usage Guide

### Starting a Session

1. **Choose Session Type**: Select "Therapy Session" for structured sessions or "Chat Session" for casual conversation
2. **Click "Start Call"**: Allow microphone access when prompted
3. **Have a Conversation**: Talk naturally with your AI therapist
4. **End Session**: Click the "End Call" button or say you'd like to end

### Viewing Session Reports

1. **Automatic Display**: Report appears automatically when session ends
2. **Download Report**: Click "Download" button to save as text file
3. **Email Report**: Ask the AI to email the report during the session
4. **Past Sessions**: Click "Past Sessions" button to view all previous sessions

### Past Sessions View

- **List View**: See all sessions in a list format
- **Timeline View**: Visual timeline showing progress over time
- **Filters**: Filter by phase, status, or session type
- **View Reports**: Click any session to view its full report

### Progress Tracking

- Sessions are automatically numbered (therapy sessions only)
- Phases progress automatically based on session count
- Status shows if session goals were met
- Visual timeline shows therapeutic journey

---

## 🏗️ Architecture

```
┌─────────────────┐
│   Frontend      │  Next.js + React + TypeScript
│   (terapist/)   │  - Session UI
│                 │  - Report Display
│                 │  - Past Sessions View
└────────┬────────┘
         │
         │ WebRTC
         │
┌────────▼────────┐
│   LiveKit       │  Real-time Communication
│   Cloud/Server  │  - Voice/Video Streaming
└────────┬────────┘
         │
         │ Agent API
         │
┌────────▼────────┐
│   Backend       │  Python + LiveKit Agents
│ (friday_jarvis/)│  - AI Agent Logic
│                 │  - Session Tracking
│                 │  - Tool Integration
└────────┬────────┘
         │
         │
┌────────▼──────────────────┐
│   Supabase Database       │  PostgreSQL
│   - therapy_sessions      │  - Session Reports
│   - User Data             │  - Progress Tracking
└───────────────────────────┘
```

### Backend Components

- **agent.py**: Main agent with session tracking and lifecycle management
- **prompts.py**: AI instructions for therapy and chat modes
- **tools.py**: Function tools (weather, search, email, reports)
- **therapeutic_phases.py**: Phase system and progress tracking
- **therapeutic_tools.py**: Advanced pattern recognition tools
- **supabase_storage.py**: Database integration
- **get_pending_session.py**: Session type detection

### Frontend Components

- **components/app/session-view.tsx**: Main session interface
- **components/app/session-report.tsx**: Report display modal
- **components/app/past-sessions-view.tsx**: Session history
- **components/app/progress-timeline.tsx**: Visual timeline
- **components/app/welcome-view.tsx**: Landing page
- **app/api/generate-report/route.ts**: AI report generation
- **app/api/create-pending-session/route.ts**: Session initialization

---

## 🔧 Configuration

### Environment Variables

#### Backend (friday_jarvis/.env)
- `LIVEKIT_URL`: Your LiveKit server URL
- `LIVEKIT_API_KEY`: LiveKit API key
- `LIVEKIT_API_SECRET`: LiveKit API secret
- `GOOGLE_API_KEY`: Google AI API key for Gemini
- `SUPABASE_URL`: Supabase project URL
- `SUPABASE_KEY`: Supabase service role key
- `GMAIL_USER`: Gmail address (optional, for email reports)
- `GMAIL_APP_PASSWORD`: Gmail app password (optional)

#### Frontend (terapist/.env.local)
- `NEXT_PUBLIC_LIVEKIT_URL`: LiveKit server URL
- `NEXT_PUBLIC_LIVEKIT_API_KEY`: LiveKit API key
- `NEXT_PUBLIC_LIVEKIT_API_SECRET`: LiveKit API secret
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key
- `OPENROUTER_API_KEY`: OpenRouter API key for report generation

### Getting API Keys

1. **LiveKit**: Sign up at [livekit.io](https://livekit.io) (free tier available)
2. **Google AI**: Get API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
3. **Supabase**: Create project at [supabase.com](https://supabase.com) (free tier available)
4. **OpenRouter**: Sign up at [openrouter.ai](https://openrouter.ai) and get API key

---

## 📚 Documentation

- [Backend Setup Guide](friday_jarvis/README.md) - Detailed backend setup
- [Frontend Setup Guide](terapist/README.md) - Detailed frontend setup
- [Supabase Setup Guide](SUPABASE_SETUP_GUIDE.md) - Database setup
- [Therapeutic Phases Guide](THERAPEUTIC_PHASES_IMPLEMENTATION.md) - Phase system
- [Session Continuity Guide](SESSION_CONTINUITY_FEATURE.md) - Memory system

---

## 🎯 Features in Detail

### Therapy Sessions

Structured sessions that follow a therapeutic phase system:

1. **Intake (Sessions 1-2)**: Initial assessment and goal setting
2. **Skill Building (Sessions 3-5)**: Learning coping strategies
3. **Deep Dive (Sessions 6-7)**: Exploring underlying patterns
4. **Transition (Sessions 8+)**: Consolidating progress

Each phase has specific goals and questioning approaches.

### Chat Sessions

Casual, unstructured conversations:
- No phase progression
- No session numbering
- Free-form conversation
- Still generates reports
- Can be filtered separately

### Session Reports

Comprehensive AI-generated reports include:
- **Session Summary**: 2-3 paragraph overview
- **Key Insights**: 5-8 specific insights
- **Identified Traumas**: Type, description, severity
- **Emotional Patterns**: Recurring responses
- **Recommendations**: Actionable suggestions
- **Session Status**: Goals met/pending determination

### Progress Tracking

- Visual timeline of all sessions
- Phase progression visualization
- Status tracking (complete/pending)
- Filter by phase, status, or type
- Progress comparison across sessions

---

## ⚠️ Important Disclaimers

**This AI therapeutic assistant:**
- Is NOT a licensed mental health professional
- Does NOT provide medical diagnoses
- Is NOT a replacement for professional therapy
- Should be used as a tool for self-awareness and reflection
- May not be suitable for crisis situations

**Always consult with a licensed mental health professional for clinical advice and treatment.**

---

## 🆘 Support & Resources

### Crisis Support

If you or someone you know is struggling:
- **National Suicide Prevention Lifeline**: 988 (US)
- **Crisis Text Line**: Text HOME to 741741 (US)
- **International Association for Suicide Prevention**: [https://www.iasp.info/resources/Crisis_Centres/](https://www.iasp.info/resources/Crisis_Centres/)

### Technical Support

- Check the documentation files in the repository
- Review the setup guides for common issues
- Ensure all environment variables are set correctly
- Verify API keys are valid and have proper permissions

---

## 🤝 Contributing

This is a therapeutic tool - contributions should prioritize:
- User safety and privacy
- Ethical considerations
- Clinical appropriateness
- User experience improvements

---

## 📝 License

This project is for educational and personal use. Please use responsibly and ethically.

---

## 💖 Mental Health Support

**You are not alone. Help is available.**

This tool is designed to support your mental health journey, but it's not a substitute for professional care. If you're experiencing a mental health crisis, please reach out to a licensed professional or crisis hotline immediately.

---

## 🎓 Tutorial Video

Before you start, **make sure to follow this tutorial to set up the voice agent correctly**:  
🎥 [Watch here](https://youtu.be/An4NwL8QSQ4?si=v1dNDDonmpCG1Els)

---

Built with ❤️ for mental health awareness and support.

