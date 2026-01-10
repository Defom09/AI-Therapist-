import logging
from livekit.agents import function_tool, RunContext
import requests
from langchain_community.tools import DuckDuckGoSearchRun
import os
import smtplib
from email.mime.multipart import MIMEMultipart  
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders
from typing import Optional, List, Dict
from datetime import datetime
import json


# Store therapeutic context globally for the session
THERAPEUTIC_CONTEXT = ""


def load_past_sessions_from_file() -> List[Dict]:
    """
    Load past session reports from Supabase database.
    Falls back to file if Supabase is not configured.
    """
    try:
        # Try Supabase first
        from supabase_storage import load_past_sessions_from_supabase
        sessions = load_past_sessions_from_supabase()
        if sessions:
            return sessions
    except ImportError:
        logging.info("supabase_storage not available, trying file fallback")
    except Exception as e:
        logging.warning(f"Supabase load failed, trying file fallback: {e}")
    
    # Fallback to file
    try:
        sessions_file = "therapy_sessions.json"
        if os.path.exists(sessions_file):
            with open(sessions_file, 'r', encoding='utf-8') as f:
                sessions = json.load(f)
                logging.info(f"Loaded {len(sessions)} past sessions from file (fallback)")
                return sessions
        else:
            logging.info("No past sessions file found")
            return []
    except Exception as e:
        logging.error(f"Error loading past sessions from file: {e}")
        return []


def generate_therapeutic_context(past_sessions: List[Dict]) -> str:
    """
    Generate a therapeutic context summary from past sessions.
    This helps the AI provide continuity across sessions.
    """
    if not past_sessions or len(past_sessions) == 0:
        return "This is the client's first session. No previous session data available."
    
    recent_sessions = past_sessions[:3]  # Last 3 sessions
    total_sessions = len(past_sessions)
    
    context = f"# Previous Session History ({total_sessions} total sessions)\n\n"
    
    # Summary of recent sessions
    context += "## Recent Sessions Overview:\n\n"
    for idx, session in enumerate(recent_sessions):
        context += f"### Session {idx + 1} ({session.get('timestamp', 'Unknown date')}):\n"
        summary = session.get('sessionSummary', session.get('session_summary', 'No summary available'))
        context += f"**Summary:** {summary[:200]}...\n\n"
        
        insights = session.get('keyInsights', session.get('key_insights', []))
        if insights:
            context += "**Key Insights:**\n"
            for insight in insights[:3]:
                context += f"- {insight}\n"
            context += "\n"
        
        traumas = session.get('identifiedTraumas', session.get('identified_traumas', []))
        if traumas:
            context += "**Traumas Identified:**\n"
            for trauma in traumas:
                trauma_type = trauma.get('type', 'Unknown')
                severity = trauma.get('severity', 'Unknown')
                context += f"- {trauma_type} ({severity} severity)\n"
            context += "\n"
        
        context += "---\n\n"
    
    # Recurring themes
    context += "## Recurring Themes:\n"
    all_traumas = []
    for session in past_sessions:
        traumas = session.get('identifiedTraumas', session.get('identified_traumas', []))
        all_traumas.extend(traumas)
    
    if all_traumas:
        trauma_types = list(set([t.get('type', '') for t in all_traumas if t.get('type')]))
        context += f"**Ongoing Traumas:** {', '.join(trauma_types)}\n\n"
    
    # Previous recommendations from last session
    if recent_sessions:
        last_session = recent_sessions[0]
        recommendations = last_session.get('recommendations', [])
        if recommendations:
            context += "## Recommendations from Last Session:\n"
            for rec in recommendations[:3]:
                context += f"- {rec}\n"
            context += "\n"
    
    context += "\n**Therapeutic Guidance:** Use this information to provide continuity. "
    context += "Reference previous discussions when relevant, track progress on past issues, "
    context += "and follow up on previous recommendations. However, let the conversation flow "
    context += "naturally - don't force references to past sessions.\n"
    
    return context


def initialize_therapeutic_context(user_id: Optional[str] = None) -> str:
    """
    Initialize therapeutic context at the start of a session.
    Loads past sessions from Supabase (or file fallback) and generates context.
    This should be called before the session begins.
    
    Args:
        user_id: Optional user identifier (for multi-user support)
    """
    global THERAPEUTIC_CONTEXT
    
    logging.info("Loading past sessions from Supabase...")
    past_sessions = load_past_sessions_from_file()  # This now tries Supabase first
    THERAPEUTIC_CONTEXT = generate_therapeutic_context(past_sessions)
    
    logging.info(f"Therapeutic context initialized with {len(past_sessions)} past sessions")
    return THERAPEUTIC_CONTEXT


