-- ============================================================================
-- Supabase Database Setup Script
-- AI Voice Therapy Assistant
-- ============================================================================
-- This script sets up the complete database schema for the therapy sessions
-- Run this in the Supabase SQL Editor after creating your project
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Step 1: Create the therapy_sessions table
-- ----------------------------------------------------------------------------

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

-- ----------------------------------------------------------------------------
-- Step 2: Create indexes for better query performance
-- ----------------------------------------------------------------------------

-- Index for user_id lookups (most common query)
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_user_id ON therapy_sessions(user_id);

-- Index for status filtering
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_status ON therapy_sessions(status);

-- Index for session_type filtering
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_session_type ON therapy_sessions(session_type);

-- Index for chronological ordering (most recent first)
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_created_at ON therapy_sessions(created_at DESC);

-- Index for phase filtering
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_phase ON therapy_sessions(phase);

-- Composite index for common query pattern (user + status)
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_user_status ON therapy_sessions(user_id, status);

-- Composite index for common query pattern (user + type + status)
CREATE INDEX IF NOT EXISTS idx_therapy_sessions_user_type_status ON therapy_sessions(user_id, session_type, status);

-- ----------------------------------------------------------------------------
-- Step 3: Enable Row Level Security (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE therapy_sessions ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Step 4: Create RLS Policies
-- ----------------------------------------------------------------------------

-- Drop existing policies if they exist (for re-running the script)
DROP POLICY IF EXISTS "Service role can do everything" ON therapy_sessions;
DROP POLICY IF EXISTS "Anonymous users can read sessions" ON therapy_sessions;
DROP POLICY IF EXISTS "Anonymous users can insert sessions" ON therapy_sessions;
DROP POLICY IF EXISTS "Anonymous users can update sessions" ON therapy_sessions;

-- Policy: Allow service role to do everything (for backend operations)
-- This is used when backend uses service_role key
CREATE POLICY "Service role can do everything"
  ON therapy_sessions
  FOR ALL
  USING (auth.role() = 'service_role');

-- Policy: Allow anonymous users to read all sessions
-- For this application, we allow reading all sessions
-- For production with user authentication, modify this to check auth.uid()
CREATE POLICY "Anonymous users can read sessions"
  ON therapy_sessions
  FOR SELECT
  USING (true);

-- Policy: Allow anonymous users to insert sessions
-- Frontend needs to create pending sessions
CREATE POLICY "Anonymous users can insert sessions"
  ON therapy_sessions
  FOR INSERT
  WITH CHECK (true);

-- Policy: Allow anonymous users to update sessions
-- Frontend needs to update pending sessions after report generation
CREATE POLICY "Anonymous users can update sessions"
  ON therapy_sessions
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Policy: Allow anonymous users to delete sessions (optional, for user management)
-- Uncomment if you want users to be able to delete their own sessions
-- CREATE POLICY "Anonymous users can delete sessions"
--   ON therapy_sessions
--   FOR DELETE
--   USING (true);

-- ----------------------------------------------------------------------------
-- Step 5: Create function to automatically update updated_at timestamp
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- Step 6: Create trigger to automatically update updated_at on row update
-- ----------------------------------------------------------------------------

-- Drop trigger if it exists (for re-running the script)
DROP TRIGGER IF EXISTS update_therapy_sessions_updated_at ON therapy_sessions;

CREATE TRIGGER update_therapy_sessions_updated_at
  BEFORE UPDATE ON therapy_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- Step 7: Add table comment for documentation
-- ----------------------------------------------------------------------------

COMMENT ON TABLE therapy_sessions IS 'Stores AI-generated therapy session reports with comprehensive analysis including insights, traumas, patterns, and recommendations';

COMMENT ON COLUMN therapy_sessions.id IS 'Primary key, auto-incrementing session ID';
COMMENT ON COLUMN therapy_sessions.user_id IS 'User identifier (default: default_user for single-user setup)';
COMMENT ON COLUMN therapy_sessions.timestamp IS 'Human-readable session timestamp';
COMMENT ON COLUMN therapy_sessions.session_summary IS 'AI-generated summary of the session (2-3 paragraphs)';
COMMENT ON COLUMN therapy_sessions.key_insights IS 'JSONB array of key insights identified in the session';
COMMENT ON COLUMN therapy_sessions.identified_traumas IS 'JSONB array of trauma patterns with type, description, and severity';
COMMENT ON COLUMN therapy_sessions.emotional_patterns IS 'JSONB array of recurring emotional patterns';
COMMENT ON COLUMN therapy_sessions.recommendations IS 'JSONB array of personalized recommendations';
COMMENT ON COLUMN therapy_sessions.session_number IS 'Sequential session number (therapy sessions only, null for chat sessions)';
COMMENT ON COLUMN therapy_sessions.phase IS 'Therapeutic phase: intake (1-2), skill_building (3-5), deep_dive (6-7), transition (8+)';
COMMENT ON COLUMN therapy_sessions.status IS 'Session status: pending (in progress), complete (finished), active (ongoing), archived (archived)';
COMMENT ON COLUMN therapy_sessions.session_type IS 'Session type: therapy (structured) or chat (casual)';
COMMENT ON COLUMN therapy_sessions.status_reason IS 'AI-generated reason for the session status';
COMMENT ON COLUMN therapy_sessions.created_at IS 'Timestamp when the session record was created';
COMMENT ON COLUMN therapy_sessions.updated_at IS 'Timestamp when the session record was last updated (auto-updated)';

-- ============================================================================
-- Setup Complete!
-- ============================================================================
-- Verify the setup by running:
-- SELECT * FROM therapy_sessions LIMIT 1;
-- ============================================================================

