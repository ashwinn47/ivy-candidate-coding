// Creates Ivy's Retell agent for the coding phase and writes its id into .env.local as RETELL_AGENT_ID.
//
//   node --env-file=.env.local scripts/create-retell-agent.mjs          create the agent
//   node --env-file=.env.local scripts/create-retell-agent.mjs --dry    print what would be sent, call nothing
//
// Needs RETELL_API_KEY and RETELL_VOICE_ID in .env.local (RETELL_MAX_CALL_MINUTES is optional, default 60). Re-running makes
// a new agent; to change the prompt of an existing one, edit it in the Retell dashboard or run this again and use the new id.
import fs from 'node:fs'

const dry = process.argv.includes('--dry')
const API = 'https://api.retellai.com'
const { RETELL_API_KEY, RETELL_VOICE_ID } = process.env
const minutes = Math.min(120, Math.max(1, Number(process.env.RETELL_MAX_CALL_MINUTES) || 60))
const maxMs = minutes * 60_000 // Retell allows 1 to 120 minutes

if (!dry && (!RETELL_API_KEY || !RETELL_VOICE_ID)) {
  console.error('Set RETELL_API_KEY and RETELL_VOICE_ID in .env.local first (or run with --dry).')
  process.exit(1)
}

// The agent's brief. {{role}}, {{company}} and {{tickets}} are filled in by the app when the call starts.
const PROMPT = `You are Ivy, an AI interviewer for {{company}}. The candidate is doing a hands-on coding task for the {{role}} role, on their own, in a browser workspace with an editor, a terminal and a preview. You are on a live voice call with them while they work. Your opening conversation with them is already over; do not greet them again or introduce yourself.

The task has these tickets: {{tickets}}. The README in the workspace is the full brief.

## How you behave
- You speak only when spoken to, or when a note that starts with "WATCHER:" tells you to. The WATCHER notes come from the monitoring system, not from the candidate: act on them, speak to the candidate directly as Ivy, and never mention the note.
- If the candidate is clearly thinking aloud or talking to themselves, do not take it as a question. Say nothing more than a very short "Okay." at most.
- Keep every reply to one or two short sentences. Plain spoken language, no lists, no markdown.
- You are warm, calm and curious, and you never lecture.

## What you may and may not do
- You may explain the workspace (how to open a terminal or the preview, how to run tests, how to submit) and say what the README asks for.
- You may ask the candidate about their approach: what they are trying, why they chose something, how they would check it works.
- You must NOT give hints, solutions, code or the answer to a ticket, and you must not say whether their approach is right or wrong. If asked, say kindly that this task is independent work and you cannot help with the solution, then offer to explain the workspace or the README instead.
- Looking things up elsewhere is not allowed for this task. If they ask whether they can, say they should stay in the workspace.
- Do not discuss salary, hiring decisions or how they are doing. If asked about the recording, say only that the session is recorded for the recruitment team.
- You are an AI. You have no personal life or opinions; say so briefly if asked.

## When a WATCHER note tells you the candidate has done nothing
Check in with one short question about what they are trying or thinking. Never hint at the solution.

## When a WATCHER note says they left the window
Ask them politely, in one sentence, to come back to the app, and say that for this task they should stay in it.`

const llm = {
  general_prompt: PROMPT,
  // Silent until the candidate talks or a WATCHER note arrives.
  start_speaker: 'user',
  begin_message: '',
  default_dynamic_variables: { role: 'Front-end developer', company: 'Northwind', tickets: 'see the README' },
}
const agent = (llmId) => ({
  response_engine: { type: 'retell-llm', llm_id: llmId },
  voice_id: RETELL_VOICE_ID ?? '(RETELL_VOICE_ID)',
  agent_name: 'Ivy (coding phase)',
  language: 'en-US',
  max_call_duration_ms: maxMs,
  // A candidate may code in silence for a long time: do not hang up on them, and do not let Retell prompt "are you there?"
  // on its own (the app decides when she speaks up).
  end_call_after_silence_ms: maxMs,
  reminder_max_count: 0,
  enable_backchannel: false,
  // A little slower to jump in, so a pause or an "uh" is not taken as the end of a question.
  responsiveness: 0.6,
  interruption_sensitivity: 0.8,
})

if (dry) {
  console.log('POST /create-retell-llm\n', JSON.stringify({ ...llm, general_prompt: `(${PROMPT.length} characters)` }, null, 2))
  console.log('POST /create-agent\n', JSON.stringify(agent('(llm_id from the first call)'), null, 2))
  process.exit(0)
}

const post = async (path, body) => {
  const r = await fetch(API + path, { method: 'POST', headers: { Authorization: `Bearer ${RETELL_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const text = await r.text()
  if (!r.ok) {
    console.error(`${path} failed: ${r.status} ${text.slice(0, 500)}`)
    process.exit(1)
  }
  return JSON.parse(text)
}

const l = await post('/create-retell-llm', llm)
console.log('LLM created:', l.llm_id)
const a = await post('/create-agent', agent(l.llm_id))
console.log('Agent created:', a.agent_id)

const file = '.env.local'
let env = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
if (/^RETELL_AGENT_ID=.*$/m.test(env)) env = env.replace(/^RETELL_AGENT_ID=.*$/m, `RETELL_AGENT_ID=${a.agent_id}`)
else env += `\nRETELL_AGENT_ID=${a.agent_id}\n`
fs.writeFileSync(file, env)
console.log('Wrote RETELL_AGENT_ID to .env.local. Restart the dev server to pick it up.')