def get_therapeutic_context() -> str:
    """
    Get the current therapeutic context.
    """
    global THERAPEUTIC_CONTEXT
    return THERAPEUTIC_CONTEXT if THERAPEUTIC_CONTEXT else "No therapeutic context available."

@function_tool()
async def get_weather(
    context: RunContext,  # type: ignore
    city: str) -> str:
    """
    Get the current weather for a given city.
    """
    try:
        response = requests.get(
            f"https://wttr.in/{city}?format=3")
        if response.status_code == 200:
            logging.info(f"Weather for {city}: {response.text.strip()}")
            return response.text.strip()   
        else:
            logging.error(f"Failed to get weather for {city}: {response.status_code}")
            return f"Could not retrieve weather for {city}."
    except Exception as e:
        logging.error(f"Error retrieving weather for {city}: {e}")
        return f"An error occurred while retrieving weather for {city}." 

@function_tool()
async def search_web(
    context: RunContext,  # type: ignore
    query: str) -> str:
    """
    Search the web using DuckDuckGo.
    """
    try:
        results = DuckDuckGoSearchRun().run(tool_input=query)
        logging.info(f"Search results for '{query}': {results}")
        return results
    except Exception as e:
        logging.error(f"Error searching the web for '{query}': {e}")
        return f"An error occurred while searching the web for '{query}'."    

@function_tool()    
async def send_email(
    context: RunContext,  # type: ignore
    to_email: str,
    subject: str,
    message: str,
    cc_email: Optional[str] = None
) -> str:
    """
    Send an email through Gmail.
    
    Args:
        to_email: Recipient email address
        subject: Email subject line
        message: Email body content
        cc_email: Optional CC email address
    """
    try:
        # Gmail SMTP configuration
        smtp_server = "smtp.gmail.com"
        smtp_port = 587
        
        # Get credentials from environment variables
        gmail_user = os.getenv("GMAIL_USER")
        gmail_password = os.getenv("GMAIL_APP_PASSWORD")  # Use App Password, not regular password
        
        if not gmail_user or not gmail_password:
            logging.error("Gmail credentials not found in environment variables")
            return "Email sending failed: Gmail credentials not configured."
        
        # Create message
        msg = MIMEMultipart()
        msg['From'] = gmail_user
        msg['To'] = to_email
        msg['Subject'] = subject
        
        # Add CC if provided
        recipients = [to_email]
        if cc_email:
            msg['Cc'] = cc_email
            recipients.append(cc_email)
        
        # Attach message body
        msg.attach(MIMEText(message, 'plain'))
        
        # Connect to Gmail SMTP server
        server = smtplib.SMTP(smtp_server, smtp_port)
        server.starttls()  # Enable TLS encryption
        server.login(gmail_user, gmail_password)
        
        # Send email
        text = msg.as_string()
        server.sendmail(gmail_user, recipients, text)
        server.quit()
        
        logging.info(f"Email sent successfully to {to_email}")
        return f"Email sent successfully to {to_email}"
        
    except smtplib.SMTPAuthenticationError:
        logging.error("Gmail authentication failed")
        return "Email sending failed: Authentication error. Please check your Gmail credentials."
    except smtplib.SMTPException as e:
        logging.error(f"SMTP error occurred: {e}")
        return f"Email sending failed: SMTP error - {str(e)}"
    except Exception as e:
        logging.error(f"Error sending email: {e}")
        return f"An error occurred while sending email: {str(e)}"

