# 🎨 AI Therapy Assistant - Frontend

Next.js frontend for the AI Voice Therapy Assistant. Beautiful, modern UI for voice-based therapy sessions with comprehensive session management and reporting.

## ✨ Features

- 🎨 Modern, responsive UI built with Next.js and React
- 🗣️ Real-time voice conversations using LiveKit
- 📊 Beautiful session report display
- 📚 Past sessions management with list and timeline views
- 🔍 Advanced filtering (phase, status, session type)
- 📈 Progress timeline visualization
- 💾 Supabase integration for data persistence
- 📧 Session report downloading and emailing
- 🎯 Dual session modes (Therapy and Chat)

---

## 🚀 Quick Setup

### Prerequisites

- Node.js 18 or higher
- pnpm (package manager)
- LiveKit account and credentials
- Supabase account and credentials
- OpenRouter API key (for report generation)

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the `terapist` directory:

```env
# LiveKit Configuration (Required)
NEXT_PUBLIC_LIVEKIT_URL=wss://your-project.livekit.cloud
NEXT_PUBLIC_LIVEKIT_API_KEY=your-api-key
NEXT_PUBLIC_LIVEKIT_API_SECRET=your-api-secret

# Supabase Database (Required)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# OpenRouter API (Required for report generation)
OPENROUTER_API_KEY=your-openrouter-api-key

# Optional
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Getting API Keys

#### LiveKit
1. Sign up at [livekit.io](https://livekit.io)
2. Create a project
3. Get your URL, API Key, and API Secret from project settings

#### Supabase
1. Sign up at [supabase.com](https://supabase.com)
2. Create a new project
3. Get your project URL from Settings → API
4. Get your anon key from Settings → API → anon/public key
5. Get your service role key from Settings → API → Service Role Key
6. Set up the database schema by following the [Supabase Setup Guide](../SUPABASE_SETUP_GUIDE.md)

#### OpenRouter
1. Sign up at [openrouter.ai](https://openrouter.ai)
2. Get your API key from the dashboard
3. Ensure you have credits for API usage

---

## 🎯 Usage

### Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
pnpm build
pnpm start
```

---

## 📁 Project Structure

```
terapist/
├── app/
│   ├── (app)/
│   │   ├── page.tsx              # Main page
│   │   └── layout.tsx            # App layout
│   ├── api/
│   │   ├── connection-details/
│   │   │   └── route.ts          # LiveKit connection
│   │   ├── create-pending-session/
│   │   │   └── route.ts          # Session initialization
│   │   └── generate-report/
│   │       └── route.ts          # AI report generation
│   └── layout.tsx                # Root layout
├── components/
│   ├── app/
│   │   ├── session-view.tsx      # Main session interface
│   │   ├── session-report.tsx    # Report display modal
│   │   ├── past-sessions-view.tsx # Session history
│   │   ├── progress-timeline.tsx # Timeline visualization
│   │   ├── welcome-view.tsx      # Landing page
│   │   ├── view-controller.tsx   # Navigation controller
│   │   ├── chat-transcript.tsx   # Chat display
│   │   └── ...                   # Other components
│   └── livekit/                  # LiveKit UI components
├── lib/
│   ├── therapeutic-context.ts    # Session continuity logic
│   ├── report-generator.ts       # Report utilities
│   └── utils.ts                  # Utilities
├── types/
│   └── session-report.ts         # Type definitions
└── README.md                     # This file
```

---

## 🎨 Key Components

### session-view.tsx

Main session interface that:
- Handles LiveKit connection
- Displays chat transcript
- Manages session lifecycle
- Triggers report generation
- Shows loading screen during report generation

### session-report.tsx

Beautiful report display modal:
- Shows comprehensive session report
- Download functionality
- Status display (goals met/pending)
- Organized sections (insights, traumas, patterns, recommendations)

### past-sessions-view.tsx

Session history management:
- List and timeline views
- Filtering by phase, status, session type
- Session preview and full report viewing
- Delete functionality

### progress-timeline.tsx

Visual timeline component:
- Chronological session display
- Phase color coding
- Status indicators
- Click to view sessions

### welcome-view.tsx

Landing page:
- Session type selection (Therapy/Chat)
- Start call button
- Past sessions button
- User-friendly explanations

### view-controller.tsx

Navigation controller:
- Manages view state (welcome, session, past-sessions)
- Handles session initialization
- Creates pending sessions
- Coordinates view transitions

---

## 🔄 User Flow

### Starting a Session

1. User selects session type (Therapy/Chat)
2. Clicks "Start Call"
3. Frontend creates pending session in Supabase
4. Connects to LiveKit
5. Backend agent joins the session
6. Voice conversation begins

### Ending a Session

