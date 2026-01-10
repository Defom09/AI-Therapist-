from dotenv import load_dotenv

from livekit import agents
from livekit.agents import AgentSession, Agent, RoomInputOptions, RunContext
from livekit.plugins import (
    noise_cancellation,
)
from livekit.plugins import google
from prompts import AGENT_INSTRUCTION, SESSION_INSTRUCTION, END_SESSION_INSTRUCTION, CHAT_INSTRUCTION
from tools import (
    get_weather, search_web, send_email, 
    generate_session_report, send_session_report_email,
    initialize_therapeutic_context, get_therapeutic_context
)
from therapeutic_tools import (
    search_past_sessions_for_pattern,
    identify_recurring_themes,
    compare_progress,
    extract_session_entities
)
from therapeutic_phases import (
    get_session_number,
    get_session_phase,
    get_session_phase_instructions
)
from get_pending_session import get_pending_session
import logging

load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class SessionTracker:
    """Track session data for report generation"""
    def __init__(self):
        self.session_start = None
        self.session_end = None
        self.conversation_turns = []
        self.insights = []
        self.traumas = []
        self.emotional_patterns = []
        self.recommendations = []
        
    def add_turn(self, speaker: str, message: str):
        self.conversation_turns.append({
            'speaker': speaker,
            'message': message
        })
        
    def add_insight(self, insight: str):
        if insight not in self.insights:
            self.insights.append(insight)
            
    def add_trauma(self, trauma_type: str, description: str, severity: str):
        self.traumas.append({
            'type': trauma_type,
            'description': description,
            'severity': severity
        })
        
    def add_emotional_pattern(self, pattern: str):
        if pattern not in self.emotional_patterns:
            self.emotional_patterns.append(pattern)
            
    def add_recommendation(self, recommendation: str):
        if recommendation not in self.recommendations:
            self.recommendations.append(recommendation)


class Assistant(Agent):
    def __init__(self, session_tracker: SessionTracker, session_type: str = 'therapy') -> None:
        # Get therapeutic context to enhance agent instructions
        therapeutic_context = get_therapeutic_context()
        
        # Use appropriate base instructions based on session type
        if session_type == 'chat':
            base_instructions = CHAT_INSTRUCTION
        else:
            base_instructions = AGENT_INSTRUCTION
        
        # Enhance base instructions with therapeutic context if available
        enhanced_instructions = base_instructions
        if therapeutic_context and "first session" not in therapeutic_context.lower():
            enhanced_instructions = f"{base_instructions}\n\n# PAST SESSION CONTEXT:\n{therapeutic_context}"
        
        super().__init__(
            instructions=enhanced_instructions,
            llm=google.beta.realtime.RealtimeModel(
            voice="Aoede",
            temperature=0.8,
        ),
            tools=[
                get_weather,
                search_web,
                send_email,
                generate_session_report,
                send_session_report_email,
                search_past_sessions_for_pattern,
                identify_recurring_themes,
                compare_progress,
                extract_session_entities
            ],

        )
        self.session_tracker = session_tracker
        


async def entrypoint(ctx: agents.JobContext):
    # Initialize session tracker
    session_tracker = SessionTracker()
    
    # Load and initialize therapeutic context from past sessions
    logger.info("Initializing therapeutic context...")
    therapeutic_context = initialize_therapeutic_context()
    
    # Check for pending session to detect session type
    pending_session = get_pending_session()
    session_type = "therapy"  # Default
    is_chat_session = False
    
    if pending_session:
        session_type = pending_session.get("session_type", "therapy")
        is_chat_session = session_type == "chat"
        logger.info(f"Pending session found: type={session_type}, number={pending_session.get('session_number')}, phase={pending_session.get('phase')}")
    else:
        logger.info("No pending session found, defaulting to therapy session")
    
    # Determine session number and phase (only for therapy sessions)
    session_number = None
    session_phase = None
    phase_instructions = ""
    
    if not is_chat_session:
        # Therapy session - use phase system
        session_number = get_session_number()
        session_phase = get_session_phase(session_number)
        phase_instructions = get_session_phase_instructions(session_number)
        logger.info(f"Therapy Session {session_number} - Phase: {session_phase.value}")
    else:
        # Chat session - skip phase system
        logger.info("Chat session detected - using casual conversation mode")
    
    if therapeutic_context and "first session" not in therapeutic_context.lower():
        logger.info("Past sessions found - AI will have continuity")
        # Append context to agent instructions
        enhanced_instruction = f"{AGENT_INSTRUCTION}\n\n# PAST SESSION CONTEXT:\n{therapeutic_context}"
    else:
        logger.info("No past sessions - this is a first session")
        enhanced_instruction = AGENT_INSTRUCTION
    
    session = AgentSession(
        
    )

    await session.start(
        room=ctx.room,
        agent=Assistant(session_tracker, session_type),
        room_input_options=RoomInputOptions(
            # LiveKit Cloud enhanced noise cancellation
            # - If self-hosting, omit this parameter
            # - For telephony applications, use `BVCTelephony` for best results
            video_enabled=True,
            noise_cancellation=noise_cancellation.BVC(),
        ),
    )

    await ctx.connect()

    # Start the session with appropriate instructions
    if is_chat_session:
        # Chat session - use casual conversation instructions
        logger.info("Starting chat session (casual conversation mode)...")
        session_instruction = CHAT_INSTRUCTION
        if therapeutic_context and "first session" not in therapeutic_context.lower():
            session_instruction += f"\n\n# PAST SESSION CONTEXT:\n{therapeutic_context}"
    else:
        # Therapy session - use structured phase instructions
        logger.info(f"Starting therapy session (Phase: {session_phase.value})...")
        session_instruction = f"{SESSION_INSTRUCTION}\n\n{phase_instructions}\n\n"
        if therapeutic_context:
            session_instruction += f"{therapeutic_context}\n"

    await session.generate_reply(
        instructions=session_instruction,
    )
    
    # Monitor for session end events
    # The session will track conversation and insights throughout
    # When the user signals to end, the agent will generate the report
    
    # Handle session lifecycle
    @ctx.room.on("participant_disconnected")
    async def on_participant_disconnect(participant):
        logger.info(f"Participant disconnected: {participant.identity}")
        # Could trigger report generation here if needed


if __name__ == "__main__":
    agents.cli.run_app(agents.WorkerOptions(entrypoint_fnc=entrypoint))