# Ivy candidate, stage variant

The candidate side of the Ivy project task, after Mani's 12 Nov review: the assessment opens on a central stage, not the side view. Ivy presents one thing at a time as she speaks (title, the task, the seven steps, what is recorded, the README section by section with the rest dimmed, the preview zoomed on the bug), components fade in and out, the candidate's own camera sits in the corner and Ivy is an orb with her level. Then the stage gives way to the Crucible-shaped sandbox (channel with Ivy, editor, files) and the short walkthrough runs. Built on `ivy-candidate-crucible` v14.

The task runs from scratch as seven steps Ivy can see finish: `npm install`, `npm run dev`, `npm test`, fix the Active filter, add `toggleTodo`, commit, submit. The sandbox starts with nothing installed and no dev server; tests and the Preview unlock as the candidate gets there. After each step Ivy checks in with the next one; the steps card in the channel marks the current step. `npm test` really runs in the browser, the Preview renders the app from the candidate's code.

## Run

```
npm install
npm run dev        # http://localhost:4212
```

`http://localhost:4212/?demo` plays the whole session on its own after one click on Join. `?at=task` opens straight into the unlocked sandbox, `?at=wrap` at the four questions.

## Voice

Two engines behind `/api/tts`: ElevenLabs when `ELEVENLABS_API_KEY` is set, else Azure Speech Neural (free tier, 500K characters a month) when `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` are set; `AZURE_SPEECH_VOICE` picks the voice (default `en-IN-NeerjaNeural`). Copy `.env.example` to `.env.local` and paste the keys. Without either the browser's own voice speaks. The dev server reads the keys at start, so restart it after a change. On Vercel set the same names as environment variables.

## Layout

- `src/Stage.tsx`: the central stage, its slides and the README renderer with section focus.
- `src/Session.tsx`: the script (brief, seven-stop tour, task, four explain questions), the rail, the `ws/ivy-task` channel (call row, thread, pinned tasks, composer), Join gate, submit dialog, done page.
- `src/Workspace.tsx`: the sandbox, working end to end. Tabs with a split view and a Replit-style new tab launcher (Terminal, Preview, Changes, Problems, Search, Outline, Find a file, New file, New folder, recent files). Files pane with folders, create, rename and delete (inline, context menu, starter files protected), search across files, outline, quick open (⌘P). Git: staging, commits, history, side by side diffs, and `git status | diff | add | commit | log` in the terminal. Numbered terminals with history, `ls`, `cat`, `touch`, `mkdir`, `rm`, `npm test`, `npm run dev`. Preview with reload, phone width and a window of its own. Problems from parse errors and failing tests. Status row with Ln/Col, autosave time, problem and change counts, word wrap.
- `src/git.ts`: snapshots, change detection, LCS line diff, unified diff output.
- `src/Preview.tsx`, `src/task.ts`, `src/speech.ts`: unchanged from the Replit variant.

References: Crucible screenshots from Aswin, 12 Nov 2026 (sandbox editor, terminal, files pane, channel with composer).