1. User clicks "End Call"
2. Frontend sends conversation transcript to `/api/generate-report`
3. AI generates comprehensive report
4. Report saved to Supabase
5. Report modal displays automatically
6. User can download or close

### Viewing Past Sessions

1. User clicks "Past Sessions" button
2. Frontend loads sessions from Supabase
3. Displays in list or timeline view
4. User can filter, search, and view reports

---

## 🛠️ API Routes

### /api/connection-details

Returns LiveKit connection details:
- URL, API key, token generation
- Used by LiveKit client to connect

### /api/create-pending-session

Creates a pending session entry:
- Calculates session number (therapy sessions)
- Determines phase (therapy sessions)
- Stores in Supabase
- Returns session ID

**Request:**
```json
{
  "sessionType": "therapy" | "chat"
}
```

**Response:**
```json
{
  "success": true,
  "sessionId": "uuid",
  "sessionNumber": 1,
  "phase": "intake"
}
```

### /api/generate-report

Generates AI-powered session report:
- Analyzes conversation transcript
- Determines session goals
- Generates comprehensive report
- Updates session in Supabase
- Sets session status (done/pending)

**Request:**
```json
{
  "messages": [
    { "speaker": "user", "text": "...", "timestamp": 123 }
  ],
  "therapeuticContext": "...",
  "sessionType": "therapy" | "chat",
  "pendingSessionId": "uuid"
}
```

**Response:**
```json
{
  "session_summary": "...",
  "key_insights": ["..."],
  "identified_traumas": [...],
  "emotional_patterns": ["..."],
  "recommendations": ["..."],
  "session_status": "done" | "pending",
  "status_reason": "..."
}
```

---

## 🎯 Features in Detail

### Session Types

**Therapy Sessions:**
- Structured with phases
- Numbered sequentially
- Progress tracking enabled
- Phase-specific goals

**Chat Sessions:**
- Casual, unstructured
- No numbering
- Still generates reports
- Filtered separately

### Session Reports

Comprehensive reports include:
- Session summary (2-3 paragraphs)
- Key insights (5-8 insights)
- Identified traumas (with severity)
- Emotional patterns
- Recommendations
- Session status (AI-determined)

### Progress Tracking

- Visual timeline of all sessions
- Phase progression visualization
- Status indicators (complete/pending)
- Filter by multiple criteria
- Progress comparison

### Session Continuity

- AI reviews past sessions
- References previous discussions
- Tracks progress over time
- Builds on previous insights

---

## 🧪 Development

### Adding New Components

1. Create component file in `components/app/`
2. Export component
3. Import and use in parent component

### Modifying Styles

- Uses Tailwind CSS
- Custom styles in `styles/globals.css`
- Component-specific styles with className

### Adding API Routes

1. Create route file in `app/api/[route-name]/route.ts`
2. Export GET/POST handlers
3. Use Next.js Edge runtime if needed

---

## 🔍 Debugging

### Common Issues

**Connection not working:**
- Check LiveKit credentials
- Verify environment variables are set
- Check browser console for errors
- Ensure backend agent is running

**Reports not generating:**
- Verify OpenRouter API key
- Check API route logs
- Ensure conversation has messages
- Check Supabase connection

**Past sessions not loading:**
- Verify Supabase credentials
- Check database connection
- Ensure table exists
- Check browser console for errors

### Browser Console

The app logs important information:
- Session initialization
- Report generation progress
- Supabase operations
- Error messages

---

## 📊 Data Flow

```
User Action
    ↓
Frontend Component
    ↓
API Route (/api/*)
    ↓
External Service (Supabase, OpenRouter)
    ↓
Response
    ↓
UI Update
```

### Session Data Flow

1. User starts session → `create-pending-session` API
2. Session data → Supabase
3. Conversation → LiveKit
4. End session → `generate-report` API
5. Report → OpenRouter AI
6. Report → Supabase
7. Report → UI display

---

## 🎨 Styling

- **Framework**: Tailwind CSS
- **Icons**: Phosphor Icons
- **Animations**: Framer Motion
- **Theme**: Dark mode optimized

### Component Styling

Components use:
- Tailwind utility classes
- Custom color schemes
- Responsive design
- Smooth animations

---

## 📚 Additional Resources

- [Main README](../README.md) - Full project documentation
- [Backend README](../friday_jarvis/README.md) - Backend setup
- [Supabase Setup Guide](../SUPABASE_SETUP_GUIDE.md) - Database setup

---

## ⚠️ Important Notes

- Environment variables starting with `NEXT_PUBLIC_` are exposed to the browser
- Service role key should NEVER be exposed to the client
- Always use service role key server-side only
- OpenRouter API key is used server-side only

---

## 🤝 Contributing

Contributions should prioritize:
- User experience
- Accessibility
- Performance
- Code quality
- Responsive design

---

Built with ❤️ for mental health awareness and support.
