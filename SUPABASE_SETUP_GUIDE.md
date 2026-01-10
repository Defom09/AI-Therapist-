# 🗄️ Supabase Setup Guide

Complete guide for setting up the Supabase database for the AI Voice Therapy Assistant project.

## 📋 Overview

This guide will help you:
1. Create a Supabase project
2. Set up the database schema
3. Configure Row Level Security (RLS)
4. Get your API keys
5. Test the connection

---

## 🚀 Step 1: Create a Supabase Project

### 1.1 Sign Up / Log In

1. Go to [supabase.com](https://supabase.com)
2. Sign up for a free account or log in if you already have one
3. The free tier is sufficient for development and testing

### 1.2 Create New Project

1. Click "New Project" in the dashboard
2. Fill in the project details:
   - **Name**: Choose a name (e.g., "ai-therapy-assistant")
   - **Database Password**: Create a strong password (save this securely)
   - **Region**: Choose the region closest to you
   - **Pricing Plan**: Select "Free" for development
3. Click "Create new project"
4. Wait for the project to be set up (takes 1-2 minutes)

---

## 🔧 Step 2: Get Your API Keys

### 2.1 Project URL

1. Go to **Settings** → **API**
2. Copy the **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - This is your `SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_URL`

### 2.2 API Keys

In the same **Settings** → **API** page:

1. **Anonymous/Public Key** (`anon` key):
   - Copy the `anon public` key
   - Use this as `NEXT_PUBLIC_SUPABASE_ANON_KEY` in your frontend

2. **Service Role Key** (⚠️ Keep this secret):
   - Scroll down to find the `service_role` key
   - Click "Reveal" and copy the key
   - Use this as `SUPABASE_KEY` (backend) and `SUPABASE_SERVICE_ROLE_KEY` (frontend)
   - ⚠️ **Never expose this key to the client-side code**

---

## 📊 Step 3: Set Up Database Schema

### 3.1 Open SQL Editor

1. In your Supabase dashboard, click **SQL Editor** in the left sidebar
2. Click **New query**

### 3.2 Run Migration Script

Copy and paste the entire contents of `supabase_setup.sql` into the SQL Editor, then click **Run** (or press `Ctrl+Enter` / `Cmd+Enter`).

Alternatively, you can manually run each section:

#### Create the therapy_sessions Table

```sql
-- Create the therapy_sessions table
CREATE TABLE IF NOT EXISTS therapy_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL DEFAULT 'default_user',
  timestamp TEXT,
  session_summary TEXT,
  key_insights JSONB DEFAULT '[]'::JSONB,
  identified_traumas JSONB DEFAULT '[]'::JSONB,
  emotional_patterns JSONB DEFAULT '[]'::JSONB,
  recommendations JSONB DEFAULT '[]'::JSONB,
  session_number INTEGER,
  phase TEXT CHECK (phase IN ('intake', 'skill_building', 'deep_dive', 'transition') OR phase IS NULL),
  status TEXT DEFAULT 'complete' CHECK (status IN ('pending', 'complete', 'active', 'archived')),
  session_type TEXT DEFAULT 'therapy' CHECK (session_type IN ('therapy', 'chat')),
  status_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);
```

#### Create Indexes

```sql
-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_user_id ON therapy_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_status ON therapy_sessions(status);
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_session_type ON therapy_sessions(session_type);
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_created_at ON therapy_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_phase ON therapy_sessions(phase);
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_user_status ON therapy_sessions(user_id, status);
```

#### Enable Row Level Security (RLS)

```sql
-- Enable Row Level Security
ALTER TABLE therapy_sessions ENABLE ROW LEVEL SECURITY;
```

#### Create RLS Policies

```sql
-- Policy: Allow service role to do everything (for backend operations)
CREATE POLICY "Service role can do everything"
  ON therapy_sessions
  FOR ALL
  USING (auth.role() = 'service_role');

-- Policy: Allow anonymous users to read their own sessions
-- This allows the frontend to read sessions when using anon key
CREATE POLICY "Anonymous users can read sessions"
  ON therapy_sessions
  FOR SELECT
  USING (true); -- Allow reading all sessions (adjust based on your security needs)

-- Policy: Allow anonymous users to insert sessions
CREATE POLICY "Anonymous users can insert sessions"
  ON therapy_sessions
  FOR INSERT
  WITH CHECK (true); -- Allow inserting sessions

-- Policy: Allow anonymous users to update their own sessions
CREATE POLICY "Anonymous users can update sessions"
  ON therapy_sessions
  FOR UPDATE
  USING (true)
  WITH CHECK (true); -- Allow updating sessions
```

#### Create Updated At Trigger

```sql
-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at on row update
CREATE TRIGGER update_therapy_sessions_updated_at
  BEFORE UPDATE ON therapy_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

### 3.3 Verify Table Creation

1. Go to **Table Editor** in the left sidebar
2. You should see the `therapy_sessions` table
3. Click on it to view the structure

---

## 🔒 Step 4: Configure Security (Optional)

### 4.1 Adjust RLS Policies for Production

For production, you may want to restrict access based on user authentication. The current policies allow full access for simplicity. To implement user-based access:

1. Set up Supabase Authentication
2. Modify RLS policies to check `auth.uid()`
3. Update your application to use authenticated users

Example secure policy:

```sql
-- Example: Only allow users to access their own sessions
CREATE POLICY "Users can only access their own sessions"
  ON therapy_sessions
  FOR ALL
  USING (auth.uid()::text = user_id);
```

### 4.2 API Key Security

- **Anon Key**: Safe to expose in frontend (public)
- **Service Role Key**: ⚠️ **NEVER** expose to client-side code
  - Only use in backend/server-side code
  - Only use in Next.js API routes (server-side)

---

## ✅ Step 5: Test the Connection

### 5.1 Test from Backend (Python)

Create a test file `test_supabase_connection.py`:

```python
import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("❌ Supabase credentials not found in environment variables")
    exit(1)

try:
    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
    
    # Test: List sessions
    response = supabase.table("therapy_sessions").select("*").limit(1).execute()
    
    print("✅ Supabase connection successful!")
    print(f"✅ Found {len(response.data)} sessions")
    
except Exception as e:
    print(f"❌ Connection failed: {e}")
```

Run it:

```bash
cd friday_jarvis
python test_supabase_connection.py
```

### 5.2 Test from Frontend (TypeScript)

You can test from the browser console after setting up your frontend:

```typescript
const supabaseUrl = 'YOUR_SUPABASE_URL';
const supabaseKey = 'YOUR_ANON_KEY';

fetch(`${supabaseUrl}/rest/v1/therapy_sessions?select=id&limit=1`, {
  headers: {
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`
  }
})
  .then(res => res.json())
  .then(data => console.log('✅ Connection successful!', data))
  .catch(err => console.error('❌ Connection failed:', err));
```

---

## 📝 Step 6: Environment Variables

### 6.1 Backend (.env)

Add to `friday_jarvis/.env`:

```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_KEY=your-service-role-key-here
```

### 6.2 Frontend (.env.local)

Add to `terapist/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

⚠️ **Important**: 
- `SUPABASE_SERVICE_ROLE_KEY` is used in API routes (server-side only)
- Never expose the service role key to the browser/client

---

## 📊 Database Schema Reference

### therapy_sessions Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | BIGSERIAL | Primary key, auto-incrementing |
| `user_id` | TEXT | User identifier (default: 'default_user') |
| `timestamp` | TEXT | Human-readable timestamp |
| `session_summary` | TEXT | AI-generated session summary |
| `key_insights` | JSONB | Array of key insights |
| `identified_traumas` | JSONB | Array of identified trauma patterns |
| `emotional_patterns` | JSONB | Array of emotional patterns |
| `recommendations` | JSONB | Array of recommendations |
| `session_number` | INTEGER | Session number (therapy sessions only) |
| `phase` | TEXT | Therapeutic phase (intake, skill_building, deep_dive, transition) |
| `status` | TEXT | Session status (pending, complete, active, archived) |
| `session_type` | TEXT | Session type (therapy, chat) |
| `status_reason` | TEXT | Reason for status (AI-generated) |
| `created_at` | TIMESTAMPTZ | Creation timestamp (auto) |
| `updated_at` | TIMESTAMPTZ | Last update timestamp (auto) |

### JSONB Fields Format

**key_insights:**
```json
["Insight 1", "Insight 2", "Insight 3"]
```

**identified_traumas:**
```json
[
  {
    "type": "Childhood trauma",
    "description": "Description here",
    "severity": "Medium"
  }
]
```

**emotional_patterns:**
```json
["Pattern 1", "Pattern 2"]
```

**recommendations:**
```json
["Recommendation 1", "Recommendation 2"]
```

---

## 🔍 Troubleshooting

### Issue: "Table does not exist"

**Solution:**
- Make sure you ran the SQL migration script
- Check that you're connected to the correct project
- Verify table name is `therapy_sessions` (not `therapy_session`)

### Issue: "Permission denied" or "Row Level Security violation"

**Solution:**
- Check that RLS policies are created
- Verify you're using the correct API key (service role for backend)
- Check the RLS policies in Supabase dashboard (Authentication → Policies)

### Issue: "Connection refused" or "Network error"

**Solution:**
- Verify `SUPABASE_URL` is correct (should start with `https://`)
- Check your internet connection
- Verify project is not paused (Supabase pauses free projects after inactivity)

### Issue: "Invalid API key"

**Solution:**
- Double-check the API key is correct (no extra spaces)
- Verify you're using the right key:
  - Anon key for frontend reads
  - Service role key for backend operations
- Regenerate keys if needed (Settings → API → Reset)

### Issue: JSONB field errors

**Solution:**
- Ensure JSONB fields are valid JSON arrays
- Use empty array `[]` instead of `null` for empty fields
- Check JSON structure matches expected format

---

## 🔄 Resetting the Database

If you need to start fresh:

1. Go to **SQL Editor**
2. Run:

```sql
-- ⚠️ WARNING: This will delete all data!
DROP TABLE IF EXISTS therapy_sessions CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;
```

3. Run the migration script again

---

## 📚 Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Python Client](https://github.com/supabase/supabase-py)
- [PostgreSQL JSONB Documentation](https://www.postgresql.org/docs/current/datatype-json.html)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)

---

## ✅ Checklist

- [ ] Supabase project created
- [ ] API keys copied
- [ ] Database schema created (`therapy_sessions` table)
- [ ] Indexes created
- [ ] RLS enabled and policies created
- [ ] Updated_at trigger created
- [ ] Backend environment variables configured
- [ ] Frontend environment variables configured
- [ ] Connection tested from backend
- [ ] Connection tested from frontend

---

## 🆘 Need Help?

If you encounter issues:

1. Check the [Troubleshooting](#-troubleshooting) section above
2. Review Supabase logs (Dashboard → Logs)
3. Verify all environment variables are set correctly
4. Check the project's main README for additional setup information

---

Built with ❤️ for mental health awareness and support.

