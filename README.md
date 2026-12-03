# Voice support prototype

An experimental voice application combining a Python LiveKit agent with a
Next.js web interface and optional Supabase session storage.

## Project structure

- `friday_jarvis/`: Python agent, prompts, tools, and service integrations.
- `terapist/`: Next.js/React frontend derived from the LiveKit starter.
- `docs/LEGACY-README.md`: original setup and design notes, retained for context.

## Setup

Use a separate Python virtual environment and install `friday_jarvis/requirements.txt`.
Configure your own LiveKit and model-provider credentials locally. Install the
frontend dependencies in `terapist/`, then follow that directory's scripts and
setup notes. External services, model access, and platform tooling are required;
the repository does not include working credentials.

## Verification status

The portfolio audit syntax-checked 11 Python files with no syntax errors.
That check does not verify dependency compatibility, frontend builds, voice calls,
model output, memory, email, or database integrations. End-to-end behavior remains
unverified. Some integration scripts can contact external services or send email;
review them before running and use test accounts.

This is a software prototype. It has no clinical validation and should not be
presented as a professional care service. Generated content and stored sessions
may be sensitive. Use explicit consent and protect local/service data.