@function_tool()
async def generate_session_report(
    context: RunContext,  # type: ignore
    session_summary: str,
    key_insights: List[str],
    identified_traumas: List[Dict[str, str]],
    emotional_patterns: List[str],
    recommendations: List[str]
) -> str:
    """
    Generate a comprehensive session report for the therapy session.
    
    Args:
        session_summary: Brief overview of what was discussed in the session
        key_insights: List of important insights discovered during the session
        identified_traumas: List of potential traumas identified with their descriptions
        emotional_patterns: List of observed emotional patterns
        recommendations: List of recommendations for future sessions or self-care
    
    Returns:
        A formatted session report as a string
    """
    try:
        # Create timestamp
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        # Build the report
        report = f"""
╔══════════════════════════════════════════════════════════════╗
║            THERAPY SESSION REPORT                            ║
║            Date: {timestamp}                         ║
╚══════════════════════════════════════════════════════════════╝

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 SESSION SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

{session_summary}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💡 KEY INSIGHTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
        for idx, insight in enumerate(key_insights, 1):
            report += f"{idx}. {insight}\n\n"
        
        report += """
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔍 IDENTIFIED TRAUMA PATTERNS ("ECHOES")
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
        if identified_traumas:
            for idx, trauma in enumerate(identified_traumas, 1):
                trauma_type = trauma.get('type', 'Unspecified')
                description = trauma.get('description', 'No description provided')
                severity = trauma.get('severity', 'Unknown')
                report += f"{idx}. [{trauma_type}] - Severity: {severity}\n"
                report += f"   Description: {description}\n\n"
        else:
            report += "No specific trauma patterns identified in this session.\n\n"
        
        report += """
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
😌 EMOTIONAL PATTERNS OBSERVED
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
        for idx, pattern in enumerate(emotional_patterns, 1):
            report += f"{idx}. {pattern}\n\n"
        
        report += """
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✨ RECOMMENDATIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
        for idx, rec in enumerate(recommendations, 1):
            report += f"{idx}. {rec}\n\n"
        
        report += """
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️  IMPORTANT NOTE: This report is generated by an AI therapeutic assistant
and is not a substitute for professional mental health diagnosis or treatment.
Please consult with a licensed mental health professional for clinical advice.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
"""
        
        # Save report to file
        report_filename = f"session_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
        with open(report_filename, 'w', encoding='utf-8') as f:
            f.write(report)
        
        logging.info(f"Session report generated: {report_filename}")
        
        # Also save as JSON for potential programmatic use
        json_filename = f"session_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        report_data = {
            "timestamp": timestamp,
            "session_summary": session_summary,
            "key_insights": key_insights,
            "identified_traumas": identified_traumas,
            "emotional_patterns": emotional_patterns,
            "recommendations": recommendations
        }
        with open(json_filename, 'w', encoding='utf-8') as f:
            json.dump(report_data, f, indent=2, ensure_ascii=False)
        
        return report
        
    except Exception as e:
        logging.error(f"Error generating session report: {e}")
        return f"An error occurred while generating the session report: {str(e)}"

@function_tool()
async def send_session_report_email(
    context: RunContext,  # type: ignore
    to_email: str,
    session_summary: str,
    key_insights: List[str],
    identified_traumas: List[Dict[str, str]],
    emotional_patterns: List[str],
    recommendations: List[str]
) -> str:
    """
    Generate and send a therapy session report via email.
    
    Args:
        to_email: Recipient email address
        session_summary: Brief overview of what was discussed in the session
        key_insights: List of important insights discovered during the session
        identified_traumas: List of potential traumas identified with their descriptions
        emotional_patterns: List of observed emotional patterns
        recommendations: List of recommendations for future sessions or self-care
    
    Returns:
        Status message about email sending
    """
    try:
        # First generate the report
        report = await generate_session_report(
            context,
            session_summary,
            key_insights,
            identified_traumas,
            emotional_patterns,
            recommendations
        )
        
        # Gmail SMTP configuration
        smtp_server = "smtp.gmail.com"
        smtp_port = 587
        
        # Get credentials from environment variables
        gmail_user = os.getenv("GMAIL_USER")
        gmail_password = os.getenv("GMAIL_APP_PASSWORD")
        
        if not gmail_user or not gmail_password:
            logging.error("Gmail credentials not found in environment variables")
            return "Email sending failed: Gmail credentials not configured."
        
        # Create message
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
        msg = MIMEMultipart()
        msg['From'] = gmail_user
        msg['To'] = to_email
        msg['Subject'] = f"Therapy Session Report - {timestamp}"
        
        # Email body
        body = f"""Dear Participant,

Please find attached your therapy session report from {timestamp}.

This report contains:
• Session Summary
• Key Insights
• Identified Trauma Patterns ("Echoes")
• Emotional Patterns Observed
• Recommendations for Your Journey

Please review this report in a safe and comfortable environment. If any content triggers distress, please reach out to your mental health professional.

Remember: This is a tool for self-awareness and growth, not a clinical diagnosis.

Take care,
Your AI Therapeutic Partner
"""
        msg.attach(MIMEText(body, 'plain'))
        
        # Attach the report as a file
        attachment = MIMEText(report, 'plain', 'utf-8')
        attachment.add_header('Content-Disposition', 'attachment', 
                            filename=f'session_report_{datetime.now().strftime("%Y%m%d_%H%M%S")}.txt')
        msg.attach(attachment)
        
        # Connect and send
        server = smtplib.SMTP(smtp_server, smtp_port)
        server.starttls()
        server.login(gmail_user, gmail_password)
        text = msg.as_string()
        server.sendmail(gmail_user, to_email, text)
        server.quit()
        
        logging.info(f"Session report email sent successfully to {to_email}")
        return f"Session report has been sent to {to_email}. Please check your inbox."
        
    except Exception as e:
        logging.error(f"Error sending session report email: {e}")
        return f"An error occurred while sending the session report: {str(e)}"