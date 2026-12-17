# Ivy candidate, stage variant

The candidate side of the Ivy project task, after Mani's 12 Nov review: the assessment opens on a central stage, not the side view. Ivy presents one thing at a time as she speaks (title, the task, the seven steps, what is recorded, the README section by section with the rest dimmed, the preview zoomed on the bug), components fade in and out, the candidate's own camera sits in the corner and Ivy is an orb with her level. Then the stage gives way to the Crucible-shaped sandbox (channel with Ivy, editor, files) and the short walkthrough runs. Built on `ivy-candidate-crucible` v14.

The task runs from scratch as seven steps Ivy can see finish: `npm install`, `npm run dev`, `npm test`, fix the Active filter, add `toggleTodo`, commit, submit. The sandbox starts with nothing installed and no dev server; tests and the Preview unlock as the candidate gets there. After each step Ivy checks in with the next one; the steps card in the channel marks the current step. `npm test` really runs in the browser, the Preview renders the app from the candidate's code.

## The opening call and the way into the workspace (v38 to v49)

This section describes the call as it was up to v80, with Ivy on video. From v81 she is an agent with no face: see "Ivy as an agent (v81)" below.

The session opens as a call, not on the code. After Join, Ivy is on video (the same talking clip and still frame the plan builder's preview uses, `public/avatars/ivy-talk.mp4` and `ivy-idle.jpg`) filling the stage from edge to edge, with the candidate's own picture over the bottom right corner of her tile, in the shape of their camera's picture; a red dot, the word Recording and the running time sit at the right end of the line above her; her words run as captions under her, and the candidate answers in one row under her question (mic, the words as they are spoken or typed, Send).

When she turns to the code, the call goes straight into the workspace. Ivy becomes voice only: her video closes in on her face and shrinks into the round avatar on her tile at the head of the channel, and the candidate's tile takes its place beside it. Neither floats over anything. The workspace comes up with the README open in the editor and everything else blurred. Ivy explains the README first; then each part clears as she names it and stays clear: the thread and the message box, the files, then the steps, the other tabs and the bar at the bottom.

`src/IvyVideo.tsx` holds the video avatar and the small face avatar; the tiles' places are in `callBoxes` in `src/Stage.tsx`; the call section and the walkthrough are in `src/Session.tsx`; the blur is `.part-off` and `.part-rv-off` in `src/index.css`.

## Run

```
npm install
npm run dev        # http://localhost:4212
```

`http://localhost:4212/?demo` plays the whole session on its own after one click on Join. `?at=task` opens straight into the unlocked sandbox, `?at=wrap` at the four questions.

## Voice

Two engines behind `/api/tts`: ElevenLabs when `ELEVENLABS_API_KEY` is set (voice "Jessica" since v250, model `eleven_v3` since v251), else Azure Speech Neural (free tier, 500K characters a month) when `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` are set; `AZURE_SPEECH_VOICE` picks the voice (default `en-IN-NeerjaNeural`). Copy `.env.example` to `.env.local` and paste the keys. Without either the browser's own voice speaks. The dev server reads the keys at start, so restart it after a change. On Vercel set the same names as environment variables.

## The lobby (v50, v51)

The lobby was removed in v82: Ivy guides the set-up in conversation (see "Set-up, guided by Ivy (v82)"). This section is kept as the record of what it was.

Before the call there is a lobby, built from the Interview Rooms lobby in Figma (file `lQ1tIyNmElefY5jsAK3sNt`, page Lobby, frame Pre-Joining with the Recording consent card state). It replaces the old "Ivy is ready" Join card. `src/Lobby.tsx` holds it; the icons are the Figma assets in `src/assets/lobby/`.

- Left, device settings: Video, Microphone and Speaker fields list the real devices from the browser. Picking a camera restarts the stream on that camera. Under the microphone a row of bars shows the live input level. Play sound plays a short chime on the chosen speaker.
- Right, preview: the candidate's own camera, the same stream the call uses after Join. Under it the recording consent checkbox, then Mic and Camera, and Join Interview. Join stays disabled until the checkbox is ticked.
- Mic and Camera carry over: joining with the camera off shows initials in the call, joining muted starts the session muted.
- Under the card: "Trouble with your devices?" and the Ask Alvy button.

The Effects button and its popover from the Figma design were removed in v51 at Aswin's request. Not real yet: the chosen microphone only drives the level bars (speech to text uses the browser's default microphone), and Ask Alvy does nothing. The other card states in Figma (Testing microphone, Devices blocked, Device switch failed, Permission needed) are not built.

## One chat for the call and the workspace (v51)

The channel on the right is there from the first hello. On the call it shows the thread and the message box only: Ivy's words stream into the thread as she speaks, the same way they do beside the editor, and the candidate answers in the message box (spoken words land there, or they type). The caption card, the question and answer card and the "what you said" card under Ivy's tile are gone, so her tile takes the full height of the stage. When the workspace comes up the channel stays where it is; the call section opens at its head as the two tiles land, and the Progress row appears.

In the workspace walkthrough the thread and the message box are never blurred. The rest of the workspace still clears part by part as Ivy names it.

## Tessera Real-Time components (v52)

The call's tiles and the recording indicator are the Tessera Real-Time components, in `src/RealTime.tsx`, built from the Figma file Tessera Real-Time (`hDZvTUpnoVwhLDLafSN9GE`): Video Tile (node 4:503), its Name Tag (node 64:145) and the Timer (node 13:440, which is the Tessera Candidate Timer/Real Time, size sm, Live MM:SS).

- Video Tile: radius 8, 1px border-subtle, the picture fills it. Speaking shows as the 2px interactive-link border (the library's speech indicator); the level bars on the tiles are gone. Camera off shows bg-muted with the purple initials avatar. Used for Ivy on the call, the candidate's picture over her tile, and both tiles at the head of the channel. Ivy's channel tile is the camera-off tile with her picture as the avatar.
- Name Tag, Medium: name alone for Ivy, name plus microphone for the candidate (slashed when muted).
- Timer: the red live glyph and the running time replace the dot and the word Recording on the call. Since v70 the workspace's bottom bar shows the same timer in place of its red dot and clock.

Left out on purpose: the name tag's signal icon and More button (nothing behind them here). The tag's own microphone glyph is drawn about 5 px tall, too small to read, so since v55 both microphone glyphs come from the lobby design, white at 14: solid when on, slashed when muted. The browser's own picture-in-picture button on the videos is turned off (`disablePictureInPicture`). Tiles smaller than the library's S size (172 high) take a 40 avatar.

## Leave (v53)

Leave is the Tessera Console Button, Type Tertiary Color, Destructive, leading icon (Figma file `mGQAm9FpYGYxP19gcnc1as`, node 2217:5653): red label and icon on no fill, error-surface on hover, error-subtle on click. It sits at the right end of the channel header, on the call and in the workspace, and in the bottom bar while the channel is hidden. The icon is the hang-up glyph; the library draws a left arrow as the placeholder in that slot. `TsrButton`'s `tertiary-destructive` style was brought in line with the library (text-on-secondary-destructive, click state).

## Tessera pass (v54)

Aswin asked to apply Tessera to the candidate side coding app. The app already ran on Tessera tokens and type styles, so the drift audit (the Tessera skill's `audit-code.mjs`) found little: 14 findings in app code. The real gap was components, so this pass swaps hand-built parts for the library's components, read from `Exp/tessera-library` and the Figma files.

- **Page Header** (Real-Time, 878:411) on the call: 60 high, the live timer first, then the title "{role} interview · {company}" in H4. It replaces the loose context line. It spans the stage only, not the chat, so the chat does not jump when the workspace comes up.
- **Push Pane Header** (Real-Time, 878:412) on the chat: 8 left and 4 right, title in H5, the company as a gray chip, Leave as its one action. The library draws it 44 high; since v56 its height follows the header beside it, 60 next to the Page Header on the call and 45 next to the workspace's top strip (the strip went from 40 to 45 in v65: a 36 button, 4 above and below, and the hairline), so the hairlines meet in one line. It eases between the two as the workspace comes up.
- **Chat bubbles** (Tessera Chat, Recipient and Sender): radius 12, padding 10, P2; Ivy on Zinc 200 with her picture and a header, the candidate on Blue 100 at the right.
- **Chat input** (Tessera Chat, Input / Text with border) was applied in v54 and removed again in v57, when the chat became voice only.
- **Modal** (Console, 303:30146) for Leave and Submit: 480 wide, padding 20, H3 heading, close button, footer 12 apart, 75% overlay, Esc closes, focus is held inside and goes back to the opener.
- **Button** (Console): Run tests, Submit, Commit, Proceed, Stay, Keep working and the two confirm buttons are `TsrButton` now; a Primary Destructive type was added for the Leave confirm.
- Motion: the tile travel and the walkthrough fades are 300 ms (were 400), inside the Tessera scale. The handoff timer went from 700 to 600 ms to match.
- Colour: the raw grey behind Ivy's picture is bg-elevated now.

Left as they are, on purpose: the lobby's 5 px bar gap and the chat input's 18 px bottom padding (both as drawn in Figma), the white behind the candidate's app preview, Roboto Mono for code, the name tag's Zinc 900 at 80% (as drawn), the played candidate's pointer speed, and `starter.ts` (the candidate's sample project, not app chrome).

Not done in this pass:

- Icons are still the outline set behind `Fa`, an earlier decision, because Font Awesome 6 Free has few outline glyphs. Tessera asks for Font Awesome.
- The workspace keeps its editor chrome (file tree, editor tabs, terminal, status row, bottom bar). 44 hand-built buttons remain there; most are tree rows, tabs and menu rows, not Tessera Buttons.
- The lobby device fields, the Progress row, the Tests pane, the done page and the phone page were not reworked.
- Real-Time Dock and Vertical Strip are not used; nothing in this app needs them yet.

## Voice only, and the call's controls (v57, v58, v61)

Since v132 the chat takes typed text as well, and Leave is at the top right only (see the section on the 25 November review). What follows is how it was before. The chat has no message box. Under the thread there are four controls, Tessera Icon Buttons: Mic, Camera and Raise hand on the left, Settings at the far right.

- The candidate answers by voice. While Ivy listens and the mic is on, speech to text runs (Chrome and Edge): the words show in the thread as the candidate's bubble while they speak, and two seconds of quiet sends the answer. Where the browser has no speech to text, the microphone's level is used instead: once they have spoken and then been quiet for two seconds, the turn ends and the thread shows "Answered by voice." While Ivy listens the thread says "Ivy is listening", or "You are muted".
- Camera turns the candidate's picture off and on; off shows the initials avatar on their tile.
- Settings opens the device settings from the lobby (camera, microphone with level, speaker with test sound) in a Tessera Modal.
- Raise hand asks for the floor, at any point of the session (v61). A hand shows on the candidate's name tag. Ivy answers at once if she is not speaking, else right after the line she is on: "Yes, {name}, go ahead", then she listens; during the task a how-to question opens the matching help page, anything else she notes, and the script goes on from where it was. Lowering the hand while she listens withdraws it. The button is off only while Ivy is already listening to the candidate, and a raised hand comes down when she turns to listen.
- Camera off for more than five seconds (v61): Ivy asks for it to be turned on, once per time it is off, at once or right after the line she is on.
- The session holds while the camera is off (v73). Ivy never starts a new line with the camera off, and after she has asked she takes no answer either: the chat shows "Turn your camera on to continue" where it would say she is listening. When the camera is back on she says "Thank you. Let us continue." and picks up where she was. The workspace itself stays usable during the hold.

Ivy's walkthrough line about the call now says to raise a hand instead of typing in the box.

## Files pane and the Changes tab (v60)

- The files pane's top strip has Files, Outline and Changes. The search icon is gone from it, since Find a file sits right under the strip; search in files still opens from the new tab page and with Shift Command F.
- Changes uses a source control glyph as an IDE draws it (a trunk between two commits with a branch joining), in the strip, on its tab, in the status row and on the new tab page. It used to be the share glyph.
- Changes has a toggle: Changes (what is changed now, stage and commit) and History. Since v71 it opens in the files pane itself, as a view beside Files and Outline, not as an editor tab; the links in the status row, the bottom bar and the new tab page open that same view. A changed file still opens its diff in the editor.
- History lists every change to the code, newest first, with who made it: the project as it came is Ivy's, edits are the candidate's. It grows as they work: edits (keystrokes in one file within five seconds count as one, with lines added and removed), files created, renamed and deleted, and commits. A file name opens the file. `Workspace` takes an `author` prop for the day Ivy writes code herself; today only the project setup is hers.

## Tabs (v62 to v64)

- A tool picked on the new tab page opens in a tab of its own. If Preview or Problems is open already, a second copy opens (Preview 2) instead of jumping to the first; Terminal always did. Recent files on that page still go to their open tab, since one file has one editor.
- The new tab page lists the tools and the recent files. The Files, New file and New folder rows are gone; those live in the files pane.
- When the tabs do not fit, an arrow shows at each end that has more, over a fade; it scrolls the strip that way. The open tab is kept in view, and New tab stays put after the strip.

## Progress banner, breadcrumb and blame (v66 to v68)

- Progress is a light grey banner across the chat, not a card. Since v69 the two tiles sit under it and over the controls, so the chat reads header, thread, Progress, tiles, controls; the tiles travelling in from the call land there. Clicking it still opens the steps. It has no chevrons, and neither do the steps.
- In the editor's breadcrumb the symbol name has its chevron 4 px after it and opens a menu of the file's symbols. It was a native select as wide as its longest entry, which left a gap.
- Blame: beside the line the cursor is on, the editor shows who wrote it and when, as an IDE does ("Ivy, 12 min ago", "Ashwin Nair, just now"). Lines that came with the project are Ivy's, timed from the setup; the candidate's lines take the time of the edit in the History that wrote them.

## Ivy's sound (v72)

Ivy is muted by default on every load: her lines still run at speaking pace and show in the chat, and her tile still shows the speech border, but there is no sound. The only way to turn the sound on is the mute control in the presenter's bar (press v). The choice holds until the page is reloaded.

## Words typed as Ivy says them (v75)

From the 20 November review: text must be typed as Ivy speaks, not after she has spoken.

- A word shows in the chat at the moment she starts saying it, whole. The line never stops in the middle of a word.
- Her line opens with her first word. There is no empty bubble while the clip is on its way.
- With ElevenLabs the moments are the engine's own: `/api/tts` asks for the clip with timestamps and sends the sound and the time of every character as JSON (`vite.config.ts`, `api/tts.js`); `timedMarks` in `src/speech.ts` turns them into one moment per word.
- With Azure, the browser voice, or sound off, the moments are worked out from the words (`guessMarks`): a word takes time by its length, with a rest after a comma and a longer one after a full stop, stretched over the clip or over the reading time.

Not tested with a real ElevenLabs clip: the account was out of credits on 23 November. It was tested with a faked reply that carried known timings.

## The landing page (v104; rebuilt in v123 after the 25 November review)

Where the link in the invitation email opens (`src/Landing.tsx`). It is the first thing a candidate sees, and they start from it. v123 takes points 1 to 7 of Mani's review of 25 November.

- **Two halves (v124).** On the left a picture: Tessera's own illustration "Working" (Illustrations file, Repository page, node 240:26820), `public/illustrations/working.svg`. On the right the invitation. Under 820 wide the picture is a short band on top. v123 had put the company's logo there, large, as the review asked; v124 brought the picture back.
- **The company's logo opens the right half** (`src/Brand.tsx`; Northwind is made up, so its mark is too; in the product it is the tenant's logo). It stands where the line "Northwind invites you" stood: the logo says who is inviting. Under it the name of the assessment, and "With Ivy, an AI agent".
- **Two values, each saying what it is:** "Duration" over "60 minutes", and "Invitation expires in 5 days" over the date. Each value is in one size and one weight from its first word to its last (20, medium; v125): before, a large figure stood beside a small unit ("60" and "minutes", the date and "in 5 days"). The days left moved up into the quiet line. "3 tasks" is gone: a candidate does not know what a task is and should not know the count ahead. The date reads with a comma after the day: "Mon, 30 Nov" (v127).
- **No "You need" list (v124).** v123 had a checklist of laptop, browser, microphone and camera with where each stood and an Allow link, as the review asked; v124 took it out. Ivy's set-up asks for the microphone and the camera.
- **Privacy Policy and Terms and Conditions.** To start, the candidate ticks "I agree to the Privacy Policy and the Terms and Conditions". It is always asked and always in these words; it is the legal part and is not written per assessment. Each name opens its text (a stand-in here). Start is always pressable; pressed without the tick, the checkbox is ringed, says what is missing and takes the focus.
- **Biometric consent is a page of its own, right after** (same shell, the logo stays): what this assessment records of the candidate, which comes from how the test is set up (`INVITE.captures` in `src/task.ts`: camera picture, voice, screen and code), a tick to consent, Continue, and "I do not consent", which leads to a page saying the assessment cannot be taken without it and that nothing was recorded, with a way back.
- **Asked once.** Consent is remembered in the browser (`ivy-biometric-consent`). For a candidate who gave it before, Start goes straight to Ivy. The page says nothing about it: v123 had a line "Biometric consent given on" with the date under the first tick, and v128 took it out.
- **From this page to Ivy:** the page fades away slowly, drifting a little to the left, the picture drifting further, as Ivy's screen fades in (about 900 ms; `src/Entrance.tsx`).
- **On a phone:** the page answers to its own width. The one thing to press (Start, then Continue) is big and fixed at the bottom.
- **The invitation has expired:** `?invite=closed` shows the picture greyed, the day it expired and who to write to.
- **Going past it:** `?demo` and `?at=...` open the session directly. Previous in the presenter's bar goes back through the session, not to this page.
- **Made up for the prototype:** the 60 minutes, the five days, the address and the logo.
- Storybook: Candidate app, Landing, 14 stories: the invitation, expired and on a phone; the policy tick (agreed, missed, the policy opened); biometric consent (asked, missed, declined, given before, on a phone); and the move to Ivy three ways.

What it was before, for the record: v105 put an illustration on the left and the consent to recording in one custom line; v106 and v107 took the lines from under three numbers (60 min, 3 tasks, 5 days left) and set the reading order; v118 and v119 made it right on a phone.

## No presenter bar in the pull request (v347)

Prompt: "remove the presenter toggle from the PR"

- The bar that opened on `v` is out of this branch, with everything only it used: its keys (`v`, `n`, `p`), the list of versions (`KindSwitch.tsx`), Previous and Next, pause, the off-path switch, the Delight menu, Skip to the editor, and the moves it played for the candidate. It is out of the other versions too (`src/alt`).
- A version is picked in the address: `?kind=coding4` (the one to look at), `coding`, `coding2`, `coding3`, `conversation`, `whiteboard`, `spreadsheet`; `&look=orb` or `&look=video` for Coding to Coding 3. The choice is no longer kept in the browser.
- `?demo` (the session playing itself) and `?at=` are still there. So is the mute in the conversation's Settings.
- Sections below that mention the bar are the record of earlier versions.

## v345 undone (v346)

Prompt: "undo"

v345 (a Confirm button in the candidate's "Choose your avatar" pane on the call) is taken out: the app is as it was at v344.

## Storybook link republished at v344

Prompt: "update the PR notes and deploy Storybook"

The Storybook at https://ivy-candidate-stage-storybook.vercel.app is at v344 since 17 December 2026 (it was v336): 251 stories, with three new ones for the guide pane ("Choose your guide"). Its voice and Tavus avatar still go through https://ivy-candidate-latest.vercel.app, which is also at v344.

## Each introduces themselves by name (v344)

Prompt: "don't say AI agent. give avatar names and let them introduce themselves by their name"

- "AI agent" is not shown or said anywhere. The set-up opens with "I'm Mia", and the chat's title and the status show the name. The voice alone, and the versions with no avatars to choose, are Mia as well.
- Each avatar's clip opens with its name ("Hi, I'm Raj. This is how I'll sound during your assessment."), recorded again from the Tavus calls. Once chosen, they say "Hi, I'm Raj." and go on.
- The offer is now to choose who takes the candidate through it; the pane's heading is "Choose your guide".
- **Asked outright** whether she is an AI or a person, she says she is software and not a person (`ivyAnswer` in `src/Chat.tsx`). Nothing else in the flow tells the candidate, so whether it has to be said before consent is for legal to decide.

## No "With an AI agent" on the landing page (v343)

Prompt: "Remove this?" (on the round picture and "With an AI agent" under the title)

- The landing page has the title, how long it takes, when the invitation expires, and Start. The candidate is told it is an AI agent in her greeting. The two still pictures only this line used are gone.

## Hear each avatar (v342)

Prompt: "start with the voices and deploy the link" (from the 16 Dec review: clicking an avatar repeats the same line in its own voice)

- A press on one of her avatars plays the same line in its voice, at once: "Hi! This is how I'll sound during your assessment." Her picture and the status show her speaking while it plays, and the microphone waits, so the clip is not taken for an answer.
- The clips (`public/ivys/voice`) are the Tavus voices themselves, recorded once from a call with each face, since joining a call takes seconds and costs minutes. Voice only is the default voice, so it plays Mia's. If a face or its voice changes, its clip has to be recorded again (`src/sample.ts`).
- During her offer on the call, a press stops her line. In the workspace her line goes on in silence under the clip, its words showing.
- Closing the pane stops the clip. Muted in the presenter's bar, nothing plays.

## No Confirm in the avatar panes (v341)

Prompt: "no need for confirm button. if the user selects and closes the side pane, its applied"

- A press puts the avatar on at once, and closing the pane (its close button or Escape) keeps it. That is so for her avatars, for the candidate's characters and for the drawings from the camera, on the call and in the workspace.
- Her video call moves to the new face as the pane closes, once she has finished her line. Changed again before that, only the last one counts.
- During her offer on the call, closing the pane is the answer. "Keep" keeps the one that is on.
- There is no undo: to go back, pick the earlier one.

## No "Ivy" in the flow, and names on the avatars (v340)

Prompt: "no need to mention Ivy anywhere in the flow from landing page till the end. add names to the ivy avatars"

- The candidate no longer sees or hears "Ivy": the landing page, set-up, calls, workspace, help pages, the project's README, tooltips, the tab title and the end. She introduces herself as an AI agent. "Ivy" stays our name for her in the code and in the analytics events.
- **Her avatars have names** on their cards: Mia (the default), Olivia, Raj, and Voice only. A name can be said to pick one. The name of the one she has is used where she has to be called something: the chat's title, "Raj is speaking", her pointer. In voice only, and in the versions with no avatars to choose, it is "AI agent" (`agentName` in `src/ivys.ts`).
- Code that was there at the start is marked Northwind, not Ivy, in the file history and beside each line.

## Ivy alone in the conversation (v339)

Prompt: "No need to show candidate avatar during only conversation"

- On the screens that are only talk (the opening call, and "About your work" and "How it went" after Submit) Ivy is on her own again. The candidate's avatar beside her and the arrows between them, from v333, are gone, with `src/alt/YouDisc.tsx`.
- Their avatar is still chosen on the opening call, and shows where they work: on the trail in Progress, in the chat history and, in the other versions, on the end page. A double click on it there changes it.
- Trying a camera drawing on the opening call rings it in the pane; it no longer shows beside Ivy.

## The pickers are side panes, and voice is a square (v338)

Prompt: "no need to categorize people and voice. Show voice as an orb in a square same as avatars / on double clicking the avatar open the avatars in the side panel. no need for modal"

- **Ivy's looks** are one set of four squares, two to a row: her own face, a woman, a man, and the orb for voice only. The People and Voice only headings and the "Just my voice" label are gone; the squares keep their names for screen readers and on hover (`src/IvyChoice.tsx`).
- **A double click** on Ivy or on the candidate's avatar opens a pane on the right that pushes the page over (`changePane` in `src/Session.tsx`), on the set-up, the calls, the workspace and the end screen. Both dialogs are gone.
- Trying and Confirm work as before. The cross or Escape closes the pane and puts back what they had; a double click on the other one turns the pane over.
- **In the workspace** the files column folds while the pane is open on a window under 1600 wide, and comes back when it closes. Ivy, the trail, the time and Submit stay in view.

## Draw me from my camera, step by step (v337)

Prompt: "go ahead and build it with sample pictures" (Mani, 8 Dec: the candidate's avatar from their camera)

- **The steps**, in the avatar pane in place of the characters (`src/CameraAvatars.tsx`, `CameraView`): **Take your photo** (their camera, large, with an oval for the face) → **three, two, one** → **Use this photo?** (Use this or Retake) → **Pick a style** (six, numbered, shown as each comes in) → Confirm. Nothing is sent before Use this. The arrow at the top goes back to the characters.
- **Said or pressed.** Ivy says one line per step and takes "ready", "use this one", "take another", "number three", "the clay one", "back". A press made while she is talking moves on at once and she goes with it. A drawing pressed is tried on beside her; Confirm keeps it. A number said counts as confirmed.
- **If it goes wrong:** a style that fails is marked "not drawn"; if none comes, she says so and offers Try again or the characters.
- **Where the photo goes** is said under it: "Your photo goes to OpenAI to draw your avatar. It is not used to assess you." Wording to be approved by legal.
- **Sample run.** With no `OPENAI_API_KEY` the prototype shows all of it with an invented person's pictures (`public/avatars/sample`), marked "Sample pictures", and sends nothing; with no camera the sample photo stands in for it. The application build does not offer it without a key. With a key it is the real thing, with nothing else to change.
- The double-click dialog has the same steps; closing it puts back the avatar they had.
- Storybook: Avatar from camera, 8 stories.
- Not checked: a real camera, a real voice, and the image model itself (how good the drawings are and how long they take).

## Storybook link republished at v336

The Storybook at https://ivy-candidate-stage-storybook.vercel.app is at v336 since 10 December 2026 (it was v272): 240 stories. Its voice and Tavus avatar still go through https://ivy-candidate-latest.vercel.app, which is also at v336.

## Try a look, then Confirm (v336)

Prompt: "add confirm button in ivy selection side pane. when I click on each ivy avatar including audio. The ivy avatar in the flow should switch without disrupting the conversation"

- **A press tries the look on Ivy at once**, while she goes on talking: a person shows as their picture in her circle, voice only as the orb. Nothing she says is cut and the script does not move on.
- **Confirm**, at the foot of the "How I look" pane, keeps the look and she says so. Pressed while she is still offering, it is taken when she finishes. Saying a look aloud still counts as confirming it; saying keep puts back the look she had.
- **Her video call follows only after Confirm**, and only once she has finished the line she is on, so a new face never cuts her off. Until the new face joins, its picture stands in.
- The double-click dialog works the same way, with Confirm in its footer; closing it puts back the look she had.
- Not checked: the Tavus face switch with a real call (the pane's browser has no camera or microphone).

## Whose turn, as a pill; voice only is the orb (v335)

Prompts: "Make this more visual" (the "Listening to you" line, bottom left of the call); "in voice add the orb"

- **Whose turn, bottom left of the call**, is now a pill with an icon: orange with a speaker while Ivy speaks (the colour of her aura), blue with a microphone while she waits for the candidate, the microphone filled once they are heard. Words as before. Only on the call (`TurnStatus pill`); the chat's status line is unchanged.
- **Voice only is the orb**, as in the orb versions: on the "Just my voice" card, and as Ivy on the call once it is picked, moving with her voice, blue while she listens. The speaker icon is gone.
- Not checked: dark mode, and the orb moving with a real voice (no audio in the pane).

## Ending the session: exit, debrief, Ivy says goodbye (v334)

Prompt: "Build Ending the session" (Mani, 8 Dec: off-path and exit; Ivy offboards; a debrief, not a form)

- **Wanting out.** Said or typed while at work ("I want to stop here", "can I leave", "I give up", "I'm done"), Ivy steps in once: the candidate can take a minute, ask her how something works, or hand in what they have; the work is saved either way. Submit opens at once with the tasks still open (Submit anyway or Keep working). Said again, Submit just opens again. A note goes in the thread ("asked to stop before submitting"); tracked as Exit Asked.
- **Closing the tab by mistake** while at work, before Submit: the browser asks "Leave site?" first (not in `?demo`).
- **Final submission.** Submit (or the time running out) leads to the full-screen call as before, now with Ivy and the candidate's avatar side by side. Handed in with tasks open, Ivy no longer opens with "Well done": "Thanks, your work is in as it stands."
- **Ivy offboards, on the same call** (Coding 4). After the four questions on the work, the heading turns to "How it went" and Ivy asks two debrief questions: how it went for them (what went well, what they would do differently with more time), and how the session could be better for the next person. A short thanks after each; the answers are kept for the team, not scored (tracked as word counts only). Then what happens next, any questions (passed on to the company), and goodbye. Last screen: "Thanks, <name>", Ivy, and "You can close this window now".
- **No feedback form** in Coding 4 any more (the faces page). Other versions keep it.
- Not checked: spoken answers (no microphone in the pane; tested with typed and presenter answers).

## One Ivy, and whose turn in one place (v333)

Prompt: "build On the call" (Mani, 8 Dec: speaking status in one place; one Ivy only)

- **Whose turn, bottom left.** "Ivy is speaking", "Waiting for your answer" and "Listening to you" sit in one fixed spot, the call's bottom left, whatever else is on screen. They used to sit under her line and move with it (and were hidden while a card showed).
- **One Ivy.** After the pick, the card with a second, small Ivy (an orb) beside the candidate's avatar is gone. The call is now Ivy and the candidate side by side at the centre, the same size, with the two-way arrows between them, for the rest of the opening (greeting to the coding). The aura is on whoever talks: warm round Ivy while she speaks, blue round the candidate's avatar, moving with their microphone, while she waits for them; nothing round the other. New `src/alt/YouDisc.tsx`; `quiet` on Ivy's video drops her aura.
- The heading reads "Getting to know you" while the pair is up.
- **Fixed:** an avatar card pressed while Ivy was still asking was lost; it is now kept and taken when she finishes (as the look pane does since v330).
- Not done: the candidate's avatar from the camera still needs an OpenAI key. Not checked: the candidate's aura moving with a real microphone (the pane has none).

## Say a number to pick your avatar (v332)

Prompt: "Number the characters in candidate avatar selection and ask the candidate to say a number or click"

- Each card in "Choose your avatar" has its number, 1 to 9, in a small white disc top left; the name stays on its foot. The pane's line: "Say its number, or click one."
- Ivy asks: "They are numbered on the right: say a number, or click one." If she does not catch it: "Say a number, like three, or click one on the right." With the camera card: "Say a number, click one on the right, or say camera ..."
- Heard as a number: "three", "3", "number three", "the third", "the second one" (the second, not the first). A name still works.
- Mani, 8 Dec, point 6 ("click or say the number").

## No emoji characters (v331)

Prompt: "remove the 3d emoji"

- The six Fluent Emoji 3D characters (dinosaur, robot, fox, owl, alien, cat) are gone from the "How I look" pane, the double-click dialog and Ivy's disc, with their pictures (`public/ivys/avatar/`) and their Tavus faces in the server allowlist.
- What is left: People (Ivy as she is, a woman, a man) and Voice only. Ivy's offer now says "Another face, or just my voice."
- Mani's "about six avatars" (8 Dec) is open again until there is art for them.

## Ivy offers her looks on the call (v330)

Prompt: "do 1, 2, 4 and 5" (Mani, 8 Dec review: points 1, 2, 4, 5)

- **Ivy first, then the offer.** The landing page is back to v321: Start, consent, the call. No picker before Ivy. Once she has greeted the candidate and said she is an AI, she says she can look different (a person, a character, or just her voice), that it changes nothing in the assessment, and to pick one on the right or say keep. The pane "How I look" pushes in beside her; a press (even while she is still talking), or what is said ("the robot", "just your voice", "keep"). Anything else keeps her. Asked once; then the candidate's own avatar pick follows as before.
- **Two people, six characters, voice only.** People: Ivy as she is, a woman, a man (Tavus Olivia and Raj). Characters: dinosaur, robot, fox, owl, alien, cat, from Microsoft Fluent Emoji 3D (MIT, 256 px, `public/ivys/avatar/`). Voice only: a speaker on her disc.
- **No names.** Every option is Ivy. Cards have no labels (the label is for screen readers only, "Ivy as a robot"); she says "Still me, Ivy, in a new look."
- **One voice source: Tavus.** Each character keeps a Tavus face for its voice (the video is hidden behind the picture), so a pick still costs Tavus minutes. Voice only keeps Ivy's own call. The picked look lives for the session only.
- The double click on Ivy opens the same cards in a dialog, "How Ivy looks".
- Gone: the named landing picker, the five intro clips (`public/ivys/clip/`), Anna and Benjamin.
- Not checked: how the character voices sound, and Safari.

## Each Ivy introduces herself (v329)

Prompt: "make it like the avatars are introducing themselves"

- The card videos are now each face saying "Hi, I'm <name>. I'll be with you for your coding assessment today. Pick me, and let's get started." (about 5 s). Made once with the Tavus video API (`POST /v2/videos`, replica id + script, fast mode) from the same five faces, so the voice is the face's own Tavus voice; cut to 640 wide with `avconvert` into `public/ivys/clip/<id>.mp4` (about 1.1 MB each), replacing v328's preview-clip cuts. Volumes per clip even out their levels.

## See and hear each Ivy before choosing (v328)

Prompt: "play the video as well"

- Pressing a card on "Choose your Ivy" now plays her video in the card, with its sound, for 7 seconds, then her picture comes back. Pressing another stops the first.
- The clips are the first 7 seconds of each face's Tavus preview clip, cut to 640 wide with macOS `avconvert` into `public/ivys/clip/<id>.mp4` (about 1.5 MB each). They replace v327's audio files (`public/ivys/voice`, removed). Each video is started inside the press so browsers let it play with sound.

## Hear each Ivy before choosing (v327)

Prompt: "when I click on each avatar play a sample audio of each"

- On the landing page's "Choose your Ivy", pressing a card picks it and plays about 7 seconds of that Ivy's voice, with a speaker mark on the card while it plays. Pressing another stops the first. Not in the session's Change Ivy dialog, where she is already on the call.
- The audio is the sound track of each face's own Tavus preview clip (`thumbnail_video_url`), cut to mono AAC in `public/ivys/voice/<id>.m4a` (about 200 KB each), with a volume per voice because the clips were recorded at different levels.

## Camera avatars: only when they work, and Ivy offers them (v326)

Prompt: "this looks broken. and ivy doesn't mention about it" (the greyed "From your camera / Not set up yet" card)

- The camera card shows only when it can be used: the camera is on and the server has the image model key. Otherwise the avatar pane is the characters alone, as before v322.
- When it can be used, the card is "Draw me from my camera" with the candidate's live picture in it, not a grey icon.
- Ivy offers it: "Say a name, pick one on the right, or say camera and I will draw you from your camera." Saying camera (or photo, picture, draw, myself) or pressing the card starts the drawing, and she says "Drawing you now, in six styles. It takes about half a minute. Say the style you like, or pick one." A style named while still drawing is waited for.

## Allow buttons back, Ivy points to them (v325)

Prompt: "undo"

- v324 undone: the microphone and camera steps have their Allow buttons again. Ivy's lines now match them: "Press Allow microphone, then choose Allow when your browser asks." (and the same for the camera).

## No Allow button in the set-up (v324)

Prompts: "ivy says your browser will ask permission. but gives me allow button at the bottom", then "i dont want the allow buttom"

- The microphone and camera steps no longer show an Allow button. The browser asks for each device as soon as Ivy gets to it, and she says "Your browser is asking for it: choose Allow." If access is blocked or there is no device, Try again stays.

## Choose your Ivy right after Start (v323)

Prompt: "when clicked on start in landing page i want the next screen for selecting the ivy persona then continue the flow"

- Coding 4: Start opens "Choose your Ivy" straight away. Continue then goes on as before: the consent page if it is needed, otherwise into the call with the chosen Ivy.

## Change Ivy or your avatar, camera avatars, choose your Ivy (v322)

Prompt: "do 4 to 6" (UX-1356 items 4, 5 and 6)

- Double-click Ivy on the call to change her (Coding 4 only): a "Change Ivy" dialog with the five faces. Picking one ends the Tavus call and starts a new one with that face and its voice; Ivy says she is still Ivy in a new look. Her name stays Ivy.
- Double-click your avatar (trail, chat, intro card) to change it: a "Change your avatar" dialog with the camera block and the characters.
- Avatars from your camera: the avatar pane leads with "From your camera". One still from the camera is sent to the OpenAI image model (`gpt-image-1`, `/api/avatar`) in six styles (anime, cartoon, woodcut, comic, watercolour, clay) and the results show as tiles. Needs `OPENAI_API_KEY` in `.env.local` (and in Vercel for the link); without it the block says it is not set up. Each style is one paid image.
- Choose your Ivy (Coding 4): after consent the landing asks the candidate to pick one of five Ivys (Ivy, Olivia, Anna, Raj, Benjamin), each a Tavus face with its own voice. Kept in localStorage `ivy-face`.

## Trail connects to the divider (v321)

Prompt: "connect the trail to the divider"

- A straight lead-in runs from the top of the trail (the divider under the task header) down to where the walk starts, so the trail comes out of the divider instead of beginning in mid-air. Green once the walk has begun, gray before.

## Trail edges: black fade (v320)

Prompt: "make it black shadow in progress"

- The trail's scroll edges keep v319's 40px fade, in black (15% at the edge to clear) instead of the card's surface colour.

## Trail edges fade into the card (v319)

Prompt: "add this type of shadow in trail in progress" (the tab strip's fade)

- The trail's scroll edges no longer have a dark shadow: as in the tab strip, the trail fades into the card's surface colour over 40px along the edge that has more of it (top once scrolled, bottom while there is more below).

## Status chip right-aligned with the switch (v318)

Prompt: "left align chip with switch" then "I mean right align"

- Coding 4's trail header has 8px on the right, as the Progress row does, so the status chip ends exactly where the trail/list switch ends.

## Divider under the Progress header (v317)

Prompt: "add a divider between progress and task"

- Coding 4's progress card: a hairline under the Progress header and switch (padding 8 above and below), in both views; the trail's task header starts 12 below it. The card still keeps one height across views.

## Coding 4 progress card keeps one height in both views (v316)

Prompt: "keep the progress card ht fixed when switched"

- The card's body (under the Progress header and switch) has one aspect ratio, `W / (VIEW + BODY_HEAD)`: the trail's header plus two rows of the trail. The trail's window and the list each fill it and scroll for the rest, so switching views (or opening and closing groups) never changes the card's height. Checked at 1440x900 (322px both) and 1280x720 (297px both).

## Coding 4 list without the progress line (v315)

Prompt: "no need for this" (the grey line of pieces at the top of the list)

- Coding 4's list view has no line at the top: the Progress header, then the groups. ProjectMap gets `line` (default on); other versions unchanged.

## Coding 4 list numbers under the group ring (v314)

Prompt: "align the numbers with top icon"

- In Coding 4's list view the subtask numbers (1.1, 1.2...) are centred under the group's ring (row padding 8, number column 24, centred). Other versions keep their right-aligned numbers.

## Coding 4 list view is the earlier progress list, with the avatar on the subtask in hand (v313)

Prompt: "use the same list view for progress as before. when a task is in progress, show the candidate avatar to its icon"

- Coding 4's list view is ProjectMap again (the line of pieces, groups with fill rings, numbered subtasks with their marks), under the card's Progress header and switch; v312's own list is gone. The first group reads "Task", as on the trail.
- The candidate's avatar (initials on blue when none was picked) takes the place of the in-progress mark of the subtask in hand, and hops in when it moves on. With that group closed it sits on the group's ring instead.
- ProjectMap gets `hand` (the avatar for the mark in hand) and `word` (no Progress word on the line); other versions unchanged. TsrAvatar gets `small` (L3 initials).
- The trail view keeps its header with the subtask in hand; the list view shows it in its rows.

## Coding 4 progress: trail or list (v312)

Prompt: "add a switch in progress to switch between trail view and list view / in list view move the avatar the same way"

- The progress card has a header: "Progress" and a Tessera icon switch (Pill Tabs with icons): Trail view (new `o-trail` glyph) or List view. The choice is kept in localStorage (`ivy-progress-view`).
- List view: a line down the left, a circle per subtask with its words beside it, under its group's name. The avatar (32px) walks down the line to the subtask in hand in 600 ms, eased, as on the trail; behind it the line is green and finished subtasks get a green tick (skipped ones a dash). The subtask in hand is in bold. Pointing at a row shows it in the header, as pointing at a circle does on the trail. The window keeps the trail's height and scrolls the part in hand into view, with the same edge shades.
- ProgressTrail.tsx: shared `useWalk`, `Window` and `Walker`; `TrailView` and `ListView`.

## Coding 4 landing shows its own Ivy face (v311)

Prompt: "update this in coding 4" (the "With Ivy" face on the landing page)

- The landing's "With Ivy, an AI agent" row in Coding 4 shows the Coding 4 Tavus face (public/ivy-face-coding4.jpg, a 128px square cut from the face's Tavus still), not the stock Ivy. Other versions on video keep /ivy-face.webp.

## Side strip without workspace buttons after Submit (v310)

Prompt: "remove files from the side strip after the coding test"

- On the call after Submit the folded side strip shows only the company mark, theme, settings and the candidate's picture, as on the opening call. The panel toggle, Files and Help centre are gone there: all three led into the workspace, which is hidden then.

## Coding 4 questions after Submit on Ivy's full-screen call (v309)

Prompt: "once the code is submitted, let ivy take the whole screen just like how it is in the beginning and ask further questions after the coding"

- Coding 4 only (FULL_WRAP in Session.tsx). After Submit, the opening's full-screen call comes back over the workspace: side nav folded to the strip, Ivy's orb, her line, the turn status, heading "About your work".
- She asks the four questions there (what changed, tools used, how it was verified, what next); the candidate answers by voice or typing, as on the opening call. Then the feedback form, then the spoken ending of v308.
- The call screen opens empty and shows her first question as she starts it, not the last line from the workspace.

## Coding 4 ends in a spoken conversation with Ivy (v308)

Prompts: "i want this to be verbal conversation with ivy" (the Done card: Well done, What went well, What happens next) and "add a divider in between" (the progress trail header).

- Coding 4 only. After the feedback form, the Done card is replaced by Ivy on a call: her orb, her line under it, and whether she is speaking or listening.
- She says what went well (tasks solved, tests passing, minutes spent), asks how it felt and answers that, says what happens next (three working days), asks for questions and promises to pass one on, then says goodbye. Only then does the call end (Tavus ends after the goodbye, not on the Done screen).
- A question asked at "Any questions for me?" is taken as the answer, not sent to her help answerer.
- Lines from before the ending do not show on the end screen; "You can close this window now." is said once.
- The wrap line in Coding 4 now leads into the form instead of saying goodbye.
- Progress trail: a hairline divider sits between the header (task and status) and the path.

## Coding 4 walkthrough stops at the progress trail (v307)

Prompt: "add progress in walkthrough. ivy currently is not giving walthroguh of the progress trail". In Coding 4 the walkthrough has a stop at the trail, right after Ivy brings the chat in (the trail is under it; with the "Large text to the end" walk it comes after the chat at the end): the Progress card is ringed, her pointer goes to it and she says "Under the chat is your progress trail. Each circle is a step, and your avatar walks along it as you finish them, turning the trail green. Point at any circle to see what it is." Her old line after the first brief part ("That part is on your map now, under the chat...") is not said in Coding 4, since the chat and the trail are not in yet at that point. Other versions are unchanged. Checked headless, muted, Tavus blocked: stepping through with the presenter's Next, the stop comes after the chat stop with the line in her caption and the ring on the Progress card.

## Coding 4 trail: three states, Tessera chip and avatar, "Task" (v306)

Prompts (four in one version): "status should be only to-do, in-progress and done" (a picture of the chip reading "Run npm run dev in the Terminal first"), "use tessera avatar component for empty state" (a picture of the grey AN), "replace get set up with "Task"", and "use tessera colors for status chips". The chip above the trail says only To do, In progress or Done: an off-path notice no longer puts its instruction there (the circle still gets its amber ring), and a subtask passed by or no longer needed says To do; the end says Done in place of Submitted. The chip is Tessera's Chip (Small, Primary, Rounded) as elsewhere in the app: Done green, In progress blue, To do gray. With no avatar chosen the trail shows Tessera's Avatar (new TsrAvatar in tessera.tsx, set 303:28484: initials on the blue fill, or the person glyph as Placeholder; the name is its accessible name). In the trail the first group is called Task in place of Get set up. Checked headless, muted, Tavus blocked: after Skip to the editor with no avatar the trail shows AN on blue (#eff6ff, #1d4ed8) and "Task · In progress · Install the dependencies"; pointing at every circle gives only In progress and To do there; at the end the chip reads Done.

## Coding 4: the trail zoomed in, two rows at a time (v305)

Prompt: "no need to show the whole path. can show current and the next task zoomed in. which can be scrolled to view the remaining. add shadow to show there's a scroll". The trail is drawn larger (circles 24, avatar 44, turns 22, rows 76 apart) and the card shows a window two rows high: the row in hand at its top and the next under it (the first row with the start above it, before and during set-up; the last row at the end). When the work moves to another row the window glides there; the candidate can scroll it anywhere, without a scrollbar. A soft shadow lies along the top edge when there is trail above, and along the bottom when there is more below. The Progress card is now 245 high in place of 328, so the chat gets the rest. Checked headless, muted, Tavus blocked: at steps 5, 9, 10 and 12 the window shows the row in hand at the top (scrolled 0, 119, 199, then the end) with the shadows matching; scrolled to the bottom by hand the top shadow shows and the bottom one goes; pointing at "Sorts by year, newest first" there shows Task 3 · To do.

## Coding 4: progress as a trail the avatar walks (v304)

Prompts: "something like this" (a sketch of a path snaking down in rows with rounded turns, a big circle at its start and small circles along it): "the big one will the candidate avatar, the small ones will be each subtasks, the current task will be shown above the flow be default, and the current task will change to tasks of respective small circles when hovered on them, as the avatar moves the flow and circles becomes green"; after the mock, "go ahead, build it in coding 4 only". ProgressTrail.tsx replaces the bar and list in Coding 4's Progress card (other versions keep ProjectMap). A row per group (Get set up 4, Task 1 5, Task 2 5, Task 3 5, Hand in 2), a circle per subtask, rounded turns between rows; it scales to the card's width. The avatar (initials if none was chosen) waits above the trail before the time starts, then stands on the subtask in hand and walks along the trail to the next (600 ms, none with reduced motion); the trail behind it and the circles it has passed turn green with a tick; skipped or not-needed ones are a grey ring with a dash. Above the trail: the subtask in hand (group, words, In progress); a circle pointed at shows its own (Done, In progress, To do, Skipped, Not needed) with a blue ring, and leaving it brings the one in hand back; an off-path notice rings its step in amber and says what to do. At the end: "All tasks", Submitted, "Well done, your work is in". Clicks do nothing. Checked headless, muted, Tavus blocked: opened at steps 5, 9, 10 and 12 the avatar stands on Install, "Move on to task 2", "Move on to task 3" and Submit with everything before it green; after Skip to the editor, pointing at "Sorts by year, newest first" shows Task 3 · To do and leaving it shows Install again; the card is 320 by 328 with no scrolling at 1440 by 900.

## Coding 4: Ivy wears Aswin's Tavus face (v303)

Prompts: "heres the face id from tavus - r6aee61efd1c, apply it for ivy in coding 4", then (after the face turned out to live on another Tavus account) "done, test coding 4" once the dev key in `.env.local` was that account's. Coding 4 is Coding 3's Secure Browser shell with Ivy always as the Tavus video (`?kind=coding4`, presenter list "Coding 4 with avatar"); the page asks the server for face `r6aee61efd1c` (TAVUS_FACE in kind.ts) and the server takes only faces it knows (FACES in vite.config.ts and api/tavus/_shared.js), else the stock Ivy. SHELL in kind.ts stands for Coding 3 or 4 where the code asked for Coding 3. Checked: on the new key the face is "Ivy", trained 100 of 100, and the stock face still answers; test conversations start for both; a live muted run of Coding 4 sent `{"face":"r6aee61efd1c"}` and showed her video in the set-up (call ended after). Not done: the landing page's small Ivy picture is still the stock face, and the deployed link's TAVUS_API_KEY is the old account's, so Coding 4 needs that key changed on Vercel before it works there.

## Ivy answers the pick; the avatar walks the Progress line (v302)

Prompt: "build 2 and 4" (of the ideas for using the chosen avatar). 2: Ivy reacts to the pick in one line about the character's look, after its name: "Blaze it is! Star glasses, bold choice.", "Finn it is! Goggles on, let's build.", and one for each of the nine (`said` in YouAvatars.tsx; the lines are in the voice cache list). 4: on the Progress line the avatar no longer sits at the head; it stands on the track, at the end of the green fill of the group in hand (as far into it as that group has got, settled items included), slides on as work is done (300 ms) and hops when a whole group is passed; at the end when everything is settled. With no avatar the word Progress stays at the head. Reduced motion: no slide, no hop. Checked headless, muted, Coding 3: saying "Blaze, please" gets the Blaze line; opened at steps 5, 8, 10, 11 and 12 the avatar stands at 0, 24, 56, 90 and 100 percent of the line, on the fill's end each time.

## The nine only, each card a full picture (v301)

Prompts (two in one version): "you drawn not required", and "fill the character image in the card but hide the gemini icon". "You, drawn" is gone from the list, and the candidate's camera is no longer turned into a picture for it: the list is the nine characters. Each card is now the character's picture edge to edge (5:4, `public/avatars/card/<id>.jpg`, 480 px, cut from Aswin's pictures short of the corner sparkle mark), with the name on a soft shade at its foot; the chosen card has a blue ring. The round face close-ups stay for the avatar elsewhere (chat, Progress, Done). Pressing a card passes its name. Checked headless, muted, Coding 3: nine cards, all pictures load, no corner mark in any; "Zuri, please" picks Zuri, and pressing Luna picks Luna.

## Nine characters to choose as your avatar (v300)

Prompts (two in one version): "add closeup of these characters in candidate avatar list for the candidate to select" (nine pictures of 3D figures), and "luna blaze and kai are too close". Each figure is a round face close-up in `public/avatars/` (256 px, cropped from Aswin's pictures; Luna, Blaze and Kai cropped wider so all nine sit at one scale), named Theo, Zuri, Lila, Nori, Blaze, Luna, Daisy, Finn and Kai. The list is "You, drawn" (when the camera gives a picture) and then the nine; the drawn animals left the list (their art stays in YouAvatars.tsx, unused). The candidate says a name ("Zuri, please") or a place ("the third one", up to tenth), or presses a card; Ivy's second ask says "like Theo". The chosen face is used everywhere the avatar shows (the intro pair, chat, Progress, Done). Checked headless, muted, Coding 3: ten cards, every picture loads, "Zuri, please" picks Zuri and shows her beside Ivy.

## Ivy celebrates out loud; the avatar in place of the word Progress (v299)

Prompts (two in one version): "don't need this. let ivy celebrate verbally" (a picture of the toast "Task 1 done · Search is too strict"), and "replace progress text with candidate avatar". The toast and the chime of v298 are gone: Ivy celebrates in her voice. Her check-in for each task opens with it ("Nice work, task one is done!", "Task two done, great job!", "All three tasks pass. That is brilliant!") and so does her first line after Submit ("Well done, your work is in!"). The Delight menu's item 2 is "Ivy celebrates a task" and says the task one line. On the Progress line the candidate's avatar stands in place of the word Progress (24, round); with no avatar chosen the word stays. Checked headless, muted, Coding: no toast; item 2 puts "task one is done" in the chat; before an avatar the line reads Progress, after item 3 it shows the avatar and no word.

## Seven ways to a warm session, and a Delight menu to show each (v298)

Prompt: "build 1 to 7 and give buttons in v toggle to see each working" (the seven ideas for making the assessment fun, engaging and delightful). In every coding version:
1. Ivy reacts to the work: when a test that was red goes green she names it ("Nice, "search ignores case" just went green."), once a run, not when a whole task passes (her check-in says that).
2. Milestones: a quiet toast at the top and a soft two-note chime (none when muted) when a task passes for the first time, and at Submit.
3. The chosen avatar goes with the candidate: at the head of Progress, beside their messages in the chat, and on the end screen.
4. Ivy remembers: once the assessment starts she brings back the first icebreaker answer ("You said you work with React day to day, so this project should feel familiar.").
5. Less stress: at the start, "asking me for help is fine, and it does not count against you"; after three quiet minutes (no key or click), a gentle nudge, at most once every six.
6. A kind ending: the end screen says what went well (tasks solved, tests passing, time put in) and what happens next, and Ivy says it once.
7. Choices: Ivy's voice on or off and Light or Dark, in Settings.
The presenter strip (v) has a Delight button (sparkles) with a menu of the seven; each shows its own on demand (6 goes to the end screen).
Checked headless, muted, Coding: after Skip to the editor Ivy says the callback and the help line; the menu lists 1 to 7; 1 puts the green line in the chat; 2 shows "Task 1 done · Search is too strict"; 3 puts the avatar on Progress; 4 and 5 say their lines; 7 opens Settings with the voice switch and the theme, Dark turns the page dark; 6 shows "Well done" with What went well and What happens next. Not checked: the chime's sound (muted), the idle timer's three minutes.

## Anime version removed (v297)

Prompt: "delete anime version". v296 (Coding 3 with anime: Ivy drawn as Keiko, eight original anime-style candidate avatars with their own voices) is reverted whole: the presenter entry, the `anime` look, `IvyAnime.tsx`, `public/anime/`, the characters and `speakAs`, and Ivy's anime voice. The app is as at v295. Checked: types, build, and the presenter list has no anime entry.

## Coding 3: the avatar pane from the top (v295)

Prompt: "the top is cut" (a picture of the Choose your avatar pane with its hairline starting 64 down). The push pane kept 64 at its top for the top bar the call had; Coding 3's call has none since v294, so the pane now runs from the top of the window. Other versions keep the 64 under their bar. Checked headless, muted, Coding 3 call: the pane at y 0.

## Coding 3: the side nav on the call; camera and Settings in it (v294)

Prompt: "maintain this side nave in the conversation flow as well. video and setting are in top right corner just move it to side nave" (a picture of Coding 3's folded strip). In Coding 3 the folded side nav is there from the first hello: on the set-up and the opening call it has the company mark, the theme switch, Settings and, once the candidate has joined the call, their camera (the set-up's own camera check shows the picture before that); the panel toggle, Files and Help come with the workspace. The set-up has no top bar of its own in Coding 3 (`SetupDock.shell`), so the camera and Settings are no longer in its top right corner. Settings is in the folded strip in the workspace too. Checked headless, muted: set-up and call both show the folded nav with Settings and no top bar; on the call the camera is in the nav and not in a top bar; Settings opens its dialog.

## Ivy's caption never cut off (v293)

Prompt: "ivy's caption is getting cut off" (a picture of her caption under the chat input's top line in Coding 3). The voice panel sizes Ivy to the room it has, up to her size (140 in Coding 3, 100 in Coding 2): what is left after her status, the two lines of her caption and the gaps, her glow included, never under 48. Coding 3's chat card is shorter since Progress sat under it (v289), so on a short window she was pushing her caption under the input. Checked headless, muted, Coding 3: 900 high, panel 360, Ivy at 140 (189 with her glow), caption inside; 760 high, panel 225, Ivy smaller (88 with glow), caption inside.

## Coding 3: Ivy bigger in the chat (v292)

Prompt: "make ivy a little more bigger" (a picture of her Tavus face in Coding 3's chat). In Coding 3's chat Ivy is 140 (was 100), orb or avatar; `VoicePanel` takes `orbSize`. Coding 2 keeps 100. Checked headless, muted: the orb at 140 in the chat card.

## Run tests at the right end of the tab strip (v291)

Prompt: "move run test button to extreme right". Run tests is the last thing in the tab strip, after split and More, 8 from the strip's right edge (it was before split and More since v274). Every coding version. Checked headless, muted, Coding 3: 8 from the right, right of More, still 8 above and under. Help pages and Ivy's line ("at the end of the tabs") still hold.

## Tabs 40 high on the strip's foot (v290)

Prompt: "the tab height to too much" (a picture of the tabs filling the 53 high strip). The tabs are 40 high and sit on the strip's bottom line, so the open one still joins the editor under it; the strip keeps 53 so Run tests keeps 8 above and under. The README | Whiteboard and README | Sheet tabs the same. Checked headless, muted, Coding 3: tab 40 high, 0 from the strip's foot, strip 53, Run tests 8 and 8. Not on the live link (that is v289).

## ivy-candidate-latest republished at v289 (Dec 3 2026)

Prompt: "push to vercel link". https://ivy-candidate-latest.vercel.app now shows v289 (was v288). Checked live, muted: page 200, voice and Tavus ready; Coding 3 Progress under the chat card, not in the left column, still there folded. Storybook still v272.

## Coding 3: Progress under the chat (v289)

Prompt: "move the progress to below chat component". In Coding 3 the right column is two cards: the chat on top, Progress under it (up to 45% of the height), there whether the left column is open or folded. The left column's files pane no longer carries Progress, so the file tree has the column's height. Ivy's lines that say where the map is now say "under the chat" in Coding 3 (the walkthrough's map line, and her answers to "where is progress" and "what next"). Checked headless, muted: Progress in the right column under the chat card, not in the left; still there folded.

## ivy-candidate-latest republished at v288 (Dec 3 2026)

Prompt: "push to vercel link". https://ivy-candidate-latest.vercel.app now shows v288 (was v287). Checked live, muted: page 200, voice and Tavus ready; Coding 3 folded keeps Progress out of the chat, the camera in the strip; header and input as in v287. Storybook still v272.

## Coding 3 folded: Progress stays out of the chat (v288)

Prompt: "don't move the progress in chat when left side panel is collapsed". Folding Coding 3's column folds Progress away with the files; it no longer comes to the top of the chat (it did from v279). Coding's own behaviour (Progress over the chat when its files pane is hidden) is unchanged. Checked headless, muted: folded, no Progress in the chat; the camera still in the strip. Not on the live link (that is v287).

## ivy-candidate-latest republished at v287 (Dec 3 2026)

Prompt: "push to vercel link". https://ivy-candidate-latest.vercel.app now shows v287 (was v277). Checked live, muted: page 200, voice and Tavus routes ready; Coding 3 header "Ivy | time | Submit", history clock at the left of the input 8 from the edge, Send 8 from the right, history opens, no time or Submit in the column or the folded strip, the camera in the strip. The Storybook link is still v272.

## Coding 3: the input's buttons 8 from the sides (v287)

Prompt: "reduce padding on left n right to 8px" (a picture of the history clock and Send at the foot of Coding 3's chat). The row of buttons in the chat input sits 8 from the left and right edges (was 16); the text field above keeps its 16. Only Coding 3 (`tight` on ChatInput, through VoicePanel). Checked headless, muted: the clock 8 from the left edge, Send 8 from the right.

## Coding 3: the history clock at the left of the input (v286)

Prompt: "move chat history to extreme left of send button in chat input". The clock is at the left end of the chat input's row, across from Send (it was right of Send in v284; `ChatInput` and `VoicePanel` take `before` in place of `after`). Checked headless, muted: the clock 16 from the row's left edge, left of Send, still opening the history.

## Headers 53 high: 8 round Run tests and Submit (v285)

Prompt: "increase the height of these headers in a way that it adds 8px padding to the run test and submit button" (a picture of Coding 3's three headers: the column's, the tab strip, the chat's). The workspace's tab strip, the files pane's header and the chat's header (`WORKSPACE_STRIP`) are 53 high (were 45): a 36 button with 8 above and under, and the hairline. The whiteboard's and spreadsheet's strips and their README tabs follow, so every version stays aligned. In Coding 3 the column's header is 53 too, 1 lower for the cards' border, so the three line up. Checked headless, muted, Coding 3 at 1440: tab strip, chat header and column header all 53 high and at y 9; Run tests and Submit 8 from top and bottom.

## Coding 3: the time and Submit at the top of the chat; history after Send (v284)

Prompt: "replace chat histroy button with submit button and add timer to its left / move chat history button to the extreme right of send button in chat input". In Coding 3 the chat's header (Ivy) now ends with the time (clock and time) and Submit, where the history clock was; the clock is at the right end of the chat's input, after Send, and still opens and closes the history. So the time and Submit sit next to Ivy, as Mani asked on 3 Dec. They are no longer in the left column or in its folded strip (my call, so they show once); the column is the company, Files with Progress, help and the camera. Coding 2 is unchanged. Checked headless, muted: header "Ivy | 00:00:05 | Submit"; the clock in the input, right of Send, opening the history; no time or Submit in the column or the strip; the camera still in the strip.

## Coding 3: no hide button by the time (v283)

Prompt: "remove hide button from near the timer". The eye that hid the time is gone from Coding 3's column; the row is the clock, the time and Submit. (The Hide Timer switch of the other versions' top bar is unchanged.) Checked headless, muted: the row reads the time and Submit, one button.

## The status line stays on one line (v282)

Prompt: "this is not looking good when i click on run test" (a picture of the editor's status line wrapped onto two lines in Coding 3, with the bell of an off-path notice in it). The line never wraps now: the left part (Read-only, the file, the line and column) shrinks and is cut off, the right part (bell, autosave, problems, branch, wrap) keeps its size, and what matters least goes first as the editor narrows, by the editor's own width (a container query, so Coding 3's narrower card counts): indent and language under 1000, /workspace under 860, the commit count under 720. Checked headless, muted, Coding 3 after Run tests at 1440 and 1280 wide: one line, 32 high, at both.

## Coding 3: the camera square when folded, wide when open (v281)

Prompt: "make my video feed square when collapsed and rectangle when expanded". In the folded strip the candidate's picture is a 32 square with rounded corners (it was a circle); in the open column's camera row it is 48 by 28 (it was a 28 circle). Checked headless, muted: 32x32 folded, 48x28 open.

## Coding 3 folded: the camera and the time stay (v280)

Prompt: "when collapse, show my video as well as timer". The folded strip shows the time as a clock over minutes and seconds (--:-- before the tour ends; it was a bare number before, and only once started), and the candidate's own picture at its foot, a round 32 tile with the recording mark; pointed at, it opens larger above, as in the open column. Checked headless, muted: strip time 00:06, the video in the strip, the larger picture 300 wide in view on hover.

## Coding 3: Coding 2's chat, a folding column, a theme switch; Skip to the editor (v279)

Four prompts in one version, given while the first was being built: "remove ivy from left side and make the chat section as it is conding 2 with avatar", "add a button in the toggle to skip to the editor", "add theme toggle right of settings button and make the left side pane collapsible".
- Ivy's card is gone from Coding 3's left column; the column starts with the company, then the time and Submit.
- The chat on the right is Coding 2's (`VOICE_CHAT` = coding2 or coding3): Ivy (orb or, in the avatar version, her video) with her line, the history behind the clock, the input at the foot. It is a white card with rounded corners on the grey, as the work is.
- The presenter's strip (v) has a Skip to the editor button (code brackets) before Previous: the session opens again at Install, the first step after the walkthrough, with the set-up and the tour behind. It works in every coding version.
- A theme switch (moon, sun) right of Settings in the camera row: light or dark for the whole page.
- The left column folds (this reverses "not collapsible" of v277): the sidebar button at the right of its header folds it to a 44 wide strip with the company mark, the time, Submit, Files (opens it again), help and the theme switch; the same button opens it. Folded, Progress shows at the top of the chat, as it does when the files pane is closed in Coding.
Checked headless, muted, orb and avatar: from the setup, v then Skip to the editor lands in the workspace at Install with no set-up; no Ivy card; chat titled Ivy with the history button; camera row buttons Settings then Dark theme, which turns the page dark; folding gives a 44 wide strip, Progress in the chat, the files pane gone; opening brings the files pane back.

## Coding 3: camera row with Settings only, at its right end (v278)

Prompt: "remove the camera control and move setting button to the right" (a picture of the camera row at the foot of Coding 3's column). The row is the picture, "Your camera is on", and Settings at the right end; the camera button is gone from it. SelfView takes a `className` so the row spans the column. Checked headless, muted: one button, Settings, 12 from the column's edge. Not on the live link (that is v277).

## ivy-candidate-latest republished at v277 (Dec 3 2026)

Prompt: "push to vercel link". https://ivy-candidate-latest.vercel.app now shows v277 (was v272), with Coding 3 with orb and Coding 3 with avatar in the presenter's list. Checked live, muted: page 200, voice and Tavus routes ready, Coding 3 has no top bar, Files and Progress in the left column, the time, Submit and Ivy's status there, Chat with Ivy on the right, Help centre opens help/index.md. The Storybook link is still v272.

## Coding 3: the Secure Browser's shell (v277)

Prompt: "yes build it in new version and add the version in presenter toggle dropdown", after mockup E (Aswin: "i want files, chat and progress always visible n not collapsible"), from the V8 Secure Browser design (Figma zOQjDgo87xMNwstN1s7Lv3, 04 Browser shell: the column and the page card). A new kind, `coding3`, in the presenter's list as Coding 3 with orb and Coding 3 with avatar. The coding session itself is unchanged; only its frame:
- No top bar. A grey column on the left (300, 272 under 1200 wide): the company and the assessment; Ivy in a card with whose turn it is and her sound (the presenter's mute and this one are the same state); the time (compact: clock, time, an eye that hides it) and Submit side by side; Files with Progress under it in one card (the workspace's own files pane, drawn there through a portal, so its tools, finder, outline, changes and the walkthrough all work; it has no hide button); Help centre (opens help/index.md); the candidate's camera, its picture opening above on hover, with the camera and settings buttons.
- The work is a white card with rounded corners in the middle.
- The chat with Ivy is a column on the right (320, 280 under 1200), "Chat with Ivy", on the grey.
- Nothing collapses. The set-up call before the workspace is as in Coding.
Checked headless, muted, orb and avatar: no top bar, column 300 wide with Files and Progress in it and no hide button, Submit and the time in the column, chat column 320 on the right titled Chat with Ivy, Ivy's status in her card, Help centre opens help/index.md, light and dark.

## Tabs told apart: the open one is a filled box (v276)

Prompt: "do 3" (Mani's 3 Dec review, UX-1355: "tabs have to be differentiable ... show the active tab with a slightly darker background, not with underline"). In the workspace's tab strip each tab is a box with a hairline after it, so it is clear where one ends. The open tab is filled (elevated: #f4f4f5 light, #3f3f46 dark) with a 2 px bar along its top instead of the underline at its foot; the others are plain and fill a little on hover. The same in the README | Whiteboard and README | Sheet tabs of the whiteboard and spreadsheet versions. Checked headless, muted: the open tab follows a click (README.md, then App.jsx), filled in light and in dark, the others clear.

## No bars beside Ivy's status (v275)

Prompt: "no need for this for ivy" (a screenshot of the four blue bars). The audio signal bars of v273 are removed from the turn status everywhere; it is words only again (Ivy is speaking, Waiting for your answer, Listening to you), without the dot it had before v273. The orb or avatar beside it, moving with the voice, stays the audio signal. Checked headless, muted, on the opening call: no bars, the status reads Waiting for your answer, Listening to you, Ivy is speaking.

## Submit in Leave's place, Run tests at the end of the tabs, no bottom bar (v274)

Prompt: "Replace leave with submit and do 6 and 7" (Mani's 3 Dec review, UX-1347). Leave is gone: Submit takes its place at the right of the top bar, once the assessment has started (Mani: "there's no need to have a leave button ... submit is when they leave"). It is the one way out, so it no longer stops when the tests have not run: it runs them (when there is no run, or the code changed) and its dialog lists the tasks still open, with Keep working as the main action and Submit anyway beside it. The Leave dialog is removed. Run tests moved from the middle of the bar along the bottom to the right end of the editor's tab strip, as an editor's run button. /workspace and the branch with its commits moved into the editor's status line (the branch replaces the Changes count there and opens Changes), and the bar along the bottom is removed. Ivy's lines, the help pages (Run the tests, Submit your work), the progress hint and the help diagram (now a top bar with Submit, Run tests on the tabs, the branch in the status line) say where things are now; asking Ivy how to leave points at Submit.

Mani's end state for Submit is a vertical strip beside Ivy and the timer (item 11 of the list); the top right is where it sits until that strip exists. With the bottom bar gone, the status line no longer lines up with the top of the chat's input beside it.

Checked headless, muted, coding and coding 2: no Leave, Submit at the top right and enabled, Run tests in the tab strip, no bottom bar, the branch in the status line; Submit with no run runs the tests and opens "Submit with tasks still open?" listing three tasks; the Submit help page shows the new diagram.

## No transcript of the candidate; a listening status with an audio signal (v273)

Prompt: "do 1 to 3" (Mani's 3 Dec review, UX-1347: no candidate transcript, show listening with an audio signal, Ivy's text not in the same style as the candidate's). The candidate's words, as speech to text hears them, are no longer on screen anywhere: not under the orb on the opening call, not as a live line in the Ivy panel, not on Coding 2's voice panel or the subtitle, not in the conversation and whiteboard versions. A word heard wrong made the candidate think that was what went wrong. What they said aloud reaches the thread as a quiet "Answered by voice" (or "Asked by voice") note in their bubble, with a microphone icon; what they type still shows as typed. While they answer, Ivy's question stays on screen. The turn status (Ivy is speaking, Waiting for your answer, Listening to you) now has four bars beside it: orange with the rhythm of her voice, blue with the candidate's microphone, so they see she hears them. On the opening call in the orb and avatar looks the status sits under her line. With the candidate's words gone, the only large text is Ivy's. The conversation version no longer lights up the words she caught (it lit the transcript).

Checked headless with sound muted (Chrome audio off, browser voice stubbed): orb and video looks, coding and coding 2. Interim words never on screen; the status reads Waiting, then Listening to you while words come in, then Ivy is speaking; four bars; the thread shows Answered by voice and Asked by voice notes and a typed line as typed. Not checked: the bars against a real microphone.

## ivy-candidate-latest republished at v272 (Dec 2 2026)

Prompt: "push to the latest link too". https://ivy-candidate-latest.vercel.app now shows v272 (was v269): her sound on from the start, the prototype stories' height (Storybook only), her face on the landing page in the avatar versions. Checked live: page and face image 200, voice and Tavus routes ready, both avatar versions show the face with no Tavus call, the coding version speaks from the start and the strip's Mute silences her.

## Storybook link republished at v272 (Dec 2 2026)

Prompt: "push to storybook link". https://ivy-candidate-stage-storybook.vercel.app now shows v272 (was v271): her face beside "With Ivy, an AI agent" in the avatar versions. Key scan of the build empty. Checked on the live link: the prototype story with `&kind=coding&look=video` shows the face (24 px, loaded).

## Ivy's face on the landing page in the avatar versions (v272)

Prompt: a screenshot of the orb mark beside "With Ivy, an AI agent", "add ivy avatar here for coding and coding 2 with avatar version".

In Coding with avatar and Coding 2 with avatar the landing page's "With Ivy, an AI agent" line shows her face, 24 px and round, where the orb versions keep the orb mark. The face is a still: Tavus's own preview image of the stock "Ivy" face (`thumbnail_image_url`, read through a new dev route `GET /api/tavus/face`), her head cropped square to 192 px in `public/ivy-face.webp` (6 kB). No Tavus call is started for it.

Checked headless: both avatar versions show the face (24 px, loaded) with no Tavus call; Coding with orb shows the orb mark.

## Storybook link republished at v271 (Dec 2 2026)

Prompt: "push to storybook link". https://ivy-candidate-stage-storybook.vercel.app now shows v271 (was v269): Ivy's sound on from the start (v270) and the prototype stories at full height (v271). Same steps as before; key scan of the build empty. Checked on the live link at 1440 by 900: the prototype story's canvas 860 px and Ivy at her large size. If the page is reloaded on another story after a prototype one, the panel can stay hidden (Storybook keeps its layout); A brings it back.

## The prototype stories get the whole height in Storybook (v271)

Prompt: a screenshot of the small avatar, "the avatar is so small in storybook link".

Cause: under Storybook's bottom panel the story had 560 px of a 900 px window, and below 800 Ivy (orb, avatar or video) takes her small size, 100, where localhost shows her at 380. `.storybook/manager.ts` now hides the panel whenever a "Candidate app/Prototype" story is open and brings it back on leaving for another story (only if it was the one to hide it; the A key still toggles it).

Checked on the built Storybook served locally at 1440 by 900: the prototype story's canvas 860 px (was 560), Ivy at her large size (418 box, the 380 orb); the Landing story keeps its panel (560). On a window shorter than about 840 px Ivy is still the small size, as on localhost.

## Ivy's sound on from the start (v270)

Prompt: "keep the ivy audio on until muted on v toggle".

Ivy now speaks from the start in the prototype too (`speech.ts`, `muted` starts false); the mute control in the presenter's strip (v) silences her and turns her back on. Until v269 the prototype started her muted on every load, which read as "no voice". The coding versions' button now starts as "Mute Ivy", as the other versions' already did.

Checked headless (coding and conversation, browser voice): she speaks in the first six seconds, the strip's button reads "Mute Ivy", one press makes it "Unmute Ivy" and nothing more is spoken in the next eight seconds. Not on the links yet.

## Storybook uses the new link's server for the voice and the avatar (v269)

Prompt: "in storybook its not working same as localhost".

The published Storybook has no server, so Ivy had the browser voice and the avatar versions no video. Now:
- `src/api.ts`: one place for where Ivy's server is (`__API_BASE__`): empty on localhost and the deployed app links (they serve `/api` themselves); in the published Storybook (`.storybook/main.ts`, production builds only) it is https://ivy-candidate-latest.vercel.app, which has the ElevenLabs and Tavus keys. `speech.ts` and `tavus.ts` call through it.
- `api/_cors.js`: that server answers the Storybook site (https://ivy-candidate-stage-storybook.vercel.app and its deployment addresses) and local Storybook (localhost:6212), with a preflight for the JSON posts; any other site gets no CORS headers. `api/tts.js` and the `api/tavus` routes go through it.

Avatar sessions opened from Storybook use Tavus minutes like any other.

Published on Aswin's "go ahead": the new link's server, then the Storybook link. The host refuses the browser's preflight for a JSON post (405), so the app now sends its posts as plain text (the server reads the body the same way), which needs no preflight; the voice check is never cached. Checked in the published Storybook (prototype story, Coding with avatar): the voice check, a Tavus call and its end all go to the new link's server and pass, and her live video shows. The orb version's voice lines failed there for another reason: the ElevenLabs plan has run out of credits (0 of 30,436 left), so Ivy falls back to the browser voice everywhere until it is topped up.

## Tavus routes for a deployed link (v268)

Prompt: "create a normal vercel link for the localhost".

**New link: https://ivy-candidate-latest.vercel.app** (Vercel project `ivy-candidate-latest`), the prototype as on localhost (presenter strip on `v`, the five versions). Publish with `VERCEL_ORG_ID=<team id from .vercel/project.json> VERCEL_PROJECT_ID=<the ivy-candidate-latest project id, from `vercel project inspect ivy-candidate-latest`> npx vercel@latest deploy --prod --yes` from the app folder; the folder stays linked to the old prototype project. The old links are untouched: prototype ivy-candidate-stage.vercel.app (v150), application ivy-coding.vercel.app (v152). The new project has no keys yet, so Ivy has the browser voice and the "with avatar" versions show the stand-in, until `ELEVENLABS_API_KEY` and `TAVUS_API_KEY` are added in its Vercel settings and it is deployed again. A `.vercelignore` now keeps `*.local` and `.env*` (but `.env.example`) out of every upload; the first deploy to this project went before it.

The Tavus routes of the dev server are now Vercel functions too (`api/tavus/index.js` GET whether a key is set, `start.js` POST a conversation in echo mode with the Ivy face, `end.js` POST end it; shared code in `api/tavus/_shared.js`, not a route), so the "with avatar" versions work on a deployed link once `TAVUS_API_KEY` is in the Vercel project's environment. Without it they fall back to the stand-in circle and the normal voice, as on the Storybook link.

## Storybook link republished at v267 (Dec 2 2026)

Prompt: "push to storybook link". https://ivy-candidate-stage-storybook.vercel.app now shows v267 (240 stories, was v248). Same steps as before; the token file the link step writes was deleted unread and a key scan of the build found nothing. Checked on the live link: the avatar choice ("Choose your avatar") is in the published code, the prototype story opens on the landing page with no errors. On the link there is no server: Ivy has the browser voice, and the "with avatar" versions (Tavus) show the orb-less stand-in, as the link has no `/api/tavus`. The app links were not touched.

## The candidate chooses an avatar for themselves (v267)

Prompts: "what did mani say on the candidate avatar?" (1 Dec, 16:10 to 17:31: take the photo, make it stylised, "they can even select avatar", so they feel they are an agent too and the missing video is not felt), then "the avatar should ask the candidate to choose an avatar for themselves from the give options and show a cards of different avatar in the pushpane".

- **On the opening call Ivy asks:** "Before we start, pick an avatar for yourself for this session. The options are on the right: say its name, or pick one." A push pane comes in on the right (400 wide, 320 under 900), under the top bar, and pushes the call over rather than covering it. Title: "Getting to know you".
- **The cards** (`src/YouAvatars.tsx`, `AvatarPane` in `Intro.tsx`), two to a row: "You, drawn" (their own camera picture, stylised, first, only when the camera gives one), then six characters drawn in code: Fox, Panda, Owl, Cat, Robot, Astronaut. Nothing downloaded.
- **Choosing:** press a card, or say its name or place ("I'll take the panda", "the second one"). Not understood: "I didn't catch which one. Say its name, like the fox, or pick it on the right." and one more try; then the first card. The chosen card is marked, the pane closes, and the choice shows beside Ivy: "Panda it is! That's you for today." (for their own picture: "There you are! That's you for today."). Recorded as Avatar Chosen.
- Replaces v254's picture made without asking. The choice is shown on the call only; it is not used later in the session yet.

Checked headless (orb versions, no Tavus call): Coding at 1440 by 900 by voice ("I'll take the panda"): seven cards, the call pushed, panda chosen, pane closed, through to the workspace; Coding 2 at 1000 by 548 by a press on Owl: the same, no scrolling of the call. Not checked: the stylised picture card with a real camera (the test camera is a green pattern).

## No company card on the opening call (v266)

Prompt: a screenshot of the company card, "no need for this visual as well".

The card with the company, the role, 60 minutes and the session's three parts is gone: Ivy's greeting says it, with Ivy at full size. The only card left on the opening call is the candidate's stylised picture beside Ivy. (`IntroCompany` stays in `Intro.tsx`, unused.)

Checked headless (orb version): no card while she greets, the picture card still made, through to the workspace.

## The 3D and portrait work deleted (v265)

Prompt: "yes delete them" (the leftovers of v262 and v263).

Deleted: `src/alt/IvyPortrait.tsx`, `src/alt/IvyVrm.tsx`, `public/ivy-portrait/` (five frames), `public/models/ivy.vrm` (10.8 MB), and the packages `three`, `@pixiv/three-vrm` and `@types/three`. The `vrm` and `portrait` looks are gone from `kind.ts`; an old `?look=vrm` or `?look=portrait` link opens the orb. Kept: the aura (`Aura` in `IvyVideo.tsx`, used by the Tavus avatar) and the drawn avatar of v254. Everything is in git history (v262, v263) if it is wanted back.

Checked: no file refers to the deleted parts, the build has no three.js chunks, the app opens with the five versions in the list.

## The 3D versions out of the list (v264)

Prompt: "remove versions with 3d".

The presenter's list is back to five: Coding with orb, Coding with avatar (Tavus), Coding 2 with orb, Coding 2 with avatar (Tavus), Conversation only. The living portrait (v263) and the anime VRM model (v262) are no longer in it; their code and files are still in the project and open from the address (`?look=portrait`, `?look=vrm`). Not removed: `IvyPortrait.tsx`, `IvyVrm.tsx`, `public/ivy-portrait/`, `public/models/ivy.vrm` (10.8 MB), and the `three` and `@pixiv/three-vrm` packages.

Checked headless: the list shows the five entries.

## Ivy as a living portrait of Aswin's character (v263)

Prompts: "i dont want anime style. what is meta muse style 3d called?", "find free chibi vinyl toy models", "if i give you image can u build the 3d model", Aswin's character sheet (front, 3/4, side, back, close-ups, and Happy, Wink, Surprised, Sad), "can u build this?", then "try option 1" (a living portrait from the sheet, over true 3D in code or an AI image-to-3D tool).

- **Coding with 3D and Coding 2 with 3D now show the portrait** (`?look=portrait`, `src/alt/IvyPortrait.tsx`) in place of v262's anime model, which is still there behind `?look=vrm`. Same box and sizes as the orb, the aura behind her, the normal voice.
- **Five frames** in `public/ivy-portrait/` (568 px square, WebP, about 32 kB each), made from the sheet's front close-up in a headless browser canvas (`scratchpad/portrait-make.cjs`): neutral; open (the open smile of Happy, scaled 1.19 to the close-up and feathered onto its mouth); o (the small "o" of Surprised, the same way); blink (Happy's closed eyes on both eyes); smile (Happy's eyes and mouth, for the end). Landmarks were read off gridded crops of each panel.
- **What moves:** while she speaks the mouth frames follow the syllables (open on louder ones, "o" on softer ones, closed between); a blink every three to five seconds; breathing, a slow sway, leaning in while she listens, a dip with each word she takes in; the smile at the end. Frames cross over in 60 ms. Still with reduced motion.
- 2D, so she does not turn her head, and the mouth is three shapes rather than true lip-sync.

Checked headless: all five frames load; over six seconds of her welcome the frames seen were neutral, o, open and a blink, with the aura and her face centred in the disc. Not checked: Coding 2's panel and the small sizes with the portrait, how it reads against the ElevenLabs voice.

## Ivy in 3D: Coding with 3D and Coding 2 with 3D (v262)

Prompt: "is there a way to get the meta muse like 3d avatar for free here", then "yes try the vrm route but create a version coding with 3d n coding 2 with 3d".

- **Two new versions in the presenter's list:** Coding with 3D and Coding 2 with 3D (`?look=vrm`). Ivy is a 3D avatar wherever the orb was, with the normal voice (ElevenLabs), the aura of the Tavus version behind her (now a shared `Aura`), and no per-minute cost.
- **How** (`src/alt/IvyVrm.tsx`): a VRM model drawn with three.js and `@pixiv/three-vrm`, framed on her head and shoulders in a disc. Her mouth follows her voice (the five mouth shapes aa, ih, ou, ee, oh, cycled with the syllables), she blinks every three to five seconds, her eyes follow the camera, her head sways slowly, she leans in and nods while listening (with each word she takes in), and smiles lightly while speaking and fully at the end. Arms are brought down from the T pose. three.js is loaded only in these versions (its own chunks, about 220 kB gzipped). Until the model is in (about 5 seconds on the first load) the disc is empty under the aura; without WebGL the drawn avatar of v254 stands in.
- **The model:** pixiv's `VRM1_Constraint_Twist_Sample` (VRM 1.0, (c) 2022 pixiv Inc., VRM Public License 1.0), downloaded from the three-vrm repository into `public/models/ivy.vrm` (10.8 MB). Its own terms, read from the file: anyone may use it, companies included, no credit needed, may be modified and redistributed. It is anime-style; a Muse-like (softer, Pixar-like) model would be a different file in the same place. No CC0 VRoid model could be confirmed (the page holding them refused to load).
- **Libraries:** `three` 0.187.0 (MIT) and `@pixiv/three-vrm` pinned at 3.5.5 (MIT, July 2026; 3.6.1 was a day old). `@types/three` for types.

Checked headless with software WebGL: the model drawn in the set-up with her mouth open as she speaks and the aura behind, about 5 seconds after Start; Coding 2 with 3D passes the wrap-up checks (status, cut short, Go on, silence) with her in the panel. Not checked: on a real GPU, the 69 and 32 sizes, how the lip movement reads against the ElevenLabs voice.

## Ivy two lines tall in the walkthrough, and no picture-in-picture button (v261)

Prompts (two, the second sent while the first was being built, so one version): a screenshot of the small Ivy beside her walkthrough line, "increase the height to 2 lines"; then a screenshot of Chrome's picture-in-picture button over her video, "remove the picture in picture button".

- **Beside her line in coding's walkthrough** Ivy is as tall as two lines of it: 76 px (`ORB_TWO_LINES` = 69, the orb's box being 1.1 times its size), was 32 (43 with its room). Her top lines up with the first line. In every look: orb, or the Tavus video with its aura.
- **No picture-in-picture or cast button** over Ivy's video (`disablePictureInPicture`, `disableRemotePlayback`), as the candidate's own pictures already had.

Checked headless (orb version, no Tavus call): Ivy 76 px tall, top at the first line's top, the line 38 px per line. The video attribute is checked in the code only (no Tavus call made for it).

## The icebreakers and the track, said not shown (v260)

Prompts (two, made while the first was being built, so one version): a screenshot of the questions card, "remove this visual and keep it conversational"; then a screenshot of the track card, "remove this similarly".

- **The icebreakers are only asked.** No card listing the three questions and no CV card: Ivy asks each one, the candidate answers, and only her line is on screen, with Ivy at full size (the column layout of the call). The answers still set the track.
- **The track is only said.** No "The full set" / "Focused on the essentials" card: Ivy says which it is.
- The company card and the candidate's picture stay. `IntroQuestions` and `IntroTrack` are still in `Intro.tsx` but no longer shown in the call.

Checked headless (orb version, no Tavus call): the three questions asked with no card and Ivy at full size, the full set said from the answers with no card, through to the workspace, no scrolling.

## An aura behind Ivy instead of rings (v259)

Prompt: "try a more modern pulsating effect".

- **The rings of v258 are gone** (they read as a radar). Behind her face (`IvyVideo.tsx`) a soft, blurred glow of the turn's colours turns slowly round her: warm orange, pink and amber while she speaks; blue, indigo and violet while she listens; greens at the end. It grows (up to 16% larger) and brightens with the voice, eased (up quickly, down slowly) so it breathes rather than jumps, and turns faster while there is a voice. At her face's edge a thin crisp rim of the same colours. Quiet, it settles to a faint glow. Still with reduced motion. Before her picture arrives the empty disc breathes slowly.

Checked with one real Tavus call (24 seconds, ended): the warm aura round her while she says "Hi, welcome!", her head centred. Not checked: the 100 and 32 sizes with her picture in.

## Ripples behind Ivy instead of the orb (v258)

Prompt: "remove the orb from bg and add a cool pulsating effect in the background".

- **No orb behind the Tavus video.** In its place, rings ripple out from the edge of her face and fade (`IvyVideo.tsx`), like sound leaving her: warm with her voice while she speaks, blue with the candidate's voice while she listens. A ring every 0.35 seconds while there is a voice, stronger with a louder moment, each growing to the edge of the box in 1.6 seconds. Under them a soft glow in the same colour swells a little with the voice. Nothing moves while nobody talks; still with reduced motion. Before her picture arrives the empty disc beats slowly with rings. (This goes against the earlier rule of no pulsing rings; it was asked for here, and it is tied to voice, not looping.)
- **Her face is bigger** (82% of the box's sphere, 78% at the small sizes, was 74% and 66%) and keeps a thin ring in the turn's colour.
- Fixed on the way: the fade-in on the video replaced its zoom, so her head was no longer centred; the fade is now on a wrapper.

Checked with two real Tavus calls (about 45 seconds, both ended): rings flowing out in warm while she says "Hi, welcome!", her head centred. Not checked: the 100 and 32 sizes with her picture in.

## The face centred, the orb behind it (v257)

Prompt: "center the face in the circle and add pulsating orb in the background".

- **The orb is behind Ivy** (`IvyVideo.tsx`): the same orb as the orb versions, at the same size, pulsing as it always does (with her voice while she speaks, with the candidate's microphone while she listens, orange, blue or green by turn). Her face is a disc in front of it, 74% of the orb (66% at the small sizes), so the orb shows as a moving ring round her. The ring that v255 drew is gone; the orb carries the turn. Before her picture arrives the orb shows alone, and her face fades in over it.
- **Her head in the middle:** in Tavus's frame her head is centred about 39% from the top, so the picture is zoomed 1.3 times and moved down 11% of its height; the whole head shows, centred, with no gap at the edge.

Checked with one real Tavus call (23 seconds, ended): her video in 8.4 seconds, head centred in the disc with the orb round it while she says "Hi, welcome!". Not checked: the 100 and 32 sizes with her picture in (Coding 2's panel, the chat box).

## The avatar is Tavus (v256)

Prompt: "use synthesia", then "use tavus avatar", and the choice "Replace the drawn avatar".

- **Synthesia was dropped before anything was built.** Its Interactive Avatar API (500 free minutes) has no call to make the avatar say given text: the avatar lip-syncs audio from your own LiveKit agent (a Python or Node server running your own TTS), and its stock actor avatars cannot be used live. Tavus's echo mode does say the text sent, so Tavus stays.
- **The presenter's list** is again five entries: Coding with orb, Coding with avatar, Coding 2 with orb, Coding 2 with avatar, Conversation only. "With avatar" is now Ivy as the live Tavus video (v255's look); the separate "with video" entries are gone. The drawn face of v254 only stands in for the few seconds before her video arrives, or if the call cannot be had. An old `?look=avatar` link or a kept choice of the drawn avatar opens the Tavus one.

Checked headless with the Tavus start blocked (no call made): the list shows the five entries with the right looks, and `?look=avatar` opens "Coding with avatar" on the Tavus look.

## Ivy as a live Tavus video, for the whole session (v255)

Prompt: "i have tavus key", then the choice "Whole session" (over onboarding only), and yes to installing Daily's library and making an echo PAL on the Tavus account.

- **Two new versions in the presenter's list:** Coding with video and Coding 2 with video (`?look=video`). Ivy is the stock Tavus face named "Ivy" (`r991fc9af2be`), live, wherever the orb or avatar was: the set-up, the opening call and its intro, the chat box, Coding 2's panel. Her face sits in a disc with the ring tinted by whose turn it is (`src/alt/IvyVideo.tsx`); until her picture arrives (about 10 seconds after Start) her drawn avatar stands in.
- **She says only Ivy's lines.** The conversation runs on an echo PAL ("Ivy candidate app (echo)", made once on the account, found again by name): Tavus speaks exactly the text the page sends, in the face's own voice with lip-sync; no Tavus model talks for her. The script, the reactions, the name check, the speech to text of the candidate and the rest stay the app's. Cues in brackets are left out of what is sent.
- **How** (`src/tavus.ts`, `speech.ts`): the dev server makes the call (`/api/tavus/start`, the key stays on the server); the page joins it through Daily (`@daily-co/daily-js` 0.95.0, BSD-2-Clause), receive-only (the candidate's camera and microphone are not sent to Tavus), plays her voice through one audio element, sends each line as `conversation.echo`, and takes `conversation.started_speaking` and `stopped_speaking` as the start and end of the line. The words show from when her voice starts and the line is whole when she stops. The candidate talking over her cuts her short (`conversation.interrupt`), as with the other voices. Mute and pause silence her. If the call cannot be had, the normal voice speaks instead.
- **Cost:** the call starts when Start is pressed and ends with the session (left or done, six seconds after her last line) or when the page closes (`/api/tavus/end`). Tavus bills from the call's creation. No ElevenLabs clips are made ahead in the video versions.
- Only on the dev server (`vite.config.ts`); the deployed links have no Tavus route.

Checked with real Tavus calls (two, about 1.5 minutes in all, both ended): her video in about 10 seconds from Start, "Hi, welcome!" and the next line said by her with the page seeing each end (9.6 seconds for a 20-word line, her real speaking time), her voice playing as a live track. Orb and avatar versions unchanged (conversation check passes). Not checked: a whole session on video, cutting her short with a real voice, how she looks at 32 px in the chat box, and lip-sync quality as Aswin sees it.

## Ivy as an avatar, an intro that feels live, and the new version list (v254)

Prompt: "do 8 and 9 / remove the whiteboard and spreadsheet version from presenter toggle and add versions Coding with orb, coding with avatar, coding 2 with orb and coding 2 with avatar". Points 8 and 9 of Mani's 1 Dec review: an onboarding that feels like a live agent, and an avatar to test against the orb.

- **The presenter's list** (`kind.ts` VERSIONS, `KindSwitch.tsx`): Coding with orb, Coding with avatar, Coding 2 with orb, Coding 2 with avatar, Conversation only. The whiteboard and spreadsheet versions are out of the list but still open with `?kind=whiteboard` or `?kind=spreadsheet`. The look is `?look=orb|avatar`, kept like the version; the application always has the orb.
- **Ivy's avatar** (`src/alt/IvyAvatar.tsx`): a drawn, friendly face in a disc, in the orb's box at the orb's sizes (380, 100, 32), so it stands in wherever the orb was (`IvyOrb` hands over to it in the avatar versions: set-up, the call, the chat box, Coding 2's panel). It moves little: a blink every three to five seconds, a slow sway, the mouth with her voice while she speaks (an open smile), leaning in and nodding while she listens, a small lift with the candidate's voice. The disc and its ring carry whose turn it is: warm while she speaks, blue while she listens, green at the end. Still with reduced motion. Drawn in code; nothing was downloaded.
- **The intro on the opening call** (`src/Intro.tsx`, coding and Coding 2, both looks): a card under Ivy's line for each beat, with the orb or avatar small beside her line and the title "Getting to know you". (1) The company, the role, 60 minutes, and the three parts of the session. (2) "Before we start, let me make you a little picture for this session": one frame from the candidate's camera made into a stylised picture in the page (smoothed, flat colour, dark outlines; nothing is sent anywhere), shown beside Ivy: "There you are! That's you for today." Without a camera, their initials. (3) Three icebreakers in place of the one "tell me about yourself": what they work with, the project on their CV they are proudest of (the CV comes up with it), their strongest skill; asked one at a time, ticked as answered. (4) The answers set the track: three or more signs of depth (TypeScript, tests, performance, architecture or design systems, accessibility, four or more years, components) give "The full set: tasks 1 to 3, then task 4 as a stretch"; fewer give "Focused on the essentials: tasks 1 to 3, task 4 only if there is time". Ivy says which, warmly. The tasks themselves do not change; the track is what she tells them and is recorded (Track Set).
- Cards come in with a 300 ms rise and fade and do not move after that.

Checked headless: the list shows the five versions; Coding with avatar and Coding 2 with orb run the whole intro to the workspace (company, picture made, CV with the second question, track set from spoken answers) with no scrolling at 1440 by 900 and 1000 by 548; Coding and Coding 2 with the avatar pass the wrap-up checks (status, cut short, Go on, silence) with the avatar in the chat box and the panel. Not checked: the stylised picture of a real face (the test camera is a green pattern), how the avatar reads to people, and the new lines in the ElevenLabs voice.

## One workspace with tabs, and links from the brief (v253)

Prompt: "do 6 and 7", Mani's 1 Dec points: one workspace with tabs ("whiteboard is also a tab ... it's all the same editor, same stack ... just like preview, tests, code, whiteboard") and deep links ("in the markdown file click and navigate to the whiteboard ... that can also apply for the code, a file embed snippet").

- **A Whiteboard tab in the coding workspace.** Beside Terminal, README.md, App.jsx, Preview and Tests, with a pencil icon; also on the new tab page and in "Reopen the starter tabs". Excalidraw, loaded when the tab is first opened; what is drawn is kept when the tab is left or closed. The status row says "Whiteboard · sketch your plan; it is kept with your work".
- **The whiteboard and spreadsheet versions open in the same tab strip** (`src/alt/WorkTabs.tsx`): README.md (the brief: what the round is, each part or task, a link to the board or sheet) beside Whiteboard or Sheet, drawn as the coding workspace's tabs are. They open on the board or the sheet; the board and sheet stay mounted behind the brief, so nothing is lost.
- **Links in a brief open tabs and lines** (`Markdown.tsx`): `tab:whiteboard`, `tab:sheet`, `tab:preview`, `tab:tests`, `tab:terminal`, and a file at a line, `src/App.jsx#L19`. Task 3 in the README now says "If it helps, sketch where the dropdown goes on the whiteboard first", with the link.
- **Code embedded in the brief, live.** A fence opened with `embed <file> :: <anchor>` shows the file's lines around the first one holding the anchor, with line numbers and the anchor line marked, as the file is now; Open goes to that line in the editor. Under Task 1: "The search as it is now", lines 18 to 21 of src/App.jsx with `books.filter(...)` marked. If the candidate has changed that line it says "This code has changed since the brief was written" and Open still opens the file.
- **Three fixes found on the way.** (1) Going from App.jsx straight to another file (as the brief's Open and links do) reported the other file's text as an edit to App.jsx (+79 -35); an edit now only counts for the file the editor is showing. (2) Going to a line landed on line 1, because the editor puts back a file's last view when it switches to it; the line is now applied after the switch. (3) Excalidraw inside the coding workspace threw "es6-promise-pool is not a constructor" because the code editor's loader puts a `define` on the page; it is taken off while the board's code loads.

Not changed: the presenter's version switch still lists Coding, Coding 2, Conversation only, Whiteboard and Spreadsheet, and the coding workspace has no Sheet tab yet (the sheet's grid is still part of the spreadsheet version's own code).

Checked headless: coding workspace tabs, the embed and its Open (lands on Ln 19), the README's whiteboard link, a drawn rectangle kept after leaving the tab, no stray edit after any step, typing in App.jsx still counts as a change; whiteboard and spreadsheet versions show README.md beside Whiteboard or Sheet, the brief's link switches back, and both run end to end. One harmless "Canceled" notice from the code editor still shows in the console in one test run (the editor cancelling its own work when it swaps files); it did not show in a step by step replay.

## The ElevenLabs voice no longer drops to the browser voice (v252)

Prompt: "I'm still getting the browser voice in localhost".

Cause: the ElevenLabs plan allows 3 requests at a time, and the coding version asked for about 40 lines at once when it opened (fetching them ahead). 35 were refused with "too many concurrent requests", and any refusal turned ElevenLabs off for the rest of the visit, so Ivy spoke in the browser voice. v251's slower model made each request last longer, so more of them overlapped.

Fix (`src/speech.ts`, `vite.config.ts`, `api/tts.js`): at most 2 requests at a time, in order; the line Ivy is about to say goes ahead of lines fetched early (and a queued early fetch of it is moved up); the server passes "too many at once" on as 429, and the page waits (0.5, 1, 2, 4 seconds) and tries again instead of turning ElevenLabs off. A line that could not be had is asked for again next time. Only "no engine" (503) and other engine errors (bad key, out of credits) still turn it off.

Checked headless on the dev server: the coding version made 20 requests in its first 25 seconds, all answered, 3 ElevenLabs clips played and no line in the browser voice; the conversation version the same (2 of 2). Note: the coding version still fetches all its lines ahead on every load, which uses credits even for lines a session never reaches.

## A human, fun voice: ElevenLabs v3 with cues (v251)

Prompt: "can you use a more lively human like voice from elevenlabs for ivy to have a fun conversation".

- **The model.** ElevenLabs v3 (`eleven_v3`), the most human-sounding of its models, at its Creative setting (stability 0), still with the "Jessica" voice. It laughs, lifts and warms where a line asks for it. It takes about 2.4 seconds to make a sentence (the coding version fetches its lines ahead; the other versions make each line when it is due, so there is a short pause before a reply) and costs more per character than v250's model.
- **Cues.** A line can carry cues for the voice in square brackets ("[warmly] Welcome, Aswin!", "[laughs softly] There you are!"). The voice performs them; they never show on screen or in the chat, the browser voice leaves them out, and the word timings are matched to the words shown, so the caption still follows her word by word (`plain()` and `timedMarks` in `src/speech.ts`). Cues are used where a person would warm up: hellos, the welcome by name, "There you are! Wave at me.", seeing the candidate, all set, thanks, reactions to answers, curious follow-ups, goodbyes. A few lines got an exclamation mark or a softer word to go with them ("Got it, thank you!", "Nice, thank you for that.").
- **Fewer credits wasted.** The coding version fetched its lines ahead as written and then spoke them contracted (v250), so each was made twice; it now fetches them as they will be said.

Samples in `Exp/ivy-voice-samples/` (outside the repository): `ivy-v3-jessica-tags.mp3` (with cues), `ivy-v3-jessica.mp3`, `ivy-v3-laura.mp3` (the other voice to compare). Checked headless with real clips: the caption follows the clip word by word with a cue in the line, and no cue ever shows; conversation, set-up and coding checks pass. Not checked: how it sounds to Aswin.

## A livelier voice, and Ivy talks like a person (v250)

Prompt: "try more lively voice. currently it sounds like AI agent. I don't want to feel like I'm talking to an agent".

- **The voice.** ElevenLabs "Jessica" (warm, bright, conversational) in place of "Sarah", on the expressive model `eleven_multilingual_v2` in place of the fastest one (`eleven_flash_v2_5`), with settings that let it move: stability 0.32, style 0.45, similarity 0.8, speaker boost, speed 1.06 (`vite.config.ts` and `api/tts.js`). The word timings still come back, so the words on screen still follow her voice. It costs about twice the credits per character of the old model. The browser voice, used when ElevenLabs is off, is a touch quicker and higher.
- **The wording.** Her lines are written in full ("I am", "Let us", "It is", "did not"); as she says them they are now contracted the way people talk ("I'm", "Let's", "It's", "didn't"), in her voice and on screen (`src/natural.ts`, applied with the heard name wherever a line is said). A contraction is only made where a word follows, so "as it is." stays.

A sample of the new voice is at `Exp/ivy-voice-samples/ivy-v250-jessica.mp3` (outside the repository). Checked headless: conversation and set-up checks pass with the contracted lines. Not checked: how it sounds to Aswin, which is the real test.

## Ivy says the name the way the candidate said it (v249)

Prompt: "pronouns the name as the candidate says it" (read as: pronounce the name as the candidate says it).

Once Ivy has heard the name (the set-up's microphone step, or the conversation version's quick check), she uses it as speech to text took it down from the candidate, in place of the invite's spelling, in every line after that: her voice and the words on screen (`named()` in `src/names.ts`, applied where each version says a line). So a candidate who says "Aswin" hears "Welcome, Aswin" and later "You are all set, Aswin", not "Ashwin". The voice reads that spelling, which is as close as the voice can get to their own way of saying it; it does not copy their sound. A name that is not the invited one is still checked against the invite first ("This invite is for Ashwin"), then used from there on. Screens that are not Ivy speaking (the closing page, the name on the picture) keep the invite's name.

Checked headless: set-up with "I'm Aswin" gives "Welcome, Aswin" and "You are all set, Aswin"; the conversation version gives "Welcome, Aswin".

## Storybook link republished at v248 (Dec 1 2026)

Prompt: "push the storybook link". https://ivy-candidate-stage-storybook.vercel.app now shows v248 (240 stories, was v211). Same steps as before: build, link inside `storybook-static` to the project `ivy-candidate-stage-storybook`, delete the token file the link step writes without reading it, deploy. Checked on the live link: the prototype story opens on the landing page with no errors, and the published code has v248's name check and status line. On the link Ivy has the browser voice only. The app links were not touched.

## Ivy listens like a person: the name, being cut short, silence, and whose turn it is (v248)

Prompt: "do 1 to 5", the first five changes from Mani's review on 1 Dec (UX-1336).

- **The name.** The set-up's microphone step reads what the candidate says for a name ("my name is", "I'm", or a short reply that is only a name). No name, and Ivy asks again, twice, then goes on. Once she has it she welcomes them by it ("Welcome, Ashwin. I can hear you clearly."). A name that is not the invited one (up to two letters apart counts as the same, for speech to text spellings) gets "This invite is for Ashwin, so I will note that for the reviewer" and a Name Mismatch event. The welcome no longer greets by the invite's name before asking. The conversation version's quick check asks for the name the same way. Without speech to text, the level check stays as it was.
- **Ivy stops when the candidate talks.** While she speaks, the microphone's level is watched with the browser's echo cancelling on. A voice held for 400 ms stops her line where it is (not in the first half second, not while paused, not for the played candidate). The part she said goes into the chat, ending in "…" if she stopped mid-sentence. She then listens; if nothing comes within six seconds she says the line again. This reverses the earlier rule that the candidate cannot cut her short.
- **Whose turn it is, in words.** A still dot and a label: "Ivy is speaking", "Waiting for your answer", "Listening to you". Under the orb in the conversation room and in Coding 2's panel, beside the orb in the chat input (Coding, whiteboard, spreadsheet).
- **Silence and half answers.** Waiting with nothing heard for 12 seconds, she says "Take your time. I am listening."; 15 seconds more, "Let me ask again" and the question. Twice at most per question. An answer that stops mid-sentence (ends on "and", "so", "because", "um") gets "Go on.", and the two parts are taken as one answer.
- **A livelier orb.** It answers a voice sooner and flows faster with it, and while Ivy speaks it swings wider between syllables. The size it can reach is the same, so nothing round it moves.

Checked headless (voice API blocked, so no ElevenLabs credits were used): conversation (no name, wrong name, right name, cut and said again, Go on, both silence nudges at 12 and 15 seconds, no scrolling), the set-up's name step at 1440 by 900 and 1000 by 548, Coding and Coding 2 at the wrap-up (status, cut, Go on, silence), whiteboard and spreadsheet end to end. Not checked: a real microphone, real echo cancelling with speakers, the ElevenLabs voice.

## The conversation version skips the set-up: one quick check (v247)

Aswin: "remove the onboarding from conversation only flow. Assume the setup is done already. Just shorten the flow just to quickly check if everything is working" (Mani's 27 Nov point: shorten onboarding where permissions are already given).

- **No set-up.** After Start and the loader the conversation version goes straight into the room (`AltShell` takes `setup={false}`); the microphone and camera are taken as allowed already, so nothing is asked of the browser on the way.
- **One quick check** in the room, under the title "A quick check before we start": Ivy says "Hello Ashwin. A quick check before we start: can you hear me? Just say yes." and waits (the orb blue). A yes and she says "Good, I can hear you too."; a no (or "can't", "barely") and she says "Check that your sound is on and turned up, then say yes when you can hear me." once, and waits again. Hearing the candidate's answer is the check of the microphone.
- **Then the start**, as before but shorter: "This is your interview with Northwind, for the front-end developer role: five questions, answered out loud. It begins now; the timer and the recording have started." Then the first question.

Checked headless (scratchpad `v247-quick.cjs`): in the room 2.7 s after Start (the loader's time), the set-up never on screen; the check's title and line, the orb blue as she waits; "no, not really" gets the sound hint, "yes, I can hear you" gets "Good, I can hear you too."; the timer starts, then the first question. The other versions keep their set-up.

## Coding 2: a clock in the chat header for the live history (v246)

Aswin, with a screenshot of Coding 2's chat header ("Ivy" alone): "add a history icon in the right upon clicking which will open the live chat history". The header now has a clock on its right (Tessera's tertiary icon button, "Chat history"). Pressed, the column shows the live thread in place of the orb and its caption: the same thread as Coding's chat (`threadEl` in `Session.tsx`, now one piece for both), with every line so far, new lines as they come and Ivy's line filling as she says it, opened at the newest line. The clock stays shaded while it is open ("Back to Ivy"); pressed again, the orb and the caption are back. The text box at the foot is there either way. Coding's own chat has no clock (it always shows the thread).

Checked headless (scratchpad `v246-coding2.cjs`): closed, the orb and no lines; opened, five lines and no orb; a question typed with it open, the question and her answer ("It is here: Tests.") added live; closed again, the orb back.

## The buttons bar is taller, the status row as it was (v245)

Aswin, with a screenshot of the status row made 45 high in v244: "keep the ht of this same as before instead increase the ht of the strip where run test and submit button resides". The status row is 32 high again, and the bar of Run tests and Submit is 65 (it was 52): 32 and 65 make the chat input's 97, so the line over the status row is still level with the line over the chat's text box. The room is added over the buttons (20 on top, 8 under, where it was 8 and 8), so Run tests and Submit stay level with the chat input's orb and Send.

Checked headless at 1440 by 790 with the presenter's strip (scratchpad `v244-coding.cjs`, `v236-align.cjs`): both lines at 649; the status row 32; Submit, the orb and Send centred at 720.

## The editor's status row level with the chat's text box (v244)

Aswin, with a screenshot of the line over the editor's status row ("Autosave on") lower than the line over the chat's text box: "raise the divider in editor to match the divider of chat input". The status row is 45 high (it was 32): with the 52 of the bar under it that makes the chat input's 97, so the two lines are one.

Checked headless: the two top lines at 649 in Coding (scratchpad `v244-coding.cjs`) and Coding 2 (`v243-coding2.cjs`), at 1440 by 790 with the presenter's strip.

## Coding 2's orb turns blue when Ivy is done, and pulses (v243)

Aswin, with a screenshot of Coding 2's orb: "the orb is not pulsating or turning blue for candidate to respond". It went blue only while Ivy waited for an answer to a question of hers, which in the coding session is rare (the candidate may talk to her whenever she is quiet). Now it is orange while she speaks or is about to answer, and blue the moment she is done: the candidate's microphone, moving with their voice. At 100 the orb's own swell (to 1.1) was too slight to see; the panel's orb takes the stronger one of the small orbs (`pulse` on `IvyOrb`: to 1.35 while she speaks, to 0.7 with the candidate's voice). The set-up's 100 orb is as it was.

Checked headless (scratchpad `v243-coding2.cjs`): the orb's scale over 4 s while Ivy finishes her line swings between 1.10 and 1.26; once she has answered a typed question it is blue.

## Coding 2 keeps the chat's text box (v242)

Aswin, with a screenshot of Coding 2's "Type a message" button: "keep the chat input as it is". The button is gone; the chat's text box is at the foot of the panel, always there, as in Coding (same placeholder, Send on the right, level with Submit). It leaves out the box's own small orb, as the panel's orb is just over it. Ivy's line at the chat's stop of the walkthrough: "From here we talk on the right. Answer me out loud, or type under me. I check in after each step."

Checked headless (scratchpad `v242-coding2.cjs`): the box under the panel from the start; "where are the tests?" typed and sent, her answer as the caption.

## A loading screen for each version (v241)

Aswin, with a screenshot of the loader (the code window and "Entering your assessment"): "changing the loading UI for respective versions". The loading page after the landing page (`Entering` in `Entrance.tsx`) now draws each version's own, in the same window and at the same pace where there is a window:

- **Coding and Coding 2**: the code window writing itself, as before; "Setting up your workspace".
- **Conversation only**: Ivy's orb at 100, speaking (its room is the orb); "Getting Ivy ready".
- **Whiteboard**: three boxes drawn in one after another, an arrow growing between each, the middle one in the primary colour; "Opening your whiteboard".
- **Spreadsheet**: a grid of four by four, the header row grey, the cells filling in row by row, the totals column in the primary colour; "Opening your spreadsheet".

With reduced motion the drawings are there at once. Checked headless (scratchpad `v241-loaders.cjs`): each version's loader and words, 1.3 s in.

## Coding 2: the chat column as the voice panel (v240)

Aswin: "create a variant 2 for coding and call it coding 2 in this version use the chat space for full conversation only style orb interaction with text input as a button upon clicking which input will show up where candidate can type do not show the chat history".

- **The version.** "Coding 2" in the presenter's dropdown (`?kind=coding2`, `kind.ts`), after Coding. It is the coding session itself (`App.tsx` opens it like Coding): the same landing page, orb set-up, opening call, workspace and walkthrough.
- **The chat column** (`src/VoicePanel.tsx`, used by `Session.tsx` for this version only): under the "Ivy" header, no thread. In the middle Ivy's orb at 100 (orange while she speaks, blue while she listens, moving with the voice) and under it one caption of two lines (`TwoLines`, Tessera N3): her line as she says it, the candidate's words as she hears them, or her last line. Nothing said before is shown, and the workspace's notes (test results and the like) are not listed.
- **Typing.** At the foot, "Type a message" (Tessera secondary button, pencil icon), level with Submit. Pressed, it is the chat's text box (`ChatInput` without its own orb, the cursor in it); a message sent, or the box left empty or Escape, and it is the button again. The button's row is as high as the box (96), so nothing above moves.
- **The walkthrough** says, at the chat's stop: "From here we talk on the right. Answer me out loud, or press Type a message to write. I check in after each step."

Checked headless (scratchpad `v240-coding2.cjs`): the dropdown reads Coding 2; the walkthrough's twelve stops to the start; the panel with no chat lines and the button; pressed, the box with the cursor in it; "where are the tests?" sent, the button back and Ivy's answer as the caption ("It is here: Tests."); opened and left empty, the button back. Coding's own chat is unchanged (orb, Send and Submit level at 720, 720, 721). Not checked: the end of the assessment in this version (the wrap-up questions), a phone, dark mode.

## No "Ivy is listening" in the chat (v239)

Aswin, with a screenshot of "Ivy is listening" and its small blue orb under the chat's text: "remove this". It is gone from every chat; that she hears the candidate is the input's orb (v236), blue and moving with their voice.

Checked headless: coding's chat (the orb, Send off and on), the whiteboard (`v231.cjs whiteboard`) and the spreadsheet (`v231.cjs spreadsheet`) runs to Finish.

## The small orb pulses (v238)

Aswin, with a screenshot of the chat input's orb: "the orb here needs to pulse when ivy is speaking or candidate is speaking". At 32 the orb's own swell (to 1.1) was three pixels and could not be seen. An orb of 40 or less (the 32 in the chat input and in coding's walkthrough band) now swells to 1.35 while Ivy speaks and shrinks to 0.7 with the candidate's voice; its place is 1.35 times its size, so the swell is not cut off. The 380 and 100 orbs are as they were.

Checked headless (scratchpad `v236-chat.cjs`): the chat orb's scale over 3 s while Ivy speaks swings between about 1.10 and 1.27 with her rhythm.

## Just "Ivy" in the chat header (v237)

Aswin, with a screenshot of the small orb dot beside "Ivy" in the chat's header: "remove from here and add just ivy logo". The project has no Ivy logo; asked, he chose just the word. The header of every chat (coding and the shell of the whiteboard and the spreadsheet) now reads "Ivy" in its H5 type with no mark.

## The chat input's orb on the left, Send on the right, level with Submit (v236)

Aswin, with a screenshot of the chat's Send button: "change this orb for both ivy speaking and when candidate speaking change kite icon only when typed something"; built as the orb in Send's place until something was typed, he then asked "move the orb to the left and show the send icon on the right as before align both with submit button". So the chat input's row (`ChatInput` in `Chat.tsx`, every chat) now has Ivy's orb at 32 on its left (orb-ui, as in the set-up and the room: orange while she speaks, blue and moving with the microphone while she listens) and Send on its right as before, off until something is typed. The input's foot padding is 8 (it was 16), so its row is level with Submit in coding's bar beside it (that bar is 52 high, its buttons in the middle).

Checked headless (scratchpad `v236-align.cjs`, coding at 1440 by 790 with the presenter's strip): the centres of Submit, the orb and Send at 721, 720 and 720; the orb orange while Ivy speaks; Send off when the box is empty and on with something typed.

## The 32 orb in coding's walkthrough band (v235)

Aswin, with a screenshot of Ivy's mark beside her line in the band over coding's workspace (the walkthrough, and her lines while the chat is shut): "use the 32px orb here". It is the orb-ui orb now, at 32 across (`ORB_MARK` in `IvyOrb.tsx`), as in the set-up and the room: orange while she speaks, blue while she listens (moving with the microphone). The other small marks (16 in the chat headers, 24 on the landing page and in the review) are unchanged.

Checked headless (scratchpad `v216-coding.cjs`): the orb beside her line in the band, blue as she waits for Got it; the walkthrough's twelve stops to the start, the announcement said.

## No Type instead on the call (v234)

Aswin, with a screenshot of "Type instead" under Ivy's line on coding's opening call: "this not needed since its going to be interactive". In the orb look the call has no Type instead; the candidate answers out loud (the plain look, still used by the stories, keeps it).

Checked headless (scratchpad `v233-coding.cjs` at 1100 by 800): nothing under the line while Ivy listens on the call; the spoken answer shown as the caption and on into the workspace.

## No call controls under Ivy's line, and the narrow set-up in the orb look (v233)

Aswin, with a screenshot of a camera and a settings button under Ivy's line on coding's opening call: "what is the cam n setting icon doing here?". They are the call's controls, which the set-up put under the line whenever the candidate's picture was not in the top bar. In the orb look they are gone from there; the orb and the line are the whole screen (the top bar keeps its settings beside the picture). Looking for where they came from turned up a set-up still in the old look: on a window under 820 wide the app treats it as a phone (`PhoneFlow` in `App.tsx`: the set-up, then the page that says the coding part needs a laptop), and that set-up now has the orb look as well.

Checked headless (scratchpad `v233-coding.cjs`): coding at 1100 by 800, every check and the call with nothing under the line, on into the workspace; at 800 by 900 the narrow set-up in the orb look, every step, then the laptop page.

## 24 over the set-up's checks, and the orb sizes from the screen itself (v232)

Aswin, with a screenshot of Yes and No just over the row of checks: "add 24px spacing between in all variants", then "maitain same 2 orb sizes in all variants". The squeeze came from the presenter's strip: the large orb was chosen from the window's height, and the strip, when open, takes 44 of it. Now `useOrbSize` measures the screen the orb is on (the set-up's page, 800 high for the large orb; the room under its bar, 736, so the two agree), so the orb is 380 or 100 the same way in every version with or without the strip. The row of checks keeps 24 over it (it was 40, set in v229). All the versions share this set-up (v230), so the gap and the two sizes hold in each.

Checked headless (scratchpad `v222-blocked.cjs` with the strip open, gap from the camera step's button to the row): 308 at 800 high and 336 at 830 (the small orb), 42 at 844 and 94 at 900 (the large one); 44 at 800 with the strip shut; nothing scrolls. The conversation run (`v225.cjs`) and the orb's places (`v224-still.cjs`) as before.

## No Done button on the whiteboard (v231)

Aswin, with a screenshot of "Done with this part": "remove this button from whiteboard". The candidate now ends a part by saying so ("I'm done", "that's it", "next part", "move on"). In place of the button, when the board has something on it for the part and has not changed for 30 seconds, Ivy asks once a part "Are you done with this part? Say so when you are, and I will take a look."; after that a plain yes ends it too. The walkthrough stop and the nudge say to tell her, not to press anything. Finish stays at the foot of the task at the end.

Checked headless (scratchpad `v231.cjs whiteboard` with `v231-whiteboard.cjs`): no button; "I'm done" on an empty board gets the nudge; a box drawn and the board left alone, she asks after 30 s; "yes" and she reads the board; the presenter's Next through the three parts to Finish.

## The orb set-up in every version (v230)

Aswin: "Apply the setup flow to other variants as well". The orb set-up of the conversation version (v221 to v229) is now every version's: coding (`Session.tsx` passes `orb`), the whiteboard and the spreadsheet (`AltShell` always passes it). The same white page, title, orb (380 or 100), two-line caption, the small orb beside the line on steps with something to show, no scrolling, and no Continue: once Ivy has said the set-up is done, the version starts by itself.

- **Coding's opening call** runs in the same screen after the checks. In the orb look the orb is Ivy's on the call: orange while she speaks, blue while she listens (moving with the microphone, which it opens itself, being allowed by then); her line, or the candidate's words as she hears them, is the caption under it. "Type instead" stays under the caption; a held call's notice (muted, camera off) shows there too. The old row with the small "you" orb and "Ivy is listening" is not shown in the orb look.
- **On a narrow window** the orb is always 100 (the 380 one needs 600 wide as well as 800 high).

Checked headless (scratchpad `v230-coding.cjs <w> <h> <kind>`): coding at 1440 by 900 and 1000 by 548 through every check, the call (Ivy speaking, listening with Type instead, the answer said aloud shown as the caption) and on into the workspace, nothing scrolling; the whiteboard at 1440 by 900 and the spreadsheet at 1000 by 548 through every check into their rooms, nothing scrolling. Not checked: a phone (the coding version runs on one), dark mode, the Storybook stories of the set-up (they still show the plain look, `orb` being off by default).

## Room over the set-up's row of checks (v229)

Aswin, with a screenshot of Allow camera sitting just over the row of checks: "button is too close". In the orb set-up the content hangs from the top and the row of checks from the foot, so the gap between them depended on the window: 9 at 760 high with the 380 orb. The row now always keeps 40 clear over it, and the 380 orb needs a window 800 high (it was 760), the height at which that fits; under 800 the orb is 100 (in the room too, so the set-up still runs into it unchanged).

Checked headless (scratchpad `v222-blocked.cjs`, gap from the camera step's button to the row): 129 at 548 high, 343 at 790 (100 orb), 44 at 800, 101 at 860; nothing scrolls on any conversation screen at 1440 by 800 (`v222-scroll.cjs`).

## The orb is blue while Ivy waits, and moves with the candidate's voice (v228)

Aswin: "the orb should turn blue and wait for candidates response show some movement in blue orb to show user audio is being detected".

- **Blue while she waits.** In the room the orb is blue exactly while Ivy waits for the candidate's answer, orange while she speaks, green at the end (it was blue whenever she was quiet and the microphone open, which did not say she was waiting).
- **It moves with the voice.** The microphone's level is gated (below about 0.012 RMS is silence) and rises fast above it (to 1 at about 0.1, ordinary speech), where it was the raw level times four and barely moved anything. The blue sphere pulses with it down to 0.8 across (the calm preset's 0.9 was hard to see), and its surface flows faster as the voice is louder; quick to rise (60 ms) and fall (220 ms). With no sound it rests at its full size.

Checked headless (scratchpad `v228-listen.cjs`): the orb is blue as Ivy waits on the first question; with Chrome's fake microphone (a quiet beep) the sphere's scale swings between 0.94 and 0.98 over 3 s in the beep's rhythm; with a silent microphone it settles at 1. Not checked: a real voice (expected to move it further, toward 0.8).

## Two orb sizes: 380 and 100 (v227)

Aswin: "i want only 2 size of orbs used 380px and 100px". The orb is now one of two sizes, its sphere's width at rest: 380 (`ORB_LARGE`) or 100 (`ORB_SMALL`), in `src/alt/IvyOrb.tsx`. Its place is a tenth larger (418, 110), for the swell while Ivy speaks (orb-ui's calm preset: 0.9 to 1.1 with the sound).

- **Where each is used.** In the set-up and the room, 380 on a window 760 high or more and 100 below that (`useOrbSize`), so nothing scrolls (v222). Beside Ivy's line on a busy set-up step, always 100. The sizes worked out from the window (96 to 320, and 104) are gone.
- **Drawn at its real size.** orb-ui measures its box on screen to size the sphere (when it starts, on a resize, on a window resize). A transform on anything around it counts in that measure. v226 drew it at 500 and scaled it down, which counted twice (the sphere came out about 318 at 380 and 23 at 100); the cause of v226's large orb was the set-up's move, which scaled the orb while it measured itself. Now the orb is drawn at its size and made afresh when the size changes (`key`), with orb-ui's grow-in entrance off, and the set-up's move slides it centre to centre with a fade instead of scaling it.
- **At rest while Ivy is quiet.** orb-ui's "thinking" state shrank and faded the sphere; the orb now rests (listening, no level) between her lines.

Checked headless: the drawn sphere measured from screenshots (scratchpad `v227-size.cjs`, coloured pixels): 368 to 394 across at 1440 by 900 (380 moving with the sound), 98 to 104 at 1000 by 548; the camera-blocked step's orb is 100 beside the line after the move (`v226-camblock.cjs`); nothing scrolls on any conversation screen at 1440 by 790 or 1000 by 548 (`v222-scroll.cjs`); the orb stays in one place per layout and the set-up runs into the room with the orb where it was (`v224-still.cjs`).

## The orb keeps its size when it moves beside the line (v226)

Aswin, with a screenshot of the camera-blocked step, the orb drawn large over the title and the browser help: "what is this". orb-ui's cloud draws its sphere at the size it starts with and does not redraw it when the size changes; the place beside the line was 80, but the sphere in it stayed at the size of the step before (187 on his window), spilling over everything, and stayed so. `IvyOrb` now draws it once at 500 and scales it to the size asked, so any size change (the set-up's move, a window resize in the room) is a transform; the set-up's move plays as before. The orb beside the line is 104 (80 read small next to the text); everything still fits at 1000 by 548.

Checked headless (scratchpad `v226-camblock.cjs`: microphone allowed, camera refused; frames 30 ms to 3 s after the change): the orb's box and its drawing are the same size from 200 ms on, beside the line. At 1000 by 548 the blocked microphone (help to 421, Try again to 468, checks at 519) and the camera's picture (to 497) fit; the orb's places are unchanged (`v224-still.cjs`).

## Ivy reacts to answers in the conversation version (v225)

Aswin: "make the conversation only interview more interactive". Asked, he chose two of four ways: Ivy reacts to answers, and live answer feedback.

- **Ivy reacts to answers** (`src/alt/Conversation.tsx`). Each question has things a candidate may bring up (the checkout or the cart, hooks or a refactor, tests, a design system; a store, lifting state, server data; the profiler, re-renders, loading; screen readers, the keyboard, labels and focus; a recording or data, a compromise, the designer or manager), each with a follow-up built on the words they used and a short reply to fit ("A checkout is a good one to own. What was the hardest part of it to get right?", then "Getting that right takes care. Thank you."; "You mentioned a Zustand store. When has one been more trouble than it was worth?"). With none of those, she picks up a phrase of theirs ("You said you used the timeline in the browser tools. Tell me a little more about that."); with neither, the question's own follow-up. Their words are echoed in their own case. There is no language model behind it (the app has none): rules on the words, so it is quick and predictable.
- **Live answer feedback.** While the candidate answers, the words Ivy picks up are in the primary text colour among the rest, as they are said; and the orb nods (a short swell) with each new word (`IvyOrb` takes `nod`).
- **An answer that starts with a question word is an answer.** While Ivy waits for an answer, what is said counts as a question to her only when it plainly asks her something: a question mark, "can you" and the like, or asking for the question again, the time left, a skip or a break (`asksIvy` in `useIvy.ts`). Before, "When everything went into it..." or "How long each render takes" was answered as a question. This holds in the whiteboard and spreadsheet versions too.

Checked headless (scratchpad `v225.cjs conversation` with `v225-conversation.cjs`): "checkout" lit while the short answer is said; the checkout follow-up and its reply; the Zustand store follow-up in the candidate's case; the phrase follow-up on an answer with no known topic; an answer starting with "When" taken as an answer; the presenter's Next to Finish. The whiteboard and spreadsheet runs pass as before. Not checked: a real voice's recognition errors against the rules.

## The orb stays still, captions are two lines, and the set-up runs into the interview (v224)

Aswin: "the orb shouldn't move up and down only when setup transition smoothly to horizontally aligned with caption and move up to show the setup components", then "captions show only 2 lines at a time", then "no need for continue button start seamlessly after setup is done". Three prompts on the same screens, made in one version.

- **The orb stays still.** In the room the stack was centred, so the orb moved whenever the line changed length or Finish came; now the room is laid out from the top, the line is always two lines high and Finish's room is kept before it comes. In the set-up the orb sits in the same place on every step with the large orb; beside the line it is in a row of a fixed width, so the line's length does not move it either.
- **The one move it makes.** When a set-up step has something to show (the camera's picture, the browser's help, a field, the diagnostics), the orb shrinks and slides to the left of the line, and the two go up to make room; when the step ends they go back. Played from where they were to where they are (300 ms, the picture's ease), the orb scaling as it goes.
- **Two lines of caption** (`src/alt/TwoLines.tsx`), in the room and the set-up: while Ivy speaks, the line with the word she is on stays in view (the second line once the first has been read), and the lines slide up as she goes (200 ms); otherwise the end of the text is in view (the candidate's newest words, the end of her line). The whole text stays in the page for screen readers.
- **No Continue.** In the orb set-up, once Ivy has said the set-up is done, the interview starts by itself after a beat (700 ms). The room now has the set-up's title position, orb size (96 to 320, from the window's height) and orb place, so the move from one to the other changes only the words.

Checked headless (scratchpad `v224-still.cjs`, which samples the orb's box every 150 ms): at 1000 by 548 the orb is at one place on every set-up step with the large orb (top 129, 128 across), one place beside the line (left 120), and in the room exactly where it was at the end of the set-up; the same at 1440 by 790 (top 141, 320 across). The move beside the line runs as an animation. The flow goes from the set-up into the room with no Continue. Not checked: how the move looks to the eye at full speed (only sampled), a real voice's pace against the two-line captions.

## The busy set-up steps have the orb beside Ivy's line (v223)

Aswin, with a screenshot of the blocked-microphone step (the browser help over the row of checks, its captions centred): "this also is cluttered", then "you can resize the orb and align the caption horizontally with the orb to fit in the setup components". In the orb set-up, a step with something to show (the camera's picture, the browser's help to unblock the microphone or camera, a device field, the diagnostics) has the orb at 80 beside Ivy's line, in N2 and left aligned, instead of a large orb over a line in N1. The steps with only a button keep the large orb over the line. What is under the line is left aligned (the help's captions no longer centred).

Checked headless at 1000 by 548 (scratchpad `v222-blocked.cjs`): the blocked microphone (help 229 to 397, Try again 408 to 444, checks 519 to 537), the camera's picture (229 to 497), every other step as before, nothing scrolling.

## No scrolling in the conversation flow (v222)

Aswin, with a screenshot of the conversation set-up's camera step running past the bottom of a short window: "i dont want scroll in any screen". Checked on every screen of the conversation flow at his window (about 1000 by 548) and at 1440 by 790; nothing scrolls now.

- **Set-up, orb look.** The page no longer scrolls: the column is the window's height under the bar, gaps shrink on a short window, the orb is sized from the window's height (96 to 320), and the camera's picture takes the height that is left (16:10, up to 325 high).
- **The conversation room.** The orb's box is the window's height less about 420 (120 to 500), and the gaps shrink, so the title, the orb, two lines and Finish always fit.
- **The consent step** on a window under 640 high: tighter padding and gaps, and its list and note in Tessera's P2 values instead of P1 (a small rule in `index.css`, as `t-p1` and `t-p2` are plain classes).
- **The other versions' set-up**: the camera's picture may go down to 200 wide, so its step no longer runs 4 past the window.

Checked headless (scratchpad `v222-scroll.cjs <kind> <w> <h>`, which looks for any element that scrolls and any button cut off): the conversation flow from the landing page to feedback at 1000 by 548 and 1440 by 790, clean. Still scrolling, by nature, in the other versions at 1000 by 548: the chat's history (whiteboard, spreadsheet) and the spreadsheet's grid sideways. The coding version's screens were not run through this check.

## The conversation version's set-up in the orb style (v221)

Aswin: "use the orb style ui for setup as well". `Setup` takes `orb`, and the conversation version uses it (coding, the whiteboard and the spreadsheet keep their set-up). As in its room: a white page, a title in H1 ("Let's get you ready for your interview", then "All set! Let's begin"), the orb-ui orb (orange while Ivy speaks, blue on the candidate's turn, green when all is set) and her line under it in N1, text tertiary. The orb moves with the set-up's own microphone check (`IvyOrb` takes `level`, so it does not open the microphone itself before it is allowed), and takes the place of the level bars; it shrinks while the camera's picture is up. The buttons, the device fields, the help and the row of checks are as before, centred. No name row.

Checked headless (scratchpad `v221-setup.cjs`): every step in the new look (welcome, sound, microphone asked, listening, heard, camera asked, picture, ready) and Continue into the room. Not checked: dark mode, a phone, the blocked and not-found states on screen.

## No corner shapes in the conversation room (v220)

Aswin: "remove assets from corners in conversation only screen". The Figma ornaments are gone from the conversation room; the stage is plain white with the title, the orb and the line.

Checked headless: the room without them, the full run to feedback.

## No walkthrough in the conversation version (v219)

Aswin: "no need for walkthrough in conversation only". After her hello Ivy goes straight to the start (the timer and the recording); the hello now says to answer once she has finished speaking. The set-up's last line reads "Recording starts when the interview begins."

Checked headless: no walkthrough, the timer starts after the hello, the full run to feedback.

## No Check my work button on the spreadsheet (v218)

Aswin, with a screenshot of the button: "no need for this button in spreadsheet". Ivy now checks a task's cells by herself once all of them have something in them and the typing has stopped for 1.5 seconds; the same cells, unchanged since her last check, are not checked again. Saying "I'm done" still asks her to check (with empty cells: "These cells are still empty. Fill them in, and I will check them."). With checks coming by themselves she moves on after the third try instead of the second. The walkthrough stop that pointed at the button now says this over the tasks. Finish is still at the foot of the tasks at the end.

Checked headless (scratchpad `v215-spreadsheet.cjs`): no button; part of the column filled, no check; the last cell filled, she checks by herself and marks E6; E6 fixed in the formula bar, checked again by herself and right; "I'm done" over the empty month totals gets the empty line; the presenter's Next through to Finish (E8 77,700, B8 24,300, F2 0.21).

## The conversation orb is orb-ui (v217)

Aswin: "https://github.com/exprmntl/orb-ui use this for orb component". orb-ui 0.10.1 (MIT, from npm) is installed, and the conversation room's orb is its `Orb` (`src/alt/IvyOrb.tsx`): the "cloud" theme, calm preset, not clickable, in controlled mode (no voice provider; Ivy's state is its signal). It is speaking while Ivy talks and listening while she waits, with the Figma colours as its palette: red 400 to yellow 200 for Ivy, blue 300 to purple 300 for the candidate, green 200 to yellow 200 at the end. While she listens it moves with the microphone's level (an analyser on the microphone; nothing is recorded); while she speaks it follows a speech rhythm, since the browser voice gives no level to read. The sphere fills about three quarters of the Figma box (diameter ratio 0.66, cloud's own is 0.55). The Figma SVG orbs are gone.

Checked headless: the orb drawn in all three colours at the right turns, the full run to feedback. Not checked: how it moves with a real voice and microphone.

## No Previous and Next widget in the walkthrough (v216)

Aswin, with a screenshot of the widget: "remove this from all versions". The Previous and Next widget in the bottom left corner is gone from the coding walkthrough (`Session.tsx`) and from the shell of the other versions (`AltShell.tsx`). Ivy still goes through the stops by herself. The presenter's Next (n) now steps the coding walkthrough a stop at a time (it used to skip all of it), as it already did in the other versions; after the last stop the assessment starts with Ivy's announcement.

Checked headless (scratchpad `v216-coding.cjs`, `v216.cjs`): coding has no widget, and Next goes through the six stops to the start with the timer running; the whiteboard and the spreadsheet have no widget and Next takes their walkthrough to the start.

## The conversation room from Figma, with no chat (v215)

Aswin: "use this for conversation only", with the Figma page V8 Interview Rooms (node 946:3967), then "no need for chat here". The page has three takes on the same voice-only room; asked, he chose the two-colour orb, with the Figma centre and the top bar kept (timer, recording dot, Leave).

- **The room** (`src/alt/Conversation.tsx`): one white stage under the top bar, with the Figma corner ornaments. The title in H1 counts down the questions: "We have a few questions for you. It will be short" (the Figma copy reads "We have few questions for you, It will be short"), "2 more to go", "1 more to go", "Final question", "All set! Thank you". Under it the orb in the Figma 500 box, orange while Ivy speaks, blue while she listens, green at the end, crossfading (the Figma SVGs). Under the orb one line in N1, text tertiary: what Ivy says as she says it, what she hears the candidate say, or the question while she waits. Finish under it at the end.
- **No chat.** `AltShell` takes `chat={false}`; the room is the whole width. The candidate answers out loud only. Their picture stays in the bar (`SelfView` takes `pinnable={false}`), since there is no column to keep it in.
- **Walkthrough stops**: the orb, the line, the title.

Checked headless (scratchpad `v215.cjs` with `v215-conversation.cjs`): no chat; the orb orange while she speaks and blue while she listens; the spoken answer shown under the orb; a short answer gets "say a little more", then the follow-up; a question answered in the line; the titles counting down to "All set! Thank you" with the green orb; Finish to the feedback page. Not checked: dark mode, a real microphone.

## The spreadsheet version (v214)

The third version of the v212 prompt ("Excel session ... with ivy voice"; asked, Aswin chose a spreadsheet without Excalidraw), "Data analyst spreadsheet assessment", 40 minutes (`src/alt/Spreadsheet.tsx`, `src/alt/formula.ts`). The shared shell of v212 round a small sheet of a bookshop chain's sales: six stores (Bengaluru, Chennai, Delhi, Kochi, Mumbai, Pune), January to March.

- **The sheet.** Columns A to G, rows 1 to 12, column letters and row numbers on a grey edge (the selected cell's highlighted), the data in grey cells that cannot be changed, white cells to work in. A formula bar over it with the cell's name and what was typed in it. A click selects a cell; typing or a double click edits it in place; editing in the formula bar shows the text in the cell; Enter keeps it and goes down, Tab goes right, Escape lets it go, the arrows move, Delete empties it. Numbers are right aligned, with thousands separators.
- **Formulas** (`formula.ts`): numbers, cell references, ranges, + - * / and brackets, a trailing %, and SUM, AVERAGE (or AVG), MIN, MAX, COUNT and ROUND. An empty cell counts as 0; #ERROR, #DIV/0 and #CYCLE show in the error colour.
- **The tasks**, on the left as on the whiteboard: totals by store (E2 to E7), totals by month and the quarter (B8 to E8), growth from January to March (F2 to F7; a fraction like 0.21 or a percentage like 21.43 are both right). "Check my work", or saying "I'm done", has Ivy check the task's cells: the wrong ones are marked in the error surface colour and named ("Not quite yet: E6 and E7 do not add up."); right, she says so, and notes when numbers were typed in instead of worked out with a formula. After a second try she moves on. A last spoken question: which store would you look into first, and why. Then Finish.
- **Questions she answers here**: formulas and sums, percentages and growth, typing numbers in, the grey cells, which task; plus the shared ones. What is said while working is kept in the chat with no reply, as on the whiteboard.
- **Presenter.** Next while the candidate works fills the task's cells with formulas and checks them.

Checked headless (scratchpad `v212.cjs` with `v212-spreadsheet.cjs`): title and 40 minutes on the landing page; typing into a grey cell changes nothing; formulas and numbers typed by the keyboard (E2 shows 13,950 from =SUM(B2:D2)); Check with E6 wrong and E7 empty marks and names both; fixed through the formula bar and "I'm done" said aloud, she says it is right and notes the typed numbers; the presenter's Next completes tasks 2 and 3 (E8 77,700, B8 24,300, F2 0.21) and the last question; all three tasks ticked and Finish shown. The formulas were also run on their own (sums, ranges, %, ROUND, MIN and MAX, a cycle, a division by zero, a broken formula). Not checked: dark mode, a real microphone, the presenter's switch between versions by clicking.

## The whiteboard version, in Excalidraw (v213)

The second version of the v212 prompt ("whiteboard session with excalidraw with ivy voice"), "Front-end developer whiteboard round", 45 minutes (`src/alt/Whiteboard.tsx`, `src/alt/Board.tsx`). The shared shell of v212 round an Excalidraw board (`@excalidraw/excalidraw` 0.18.1, the version Aswin's other projects use; its menu without open, save, export and background colour, no image tool).

- **The room.** The task on the left in three parts (Screens and flow, Components and data, Data from the server): the part in hand open with what to draw, a tick on each part done, "1 of 3 done" in the header, and "Done with this part" (Tessera primary button) at the foot, on only while a part is being drawn. The board in the middle, Ivy's chat on the right.
- **How a part goes.** Ivy says what to draw. The candidate draws and talks it through: what they say while drawing is kept in the chat and she does not reply to it (a question still gets an answer). "Done with this part", or saying "I'm done", ends the part. She then reads the board (shapes and arrows added for the part, the words written on it) and says what she sees ("I can see three shapes and two arrows, labelled Screen, Cache and API /books."), then asks one question about it; with no arrows the question is about how things connect. A part with almost nothing on it gets a nudge first, once. After the last part the board is read only and Finish takes the place of Done.
- **Questions she answers here**: how to draw (the tools, writing in a box, undo), which part, whether it has to be neat; plus the shared ones (time, repeat, microphone, recording).
- **Loading and error states** (UX-1341): the board loads on its own; while it does the middle says "Loading the whiteboard" with a spinner, and if it fails, "The whiteboard did not load", what to do, and Try again.
- **Presenter.** Next while the candidate is drawing draws three labelled boxes with arrows for the part and presses Done for them; the other moments are as in v212.

Excalidraw keeps its own keyboard shortcuts, so v and n for the presenter do nothing while the board has the keyboard; press them after clicking outside the board, or use the strip's buttons.

Checked headless (scratchpad `v212.cjs` with `v212-whiteboard.cjs`): title and 45 minutes on the landing page, the board and its toolbar load, Done with nothing drawn gets the nudge, a box drawn with the mouse, a remark said while drawing is in the chat with no reply, "I'm done" said aloud ends the part and Ivy reads the board, the presenter's Next draws and answers through parts 2 and 3 (read as "three shapes and two arrows, labelled BookList, SearchBar and BookCard" and "... Screen, Cache and API /books"), all three parts ticked and Finish shown. Not checked: the error state (not forced), dark mode, a real microphone.

## Versions, and the conversation-only version (v212)

Aswin: "create a version for 1. conversation only with ivy voice, 2. whiteboard session with excalidraw with ivy voice 3. Excel session with excalidraw with ivy voice. add a dropdown in presenter v toggle from where i can switch between different versions". Asked, he chose a spreadsheet (no Excalidraw) for the third, and a full flow with its own task for each. He then shared UX-1341 (extend the coding UI with whiteboard, slides, grid and HTML sections, one layout family), UX-1344 (first-party audio and video Ivy interview) and UX-1345 (project set-up in the planner) as background. This version has the switch and the first new version; the whiteboard and the spreadsheet follow in v213 and v214.

- **The switch.** In the presenter's strip (v), at the left next to "Presenter", a dropdown names the version that is on (Coding, Conversation only, Whiteboard, Spreadsheet) and opens Tessera's menu upward. Picking one opens that version from its landing page; the choice is kept in the browser and in the address (`?kind=`), and the strip is open again after the switch. The application link has no presenter and is always the coding session (`src/kind.ts`, `src/KindSwitch.tsx`).
- **What every new version shares** (`src/alt/AltShell.tsx`, `src/alt/useIvy.ts`): the same landing page (its title and length per version), Ivy's set-up of sound, microphone and camera (her last line per version), then the room in the coding session's layout family: the top bar with the logo, the timer once the assessment starts, the candidate's picture with the recording mark, and Leave; the version's workspace in the middle; Ivy's chat on the right, open to the end. Ivy shows the room first (ring and pointer on each part, Previous and Next in the bottom corner), then announces that the assessment begins, and the timer, recording and Leave start with her line. Her rules are the coding session's: the microphone always on, she hears the candidate whenever she is not speaking or answering, she is never cut short, nothing more can be asked until she has answered, and an answer goes by voice or typing. The end is the feedback page, then a close card. The presenter's strip in these versions has the dropdown, Ivy's sound, pause, the step she is on, and Next (n), which says or does the candidate's part.
- **Conversation only** (`src/alt/Conversation.tsx`), "Front-end developer interview", 30 minutes. No workspace: the middle is Ivy's stage with how far along the interview is (a block per question, "Question 2 of 5"), her mark, the question in H2 filling in as she says it, and under it what she hears the candidate say, or that she is listening. Five questions (a project they are proud of, where state belongs, a slow page, keyboard and screen reader use, a disagreement), each with a follow-up; an answer under eight words gets "Could you say a little more about that?". Asked something (how many questions, the time, to repeat the question, the microphone, the recording, a break), she answers and goes back to waiting. At the end she thanks them and Finish goes to the feedback page.

Ivy's voice: the ElevenLabs account behind `/api/tts` refuses every line at the moment ("Your subscription has a failed or incomplete payment"), so in every version, coding included, Ivy speaks with the browser's own voice until the invoice is paid.

Checked headless (scratchpad `v212.cjs` with `v212-conversation.cjs`, a stand-in for speech to text): the landing page says "Front-end developer interview" and 30 minutes, the dropdown in the strip names the version, the set-up's last line names the room, the walkthrough has Previous and Next, after it the timer, Leave and the recording mark come on, a short spoken answer gets "say a little more", a full one the follow-up, "how many questions are there?" is answered, the presenter's Next goes through to Finish, and Finish opens the feedback page. Not checked: the dropdown's switch itself by clicking, a real microphone, dark mode, phone width (the new versions are for a laptop; on a phone the set-up runs and then the page says a laptop is needed, as for coding).

## Storybook link republished at v211 (Nov 30 2026)

Aswin: "push to storybook link". https://ivy-candidate-stage-storybook.vercel.app now has the Storybook as it is at v211 (240 stories; it was at v147). Built with `npx storybook build`, published from `storybook-static` to its own Vercel project, the `.env.local` the link step writes removed before the deploy (the live link serves no such file). Checked on the live link: 240 stories in its index, and the whole-prototype story opens on the landing page with the 36 high Tessera Start button, no errors. The app links were not touched.

Stale stories that are still there and show controls the app no longer has: "The candidate is muted" and "Muted while Ivy listens" (Call), "Call: the candidate is muted" (Set-up), the "You are muted" bar (Headers), and "Chat hidden: Leave stays at the top right" (Call), whose button was removed in v209.

## No camera button beside the small picture in the bar (v211)

Aswin: "no need to show camera icon in collapsed view". In the top bar, beside the candidate's small picture, there is only Settings now; the camera on and off button is gone from there, on the opening call and over the workspace (`barControls` in `src/Session.tsx`, handed to the set-up as `barControls` on `SetupDock` and `SetupCall`). The tile in the corner, the expanded view, keeps the camera button and Settings as before. The camera-off notice in the bar is unchanged.

My reading: "collapsed view" is the small picture in the bar, as against the tile in the corner, and "camera icon" is the camera button there. Say if it was another camera icon.

Checked headless (scratchpad `v210.cjs`): the bar's buttons are the picture, Settings and Leave; in the corner only Leave is left in the bar. Not checked: the corner tile's buttons by eye, the opening call by eye.

## Nothing in the bar while the camera is in the corner (v210)

Aswin, with a picture of the dashed box with the red dot and the arrows-in glyph that held the picture's place in the top bar while the picture was kept in the corner: "no need to show this". While the picture is in the corner the bar shows nothing of it: no mark, no controls, no notice. The red recording dot goes with the picture to the tile in the corner (`SelfCard recording`), and the tile's own button puts it all back in the bar.

Checked headless (scratchpad `v210.cjs`): in the workspace, pressing the picture leaves only Leave in the bar and the tile in the corner with the red dot; the tile's button brings the picture, camera, settings and the dot back to the bar. Not checked: the opening call's tile by eye.

## The chat cannot be closed (v209)

Aswin: "don't let the chat close". The button in the workspace's tab bar that showed or hid the chat with Ivy is gone, with `onToggleChat` and the `chatOpen` state behind it. Once Ivy brings the chat in during the walkthrough it stays open to the end; there was no other way to close it (the chat's header has no close). The "Chat Shown" and "Chat Hidden" events are gone with it.

Checked headless (scratchpad `v209.cjs`): in the workspace the chat is in, and no button shows or hides it. Not checked: the walkthrough's chat stop by eye.

## The microphone is always on and cannot be turned off (v208)

Aswin: "lets keep the mic on and not let the user turn if off". The microphone button is gone from the chat's input (Send is the only button there), and nothing else turns the microphone off; there was already no mute control in the top bar or the settings. Ivy hears the candidate on her own, with nothing to press:

- She hears them whenever she can take what they say: any time she is not saying a line herself and is not in the middle of answering a question. While she speaks she does not listen, so she does not hear her own voice and is not cut short (v201); while she answers nothing more can be asked (v202). "Ivy is listening" with the candidate's blue orb is at the left of the input whenever she hears them.
- What is said goes to her as typing does: an answer when she is waiting for one, a question any other time. Two seconds of quiet after the words send it. Her next scripted line waits while the candidate is in the middle of saying something.
- Where the browser has no speech to text she can only tell that an answer was given, so there the microphone is used only while she waits for one, as before.
- Asked to mute or turn the microphone off, she says it stays on for the whole assessment and cannot be turned off; asked where it is, she says it is always on.
- `talk`, `pressMic`, `heldOff`, the ten second close, the input's `talk` prop and the unused `MicBars` are removed; `micOn` is a constant.

This means everything the candidate says aloud while Ivy is quiet reaches her and gets an answer, including thinking aloud while coding (my reading of "keep the mic on"; say if only questions should be taken).

Checked headless (scratchpad `v208.cjs`, with a stand-in for speech to text): no microphone button, not listening while she says her announcement, listening by itself once she is quiet, a spoken question answered about two seconds after it is said (the two seconds of quiet), not listening while she answers and listening again after, "how do I mute my mic" answered as above, no microphone control in the top bar. Not checked: a real microphone and voice, the opening call by ear.

## The landing page uses only Tessera's button and type (v207)

Aswin, after asking the size of the Start button: "use only tessera button and typography". Everything v206 set outside Tessera is back on Tessera's own styles, as they are:

- Start is the Tessera primary button with nothing changed: 36 high, radius 8, label 14 medium (v206 had made it 48 high, radius 12, label 16). On the phone it is still as wide as the screen, but is otherwise the same button (it had been 52 high, radius 12, label 16 since the phone layout was made).
- The title is H1 (30 on 38) on a wide window and H2 (24 on 32) on a phone. The `.landing-title` style (40 on 48) is removed, and so is the set-up's `setup-line` here, which the closed-invitation and "You did not give consent" pages used.
- Ivy's line is P1 with the 24 orb again; the duration and expiry stay P2 over H2 on a wide window (P3 over H3 on a phone).
- The Terms and Privacy links lose the medium weight they had over P3.
- With the type back to its own sizes, the gaps go back to the ones Aswin asked for: 24 over and under the rule (v200), 16 between the agreement line and Start (v203), 40 over the numbers.

The words stay where v206 put them: closer to the picture and level with its middle.

Checked headless (scratchpad `v207.cjs`, `btn.cjs`) at 1440 by 790 and 390 by 800: every piece of text on the first page is one of H1, H2, H3, P1, P2, P3 or the button's own label, Start is 36 high with radius 8, and the words are level with the picture. Not checked: the consent, closed-invitation and "You did not give consent" pages by eye, dark mode.

## The landing words are larger, closer to the picture and level with it (v206)

Aswin, with a picture of the landing page: "move a little closer to the asset and fill the content vertically and center align it vertically with the asset". Asked which way to fill, he chose spreading the words over the picture's height (title level with its top, Start with its foot). That was built first and he said "nope, not good", so it is not what is here. What is here:

- The words are in the middle of their half from top to bottom again, level with the middle of the picture. This undoes the top alignment of v204. Two equal empty parts hold them there, and Help is at the foot of the lower one.
- They start closer to the picture: `clamp(3rem, 6cqw, 6rem)` from the divider (86 on a 1440 wide window, where they were 121).
- To fill more of the picture's height the first page is a size larger on a wide window: the title 40 on 48 (`.landing-title`, over the largest Tessera heading), Ivy's line 18 with a 32 orb, the labels P2 and the values H2, 32 over and under the rule, and a 48 high Start button. The phone layout keeps its sizes.
- The picture's side is worked out once (`--pic`) and is a little smaller on a short window (`100dvh - 14rem`, 566 at 790 high, where it was 600), so the words and Help fit beside it.

Checked headless (scratchpad `v206.cjs`) at 1440 by 790, 1280 by 720, 1100 by 700, 1920 by 1000 and 390 by 800: the middle of the words within a pixel of the middle of the picture, Help 24 from the foot and in line with the title, no scrolling, the consent page centred the same way. At 1440 by 560 the page scrolls. Not checked: the closed-invitation and "You did not give consent" pages by eye, dark mode.

## Help is at the foot of the landing page (v205)

Aswin, with a picture of the "Help: hiring@northwind.example" line: "move this to the bottom". The Help line is no longer under Start; it sits at the foot of the words' half, 40 from the bottom of the window, in line with the words. The same on the consent page. On a window too short for the page it comes last, after everything else, when scrolled to. On a closed invitation the line ("For a new invitation: ...") stays under the words, since writing in is the one thing left to do there (my choice).

Checked headless (scratchpad `v205.cjs`) at 1440 by 790, 1280 by 640 and 390 by 800, on the first page and the consent page: Help in line with the title, 40 from the foot where the page fits, last on the page where it scrolls. Not checked: the closed-invitation page by eye, dark mode.

## The landing words start near the top of their half (v204)

Aswin, with a picture of the empty band between the top bar and the title: "too much space here". The words on the landing page are no longer in the middle of their half; they start `max(5rem, 12vh)` under the bar (95 on a 790 high window, where the gap was 178). The picture stays in the middle of its half, and the phone layout is as it was. The space this takes from over the title is now under Help, at the foot of the page.

Checked headless (scratchpad `v196.cjs`) at 1440, 1280, 1100 and 1920 wide and at 390: the title's place, no scrolling, and the consent page still fits at 1440. Not checked: the closed-invitation page and the "You did not give consent" page by eye.

## More space between the agreement line and Start (v203)

Aswin, with a picture of "By continuing, you agree to our" right over the Start button: "add spacing between". The gap between the agreement line and Start on the landing page is 16 (it was 8).

Checked headless (scratchpad `v203.cjs`): 16 between the line and the button, on the page as it is after consent was given before.

## Nothing more can be asked until Ivy has answered (v202)

Aswin: "once asked something, don't let the user ask anything until ivy finishes responding". From a question (typed or said) to the end of Ivy's answer to it, the chat's input is off: the field cannot be typed in, the microphone is off, and the field reads "Ivy is answering". The input keeps its place and its colour. When she has answered, it is on again, and the cursor is back in the field if the question was typed. A question typed with the microphone open closes the microphone, so it cannot hold her answer up.

Checked headless (scratchpad `v202.cjs`): after a question the field and the microphone are off and the field says she is answering, a second question typed then is neither in the field nor in the chat, the input is on again when her answer ends with the cursor in it, and the next question is answered at once. Not checked: a question said aloud, with the real voice.

## The candidate cannot stop a response of Ivy's (v201)

Aswin, with a picture of the "You stopped this response" line: "don't let the user stop any response". Nothing the candidate does cuts Ivy short now.

- The Stop button is gone from the chat's input, and the "You stopped this response" line with it (`ChatStopped`, the `stopped` tone and `onStop` are removed).
- The microphone button is off (half strength, not pressable) while she is saying a line. It used to stop her and open.
- A question asked while she is saying a line no longer cuts the line, which v199 had it do. Her line goes into the chat whole at once, the question under it with the three dots, she finishes saying the line, and the answer starts the moment it ends. Asked while she is quiet, the answer still starts at once.
- Whether she is saying a line is now counted from the line itself (`lineOn`), not read from her state, which stays "speaking" after some lines. This is what keeps the v199 fix (no waiting for her next scripted line).

Checked headless (scratchpad `v201.cjs`): no Stop button and the microphone off while she speaks, a press on it does nothing, a question asked during the start announcement has the announcement whole over it and its answer when the announcement ends (7 seconds later), a question asked when she is quiet is answered in under a tenth of a second, no stopped line anywhere. Not checked: with the real voice, the Storybook stories by eye.

## Less space around the rule on the landing page (v200)

Aswin, with a picture of the duration and expiry, the rule, the agreement line and Start: "too much spacing". The space over the rule is 24 (it was 40) and under it 24 (it was 32). Nothing else on the page moved: the 40 between the Ivy line and the numbers and the 40 over Help are as they were.

Checked headless (scratchpad `v200.cjs`): 24 over and 24 under the rule at 1440 wide, and the phone layout unchanged. Not checked: the page with the agreement line showing (consent given before), by eye.

## Ivy answers at once when asked (v199)

Aswin, with a picture of the chat (his question "where is the book js file" under Ivy's start announcement, and only the three dots after it): "respond quickly when asked anything". Two things were making her slow, and one thing was making her answer vague.

- After the start announcement Ivy stayed in her "speaking" state though she had finished, and a question only gets an answer at once when she is not speaking. So the question waited for her next scripted line, which could be minutes away. She now goes quiet when the announcement is said.
- A question asked while she really is speaking used to wait for the end of her line. Now it cuts the line: the line goes into the chat whole, over the question, and the answer starts. A second question cuts the answer to the first the same way. Her script goes on after the answer.
- "the book js file" was not matched to `books.js`, so she pointed at the whole files pane. A file is now found from its name as it is spoken: the name's words with or without the last s, then its ending or the word "file" ("book js", "search bar jsx", "app dot test dot jsx", "styles file").

Checked headless (scratchpad `v199.cjs`): asked during the announcement, after she had gone quiet, and twice in a row; each time the first words of the answer were in the chat in under a tenth of a second, the chat kept the order said, books.js was ringed, and she was quiet at the end. Not checked: with the real voice. With it the wait for the clip of the answer (the three dots) is still there, about a second, and this change does not shorten that.

## No Start assessment button: Ivy announces the start (v198)

Aswin: "no need for start assessment button. Let ivy announce the assessment begins now and the timer and recording starts. User can click next till the point where ivy announces". The walkthrough's widget is Previous and Next only. After the last stop (said to its end, or passed with Next) the assessment starts by itself: Ivy says "That is the workspace. The assessment begins now. The timer and the recording have started. I will check in after each step.", and with her line the timer, the recording mark and Leave come on and the widget goes. Start assessment, Replay walkthrough and the line asking to press the button are gone. This reverses the v189 choice that nothing starts by itself, and with it the candidate can no longer skip the walkthrough in one press or play it again (Previous still goes back while it is on). The presenter's `n` still skips it.

Checked headless (scratchpad `v198.cjs`): two buttons at every stop, Previous off at the first, back a stop works, and after Next on the last stop (13) the timer runs from zero, the recording mark and Leave are on, the widget is gone and the announcement is in the chat. Not checked: the walkthrough left to run to its end by itself with the voice, `?demo`, `?walk=big`.

## A file Ivy points at is scrolled into the clear (v197)

Aswin, with a picture of the README row half under Progress, with the ring, Ivy's pointer and the walkthrough's widget all on top of one another: "i don't want this clutter to happen. scroll to show the file". Whatever Ivy rings is brought into the open first: if it is in a list that scrolls (the project files, the brief, the chat) and is not fully in view, or is under the walkthrough's widget, the list scrolls until it is in the middle of what can be seen (`reveal` in `src/Session.tsx`). Something already in the clear is left where it is. The ring is also cut to what can be seen of its part, so it never runs on over Progress, and the ring and the pointer follow the list while it scrolls.

Checked headless (scratchpad `v197.cjs`) at 1440 by 790 and 1280 by 600, at the README, src and help stops: the row whole and over Progress, the ring clear of Progress and of the widget. At 600 high the README row had been under Progress and is now in the middle of the list. Not checked: a file Ivy points at in answer to a question, by eye.

## The landing page has less empty space (v196)

Aswin, with a picture of the landing page: "too much empty space". He did not say which part, so this is my reading: each half of the page held a small thing in the middle of a large empty pane. The picture now grows with its half (as wide as the half and as high as the window allow, up to 600; it was 440), and the words sit in the middle of their half instead of against the divider with the rest of the half empty. Type sizes, the words themselves and the one-column phone layout are as they were. The space over and under the words is still there, since nothing was added to the page.

Checked headless (scratchpad `v196.cjs`) at 1440, 1280, 1100 and 1920 wide and at 390: the picture's size and margins, the words centred, no scrolling, and the consent page still fits at 1440. Not checked: dark mode, the closed-invitation page by eye.

## The typing line turns back into the link when clicked away from (v195)

Aswin, on the opening call's "Type your answer" line: "when i click out the input should turn back to button". A press anywhere outside the line with nothing typed turns it back into the "Type instead" link. Escape with nothing typed does the same. If something is typed the line stays open, so the words are not put out of sight (my choice, not asked for).

Checked headless (scratchpad `v195.cjs`): the link back after a press outside, the line and its words kept when something is typed, the link back after Escape. Not checked: phone widths, dark mode.

## Start assessment is the primary button throughout (v194)

Aswin, on the walkthrough widget: "make start assessment primary button". Start assessment is the filled primary button at every stop of the walkthrough, not only at its end. Previous and Next stay quiet beside it.

Checked headless (scratchpad `v192.cjs`): the button filled at the first stop, the second, the end and after Replay.

## Leave comes when the assessment starts (v193)

Aswin: "show leave only after candidate clicks start assessment or assessment begins after the walkthrough. till then show the video tile and icons in the top right corner and when assessment starts push the tile and button a little towards the left and add leave button".

- **No Leave before the assessment starts**: not on the set-up, not on the opening call, not during the walkthrough. (v171 had put it on every page from the set-up on.)
- **Until then the candidate's picture and its controls are at the right end of the bar**, in the corner.
- **When Start assessment is pressed, Leave comes in at the right end** and the picture and its controls move left to give it room. It opens from nothing over a third of a second, so the move is one motion (`.leave-in` in `src/index.css`). Pressed, it opens "Leave the session?" as before.
- The page for leaving before the start ("You have left"), which only that early Leave led to, is removed with it, and so is the `LeaveEarly` context.

Checked headless at 1440 by 900 (scratchpad `v193.cjs`): no Leave on the set-up's first and last step, on the call or in the walkthrough, with the picture strip ending 24 from the right edge; after Start assessment, Leave at the right end and the strip 97 further left; Leave opens its dialog. Not checked: a narrow window, dark mode.

## Skip is Start assessment (v192)

Aswin: "rename skip to start assessment". The widget's third control is "Start assessment" from the first stop on: pressed at any stop it starts the assessment there and then (the timer and the recording begin, the whole workspace clears, the chat comes in), which is what skipping the rest came to. It is at the same place in the widget the whole way. When Ivy has shown everything, Previous and Next give way to Replay walkthrough and Start assessment becomes the primary button, with her ring on it. There is no separate end state to skip to any more: the end is reached by going through the stops.

So that her line at the foot keeps clear of the widget on a narrower window, it starts to the right of the widget when the two would meet.

Checked headless at 1440 by 900 (scratchpad `v192.cjs`): Previous (off at the first stop), Next and Start assessment in the widget; pressed at the second stop, the timer starts, the recording mark comes and nothing is left blurred; gone through to the end, Replay walkthrough and a filled Start assessment with her ring on it; Replay back to the first stop. And at 1440, 1280 and 1100 wide (`v192b.cjs`) the widget covers neither her orb nor her line.

## The walkthrough's controls are a widget in the bottom corner, without the count (v191)

Aswin, on "Walkthrough 2 of 13" with its arrows and Skip in the top bar: "don't want to see number. just next, previous and skip. and show somewhere at the bottom corner like a widget".

The controls have left the top bar. They are a small floating widget in the bottom left corner of the workspace (`walkWidget` in `src/Session.tsx`): Previous, Next, a hairline, Skip. No count and no title. It is there for as long as the walkthrough is on, over whatever is under it, and is gone once the assessment is started. When Ivy has shown everything, the same widget has Replay walkthrough and Start assessment, and her cursor and ring go to that button there.

It is in the left corner because the right one has the chat's input, and Run tests and Submit, which she points at during the walkthrough. The middle of the top bar is empty until the timer comes.

Checked headless at 1440 by 900 (scratchpad `v191.cjs`), and by eye: the widget at the bottom left with its three controls and no number; the walkthrough steps, goes back, skips, replays and starts as in v189.

## The candidate has a blue orb of their own, beside "Ivy is listening" (v190)

Aswin sent the "Ivy is listening" line with its green microphone icon: "don't change the ivy orb to blue when candidate is speaking. instead show a blue orb instead of mic icon when candidate is expected to speak. and add motion to blue orb when candidate is speaking".

- **Ivy's orb is hers alone.** It no longer turns blue while the candidate speaks (v179). It is pink and blue, moving while she speaks and still otherwise.
- **The candidate's orb** (`YouOrb` in `src/Ivy.tsx`) is the same orb in blue, 16 across. It stands where the microphone icon stood, beside "Ivy is listening", whenever the candidate is expected to speak: on the opening call (`waiting` in `src/Setup.tsx`) and at the foot of the chat's input (`src/Session.tsx`).
- **It is still while she waits and moves while they speak.** "Speaking" is the microphone's level, as before (`useVoiced`).
- On the call, the candidate's words as she hears them take the place of "Ivy is listening" beside the orb, which stays, so it is there to move while they talk.
- In the chat's input the orb also replaces the row of level bars that was there for browsers with speech to text: the orb moving is what shows the candidate they are heard.

Checked headless at 1440 by 900 with a fake microphone (scratchpad `v190.cjs`): on the call, a blue orb and no icon beside "Ivy is listening", still and then moving as the fake microphone sounds, and Ivy's orb pink and blue throughout; words said into the stood-in speech to text appear beside the orb. Not checked: the chat's input by eye, a real voice, dark mode.

## Start assessment comes after the walkthrough, which can be stepped through, skipped and replayed (v189)

Aswin: "start assessment button should come after walkthrough. candidate should be able to skip it and replay it and move through the walkthrough".

- **The walkthrough is a list of stops** (`walkStops` in `src/Session.tsx`): the workspace, the seven parts of the brief, the chat, the files, the two folders, the bar at the foot. Thirteen in all. Ivy is at one of them (`walkAt`), and goes on to the next by herself when she has said it; a part of the brief still waits to be read ("Got it" under her line, as before). For any stop the screen is put as that stop needs it (`putWalk`): what is clear and what is still blurred, the part of the brief in focus, what is on the map, whether the chat is in. So going back shows what was shown then.
- **The candidate moves through it** from the middle of the top bar, where the timer will be: "Walkthrough 3 of 13", Previous, Next and Skip (`walkBar`). Next on a part of the brief takes it as read, as "Got it" does. Moving cuts short what she is saying; the line she was on still goes into the thread.
- **Skip** goes to the end.
- **At the end nothing starts by itself.** The same place in the bar has **Replay walkthrough** and **Start assessment**. Ivy says "That is the workspace. Press Start assessment when you are ready. The timer and the recording start then.", and her cursor and ring go to the button. Until it is pressed the workspace stays read only, and Run tests and Submit are off.
- **Replay** plays it again from the first stop, with the screen as it was then (the chat out, the workspace blurred but for the editor).
- **Start assessment** starts the timer and the recording (`begin`), the controls give their place in the bar to the timer, and she says the workspace is the candidate's.
- **The set-up's last button**, which was "Start assessment" since v167, is "Continue": it leads to the opening call.

Two faults this showed up, and their fixes: a line that was cut short finished a moment after the next one began and wiped it from the screen, and its stop took the next stop's ring away. A line or a stop that has been overtaken now leaves the screen alone (`sayTurn`, `showTurn`).

The presenter's key steps: Skip the walkthrough, then Start assessment. The played session (`?demo`) starts the assessment by itself at the end of the walkthrough.

Checked headless at 1440 by 900 (scratchpad `v189.cjs`): "Continue" on the set-up; stop 1 of 13 with no timer; she goes on to stop 2 and waits; "Got it" to 3; Next twice to 5 and Previous to 4, each with its own part of the brief in focus and its own line; Skip to the end with Replay and Start assessment, her ring on the button, the workspace read only and no timer; Replay back to stop 1 with the chat out; Skip and Start, then the timer at 00:00:01 and the recording mark. Not checked: the played session, the other order of the walkthrough (`?walk=big`), a narrow window (the controls and the picture share the bar), dark mode.

## The orb is as it was before the reference (v188)

Aswin: "go back as it was before i shared the link" (the link to Outpace's avatars, v185). The mesh orb of v185 and v187 is taken out, and the orb is the one of v180 again: the Interview Rooms AI-Orb drawn once in the page, pink and blue, with its light moving round it while Ivy speaks, the same in blue while the candidate speaks, and still when nobody talks (`src/Ivy.tsx` and `src/index.css` are as at v184). The change that came after the link and is not about the orb, recording starting after the walkthrough (v186), stays.

Checked headless (scratchpad `v180.cjs`): the orb moving while she speaks, blue and moving while the fake microphone sounds, still when nobody talks.

## The orb has its earlier colours again (v187)

Aswin, on the purple, orange and green of v185: "not happy with orb color. use the colors like before". The orb keeps its mesh shape and its drifting blobs, and has the colours it had in v180 again: the pink and blue of the Interview Rooms AI-Orb for Ivy (red 400 under blue 400, blue 300, red 300 and red 200), and blues for the candidate (blue 600 under blue 400, 300, 500 and 50). Only `TONES` in `src/Ivy.tsx` changed.

Checked headless and by eye at four times the size (scratchpad `v185.cjs`): pink with blue in it while Ivy speaks and when still, blue while the fake microphone sounds.

## Recording starts after the walkthrough (v186)

Aswin: "recording will start after the walkthrough". Recording now starts at the same moment as the timer (v172): when Ivy's walkthrough of the workspace is over.

- **The red mark on the candidate's picture** is not there during the set-up, the opening call or the walkthrough. It comes when the walkthrough ends (`recording={started}` on the bar's `SelfView`).
- **Ivy says when.** At the end of the set-up: "You are all set, Ashwin. Recording starts after I have shown you the workspace." (it was "From here on the session is recorded."). At the end of the walkthrough: "The workspace is yours. The timer and the recording start now. I will check in after each step."
- Asked about recording, she says it runs from the end of the walkthrough, and that the red mark shows while it does.

This is the prototype's account of recording: nothing is recorded by it either way. The consent page still names what is recorded.

Checked headless at 1440 by 900 (scratchpad `v186.cjs`): no red mark and no timer after the set-up, during the walkthrough or when the chat comes in; both there a moment after the walkthrough ends; her two lines as above.

## The orb is a mesh gradient, after Outpace's avatars (v185)

Aswin gave https://avatars.outpacestudios.com/ and said "refer this to create orb and animate it". That site is a library of generative gradient avatars: a circle filled with a few soft blobs of saturated colour that run into each other. Its pictures are still, drawn on a canvas.

Ivy's orb is redrawn in that look (`IvyMark` in `src/Ivy.tsx`, `.ivy-orb` in `src/index.css`): a purple base with four blurred blobs (a lighter purple near the middle, orange at the top left, green at the right, blue at the foot), clipped to a circle, with a little light at its top and shade at its rim so it reads as a sphere. It is drawn in the page, not on a canvas and not with that library, so that it can move: while Ivy speaks each blob goes round the orb at its own pace and distance (8 to 14 seconds a turn, two of them the other way), so the colours keep folding into each other and no loop shows. When she stops they stop where they are. While the candidate speaks it is the same orb in blues. The Interview Rooms AI-Orb of v178 to v180 is replaced by it.

The colours are Tailwind's, as Tessera allows where it has no token (purple 600, purple 400, orange 400, green 400, blue 500; blue 700 to blue 200 for the candidate). With reduced motion the orb is still.

Checked headless (scratchpad `v185.cjs`), and by eye at four times the size: the blobs moving while she speaks and paused when she does not, the blue orb while the fake microphone sounds, the still orb on the landing page. Not checked: Safari, dark mode.

## Typing on the call is a link, not a box (v184)

Aswin sent a picture of the opening call (Ivy's question, "Ivy is listening", and the outlined "Or type your answer" box with its send button): "i'm not liking this". Asked which part, he chose the typing box.

The box is gone from that screen. In its place is a quiet link, "Type instead" (`TypeAnswer` in `src/Setup.tsx`). Pressed, the link's place holds one line to write on, with a hairline under it and no box, the cursor already in it, and a plain send mark at its end; Enter sends. The slot is 36 high either way, so her question and the listening line do not move. The screen is for talking, and typing is there for whoever asks for it.

Checked headless at 1440 by 900 (scratchpad `v184.cjs`): the link and no box while she waits; pressed, a line with only a bottom hairline, focused, and nothing moved; a typed answer sent with Enter is taken and she goes on. Not checked: a phone width, dark mode.

## Terms, privacy and consent after the Test Taker's "Terms of Service & Consent" (v183)

Aswin: "refer terms, privacy, biometric consent, forms, etc need from" the file "V8 | Test Taker Experience" (`nA3xzxZUUt4QcKcFUCONp9`). The page he linked, "CX (Web)", has the assessment's landing page and its onboarding but none of these; they are on the page "Enrollments (Web)", in the section "Enrollment (Web) | Handoff": a details form (name, country, age), the "Terms of Service & Consent" screen (frame 4107:30746), face capture and photo ID capture. Asked how much of it should go in, he chose to restyle what the app already has and add no step.

So the two things the landing page had are now one page built after that screen's block (6289:28687), in `src/Landing.tsx`:

- **The first page** has no checkbox any more: the assessment, with Ivy, the duration, the expiry, and Start.
- **"Terms of Service & Consent"** is the second page: the title; a card (hairline, radius 8, 24 inside) with "What we collect"; in a muted box "From your session", the three things this assessment captures (camera picture, voice, screen and code), that they are recorded for the company's hiring team, and "To learn more about the data we collect, click here" (which opens the Privacy Policy); under a hairline, the checkbox "I consent to this being recorded.", the platform's line "By continuing, you agree to our Terms & Conditions and Privacy Policy." with both as links, and **Accept and Continue**, which is off (at half strength) until the box is ticked.
- **The agreement to the terms and the privacy policy is that line**, as on the platform, and no longer a checkbox of its own. A candidate who gave consent before skips the second page, so for them the line is on the first page, over Start.

Kept from before, though the Test Taker's screen does not have them: the picture at the left stays the same from page to page; "I do not consent" beside the button, with its page; each capture has its own icon (the file uses one face icon for every row). The file's label over the title ("PARENT/GUARDIAN") is for its under 18 flow and is left out. The message that showed when Continue was pressed without agreeing is gone, since the button is now off until then.

Not taken, as chosen: the details form, face capture, photo ID capture, the parent or guardian flow.

Checked headless at 1440 by 900 (scratchpad `v183.cjs`): no checkbox on the first page; the second page's title, card, headings, three rows, the line with its links, the button off and at half strength, then on once the box is ticked; the Privacy Policy opening from "click here"; on to the loading page and the set-up; and, with consent given before, the line on the first page and Start going straight in. Not checked: a phone width, the page after "I do not consent" by eye, dark mode.

## The loading page's loader is an editor window that writes itself (v182)

Aswin, on the spinner of the loading page: "add a creative loader". The spinner is replaced by a small editor window (`Entering` in `src/Entrance.tsx`, `.entering-win` in `src/index.css`): a title strip with three dots, then five lines of code drawn as bars, indented as code is, that come in one after another over about 1.3 seconds, and a caret that blinks under the last. It shows what is being got ready, a coding workspace, where a spinner says only "wait". "Entering your assessment" stays under it. With reduced motion the lines are there at once.

Checked headless at 1440 by 900 (scratchpad `v182.cjs`): one line in after a quarter of a second, all five after 1.4 seconds, no spinner, and the set-up after it as before.

## The landing page's checkbox is level with its text (v181)

Aswin sent a picture of the "I agree to the..." row: "checkbox is not aligned with the text". The box sat 2 lower than the line. Its button is as high as a line of the text (20) with the mark in its middle, and had 2 of margin over it besides; the margin is gone (`check` in `src/Landing.tsx`).

Checked headless (scratchpad `v181.cjs`): the middle of the mark and the middle of the first line of the text are at the same height.

## The orb is Ivy's mark at all times, with more contrast (v180)

Aswin: "make the orb more contrasting and keep it static when not taking. Don't show the icon".

- **No icon.** Her spark is not shown anywhere any more (its file is removed). `IvyMark` is always the orb: on the landing page, on her own screen, in the band at the foot of the workspace, in the chat's header, in a file's history.
- **Still when nobody is talking.** The orb's light moves only while Ivy speaks (pink and blue) or while the candidate speaks (blue). Otherwise it is the pink and blue orb, not moving.
- **More contrast.** The file's orb is drawn for a dark ground and was nearly white on this app's surfaces. Its gradient now starts at blue 400 (the file has blue 300), the two inner lights are at 45% so less of it burns out to white, and it has a hairline round it in its own colour. The blue one goes from blue 400 to blue 600.

Checked headless with a fake microphone (scratchpad `v180.cjs`), and by eye at three times the size: the orb moving while Ivy speaks, blue and moving while the fake microphone sounds, still with no animation when nobody talks, and no spark left on the page. Not checked: dark mode, reduced motion.

## The orb moves without a step, and is blue while the candidate speaks (v179)

Aswin: "animate the orb more seamlessly. create a blue variant if the same orb when candidate is speaking".

- **Seamless.** v178 faded the file's four variants into each other, which read as steps. The four variants are one drawing with three things changed: the direction of the gradient (a quarter turn each) and where the two inner lights sit. So the orb is now drawn once in the page from the file's own values (`Orb` in `src/Ivy.tsx`), and those three things are moved continuously: the gradient turns a full circle in eight seconds and each light goes round a small path through the places the variants have it. The four pictures are no longer shipped.
- **Blue, for the candidate.** While the candidate is speaking, the mark is the same orb in blue (blue 300 to blue 500, with blue lights). "Speaking" is taken from the microphone's level while Ivy hears them (`useVoiced` in `src/Devices.tsx`: a few bars up, held 0.9 seconds so a breath between words does not end it). It shows in the same three places: her own screen (the microphone check, and the opening call), the band at the foot of the workspace, the chat's header.

Checked headless at 1440 by 900 with a fake microphone (scratchpad `v179.cjs`): while Ivy speaks the light's place changes a little every 120 ms, never by a jump; on the microphone check and in the chat (after the microphone button is pressed) the mark is the blue orb while the fake microphone sounds; her spark when nobody speaks. Not checked: a real voice, reduced motion, dark mode.

## Ivy's mark is the AI-Orb while she speaks (v178)

Aswin gave the AI-Orb component of the Interview Rooms file (`lQ1tIyNmElefY5jsAK3sNt`, node 1724:5133) and said "use this component for when Ivy is speaking". It is a small sphere with pink and blue light in it, in four variants (AI=1 to 4) where the light is at a different place on the sphere.

`IvyMark` in `src/Ivy.tsx` draws it whenever her state is speaking, in place of her spark: the four variants (`src/assets/ivy-orb/ai-1.svg` to `ai-4.svg`) follow each other in a 2.4 second loop, each fading into the next (`.ivy-orb` in `src/index.css`). When she stops, listens or is quiet, the mark is her spark again. Both are drawn in the same box, so nothing beside the mark moves. With reduced motion the orb is still.

It shows in the three places her mark carries her state: over her line on her own screen (24), in the band at the foot of the workspace during the walkthrough (32), and in the chat's header (16). Where no state is given (the landing page, the list of who changed a file) it is always her spark.

The orb is pale: the file shows it on a dark ground, and on this app's white surfaces it is faint, most of all at 16 in the chat's header.

Checked headless at 1440 by 900 (scratchpad `v178.cjs`): in each of the three places, the orb with its four pictures loaded while she speaks, one fading into the next, and her spark in the same box when she does not. Not checked: dark mode, reduced motion.

## The orb is removed (v177)

Aswin: "remove orb". The orb of v176 is gone from Ivy's set-up screen (`IvyOrb` and its picture are removed). The screen is as it was in v174: her spark, her name and "AI agent" in one row over her line. Nothing from the Figma page "Voice Biometrics" is left in the app; the source is the same as at v174 apart from the version number.

Checked headless at 1440 by 900 (scratchpad `v176.cjs`): no orb on the set-up screen, and the set-up runs to Start assessment as before.

## Face ID and Voice ID undone; only the orb is kept, as Ivy on her set-up screen (v176, the orb removed in v177)

Aswin, on v175: "undo. use only the orb for ivy in mic, cam and audio setup". All of v175 is taken back: `src/Identity.tsx` and the file's cards and pictures are gone, the landing page asks for the biometric consent again, and Ivy takes the candidate through the sound, the microphone and the camera herself, as before v175.

One thing from the Figma page stays: **the orb, as Ivy** (`IvyOrb` in `src/Ivy.tsx`, the picture in `src/assets/ivy-orb.svg`). On her own screen (`src/Setup.tsx`) the orb, 96 across, is over her name where her spark was, and her line is under the name. It does not move. The line that kept room for the assessment's name over her head is gone (the bar has been on that screen from its first step since v166), and the column starts higher, so her line is 14 lower than it was.

The orb is on that screen for the whole of it, which includes the opening call after Start assessment: it is one screen, and taking the orb away at Start would move everything under it. In the chat and in the workspace Ivy is still her spark.

Checked headless at 1440 by 900 (scratchpad `v176.cjs`): the landing page, the set-up from its first step to Start assessment and on to the workspace as before v175; the orb 96 across, 24 under the bar and 16 over her name; no spark in her head on that screen. Not checked: a phone width, dark mode.

## Face ID and Voice ID for consent and set-up (v175, undone in v176)

Aswin gave the Interview Rooms file (`lQ1tIyNmElefY5jsAK3sNt`) at the page "Voice Biometrics" (node 946:3967) and said "use this for biometric consent and setup". The page has a Face ID flow and three versions of a Voice ID conversation. Asked which, he chose the gradient orb with its ring, and that the flow replaces Ivy's own sound, microphone and camera checks. It is `src/Identity.tsx`, with the file's pictures in `src/assets/identity/`.

The flow is now: landing page, loading page, **Face ID**, **Voice ID**, then Ivy's screen at its last step ("You are all set" and Start assessment), the call and the workspace.

- **Cards on the file's dark overlay**, under the assessment's bar (which has Leave from here on). 544 wide for Face ID, 480 for Voice ID.
- **Camera Permission** (frame 1749:25685): the browser is asked for the camera as the card comes up. Allowed, it goes on by itself. Blocked, the card says how to allow it and has Try again.
- **Face ID** (1749:25715, 1749:25745): the camera's picture with an oval, dimmed round it. The oval is white and dotted, then green with "Face detected successfully!", and Capture comes on. Under it, the line that pressing Capture acknowledges the use of the photo.
- **Photo taken** (1749:25778, 1749:25805): the still, Retake and Submit; a spinner while it is submitted.
- **Face ID Submission** (1749:25835): the file's picture and Next.
- **Voice ID** (1870:1054): that a brief audio recording will be saved, the file's picture, Next.
- **The conversation** (section 1758:838): a white page with the file's blue shapes in its corners, "We have a few questions for you. It will be short.", the orb, and under it the line being said. Ivy's voice asks five things (full name, the role, the most recent meal, to say "Ready" after "Beep", the last four digits of the phone number). The candidate answers aloud; their words show in place of hers as they are heard. The ring round the orb fills a fifth with each answer, and the orb swells a little with the candidate's voice. Then "All set! You can proceed." and "Verification complete. Thank you!".
- **Success** (1852:1015): "Voice baseline has successfully been captured", Next.

What it replaces: the consent step on the landing page (consent is now given on these cards: by pressing Capture, and by going on from the Voice ID card), and Ivy's welcome, sound check, microphone check and camera check. Her screen opens at "You are all set". Those steps are still in `src/Setup.tsx` and are used by the phone flow, which is unchanged.

Where it differs from the file, on purpose:

- Buttons are Tessera's (some of the file's cards have an older blue button). Titles and text are Tessera's type and colours.
- "Interview" in the file's lines is "assessment" here, and two lines have their grammar put right.
- The oval, the dimming round it and the ring are drawn in the page, so they can change colour and fill. The Success card has a drawn green check where the file has a 2.5 MB animation.

What is stood in for, to be built for real: **a face is taken as found 1.8 seconds after the card is up** (the browser has no face detection), the lighting and "face not detected" errors of the file are not shown, and **nothing is sent anywhere**: the photo and the voice stay on the page. Where the browser gives no words for speech, an answer is taken when the candidate has spoken and stopped.

Checked headless at 1440 by 900 with a fake camera and speech to text stood in for (scratchpad `v175.cjs`): no consent step on the landing page; each card's title, size and buttons; the camera's picture in the Face ID card, the oval turning to found and Capture coming on; the still after Capture; the five questions each answered, the candidate's words shown and the ring filling a step each; the closing lines; the Success card; then Ivy's screen at "You are all set" with Start assessment. The presenter's keys step through all of it (`v175b.cjs`). Not checked: a real camera and voice, the blocked camera card, the played session (`?demo`), a window narrower than the cards, dark mode. There are no stories for it yet.

## The landing page is under the bar, and Start goes through a loading page (v174)

Aswin: "bring the landing page under the header. the leave button won't be there on the header when on the landing page. once user clicks start. show a loading page letting user know that their are entering an assessment and then continue with the flow".

- **The bar is over the landing page, not part of it** (`Entrance` in `src/Entrance.tsx` draws the bar; `Landing` no longer has one of its own). The landing page fills the room under it.
- **No Leave on the landing page.** The bar has the logo alone there. Leave comes with Ivy's set-up, as in v171.
- **A loading page after Start** (`Entering`): under the same bar, a spinner and "Entering your assessment", for 1.8 seconds (`ENTRANCE_MS`). Then Ivy's set-up. Her screen is not mounted until the loading page is over, so she does not begin behind it.
- **The bar does not move** from the landing page to the loading page to the set-up. The old move, where the landing page slid away to the left as the next screen faded in, is gone with it (the `page-out` and `page-in` styles are no longer used).

`?demo` and `?at=` still go past both pages. The page for a closed invitation has the bar over it too.

Checked headless at 1440 by 900 (scratchpad `v174.cjs`): the bar at the same place with the logo at the same place on all three pages, the landing page starting at the bar's foot, no Leave on the landing page or the loading page, the loading page up for 1.8 seconds with its line, then the set-up with Leave. Not checked: a phone width, the closed invitation by eye, dark mode.

## Ivy points at anything that is asked for (v173)

Aswin: "if candidate asks to point out where anything is, ivy should point it out with cursor to the candidate". She already pointed, with her own cursor and a ring, at the fifteen or so places she has her own words for (v151). Three things were short of "anything", and are added in `src/Chat.tsx`:

- **More ways of asking count.** "Point out the terminal", "point to it", "show it", "highlight the tests" are taken as asking where, as "where is" and "show me" were. Typed while she waits for an answer, a line that starts with point, show, find, locate or highlight is a request to her and not the answer.
- **Any file of the project by its name** (`findFile`): "where is BookCard", "show me books.js". Her cursor goes to its row in the files. If its folder is shut, it goes to the folder and she says to open it.
- **Anything else on the screen that has a name** (`findOnScreen`): the words of the question that say what is wanted are looked for in the labels, tooltips, placeholders and text of the buttons, tabs and fields on screen, and the best match is pointed at ("It is here: Split: open a second file to the side."). This covers controls she has no entry for and ones added later.
- If nothing on the screen has that name she says so and asks for the name it has there, where before she said she had noted it for the team.

The order is: a file by name, her own places, her answers to other questions, anything else on screen, a help page, then that she cannot see it.

Checked headless at 1440 by 900 (scratchpad `v173.cjs`), ten requests typed one after another, with what lay under the middle of her ring read back: the terminal tab, BookCard.jsx and books.js in the files, the Split button, Leave, Run tests, the camera strip for "settings", the timer for "hide timer"; "the zebra" gets the line that she cannot see it. "Where is the search" opened a help page in that run and was fixed after it; that one was not run again. Not checked: the same by voice (it goes through the same code), a file inside a shut folder.

## The timer starts after the walkthrough (v172)

Aswin: "timer should start after walkthrough of the editor". The timer is not in the bar during the set-up, the opening call or Ivy's walkthrough of the workspace. It comes, at 00:00:00, when the walkthrough is over and she says the workspace is the candidate's (`started` in `src/Session.tsx`; the clock's zero is set there, not at Start assessment). The assessment's 60 minutes, her ten and five minute lines and the hand-in at the end are counted from the same moment, so the call and the walkthrough no longer use any of the time.

Checked headless at 1440 by 900 (scratchpad `v172.cjs`): no timer after the set-up, during the walkthrough, or when the chat comes in; 00:00:01 a moment after the walkthrough ends, and counting.

## Leave is on every page (v171)

Aswin: "leave button should be there throughout the flow". Leave is in the bar from the landing page on: the landing page, every step of the set-up, the call and the workspace (`LeaveButton` in `src/RealTime.tsx`).

- **Before Start assessment** (the landing page, the set-up) there is nothing to lose, so Leave asks nothing: it goes straight to a page that says "You have left. The assessment was not started. Your invitation is open for 5 more days." with "Back to the invitation" (`Left` and the `LeaveEarly` context in `src/Entrance.tsx`; event `Left Before Start`).
- **From Start assessment on** it opens "Leave the session?" as before.
- **Not there:** on that page, and on the feedback and closing pages, where the session is already over and the button would do nothing.

Checked headless at 1440 by 900 (scratchpad `v171.cjs`): Leave in the bar on the landing page, the set-up's first and last step, after Start assessment and in the workspace; from the landing page and from the set-up it goes to the page with no dialog, and the way back returns to the invitation; in the workspace it opens the dialog. Not checked: a phone width, dark mode.

## End is Leave again (v170)

Aswin: "change end back to leave". The bar's button is "Leave" with the hung-up phone again, its dialog "Leave the session?" with Stay and Leave, and the help page, its picture and Ivy's answer say Leave. It stays a primary destructive button. "Start assessment" from v167 stays.

## No bar over the timer (v169)

Aswin: "remove the blue bar above the timer". The 4 px bar the Test Taker has over the time is gone. The switch, "Hide Timer" and the time are on one line, centred in the bar's height.

Checked headless (scratchpad `v166.cjs`) and by eye in its picture of the bar after Start assessment.

## The timer starts from zero (v168)

Aswin: "timer should start from zero". The timer in the bar counts up from 00:00:00 at Start assessment, where it counted the 60 minutes down (`TimeLeft` takes `used`; the component keeps its name). It stops at 60 minutes. Ivy still says ten and five minutes left and hands the work in when the time is over; asked about the time, she says the timer shows how much has gone.

Checked headless (scratchpad `v166.cjs`): 00:00:01 a moment after Start assessment, and counting up.

## Leave is End, and Begin is Start assessment (v167)

Aswin: "rename leave to end and accordingly change the icon. rename begin to start assessment". The bar's button is "End" with a stop mark where the hung-up phone was; its dialog is "End the assessment?" with Stay and End. The set-up's last button is "Start assessment". The help page, the picture in it and Ivy's answer to "where do I leave" say End. The hooks keep their names (`[data-leave]`, `[data-act="setup-begin"]`), and the event is still `Session Left`.

## The bar is on every page, and the timer comes with Begin (v166)

Aswin: "keep the header throughout the flow with the timer hidden which will appear and start only when clicked on begin". The top bar is now on every page of the flow, not only from the camera check on:

- **The landing page** has it with the logo alone. The logo the page had over its heading is gone, so it is said once.
- **The set-up** has it from its first step. The candidate's picture goes into it when the camera check is done, as before.
- **Begin** (the set-up's last button) brings the timer and Leave: the Hide Timer switch and the time left appear at that moment and the 60 minutes start. Before Begin there is no timer in the bar at all, not a full one standing still.
- **The opening call and the workspace** have it as before.
- **The feedback page and the closing page** have it with the logo alone: the time is over.

The set-up's column starts at least 96 under the top of the page, so nothing of it is under the bar on a short window.

Checked headless at 1440 by 900 (scratchpad `v166.cjs`): one bar, 64 high, on the landing page, the set-up's first step, its last step, after Begin and in the workspace; no timer and no Leave before Begin; both there after it and the time counting. Not checked: the feedback and closing pages by eye, a phone width, dark mode.

## The picture strip stays beside Leave, and the bar has 24 at its sides (v165)

Aswin: "maintain the video tile and buttons near the leave button through out the session. reduce the left and right side padding to 24px". The candidate's small picture with camera and settings is in the top bar, before Leave, for the whole session. It no longer moves into the chat when the chat comes in: the row it had there in v162 to v164, and the divider over it, are gone (`up` and `end` on `SelfView` are removed). The bar has 24 at its sides at every width, where the Test Taker file has 60 on a wide window.

Checked headless at 1440 by 900 (scratchpad `v165.cjs`): the strip at the same place in the bar before the chat is in and after, nothing of it in the chat, 24 of padding at each side.

## The picture strip has a divider over it, and settings at its right end (v164)

Aswin: "add a divider between the the thread and the video tile strip. move the setting button to the right". In the chat the strip is a row of its own between two hairlines, the thread over it and the input under it (`[data-chat-self]`, 8 over and under the picture). The picture and the camera button are at the left; settings is at the right end of the row (`end` on `SelfView`), in line with the input's button under it. In the top bar, where the strip is while there is no chat, camera and settings stay together.

Checked headless at 1440 by 900 (scratchpad `v164.cjs`): a 1 px hairline over the row, the picture and camera at the left, settings at the right with the same edges as the input's button. A check run straight after an edit can fail while the dev server reloads; run it again.

## The top bar is the Test Taker bar (v163)

Aswin sent a picture of the top bar of the existing candidate experience (logo, the Hide Timer switch and the time left with its bar, the language menu, "Chat with Alvy") and said: "Replace the header bar with this. remove language and chat with alvy and add leave button (primary-destructive)".

- **The bar** (`SessionBar` in `src/RealTime.tsx`) is that bar: 64 high, 60 at the sides (24 on a narrow window), a hairline under it. The company's logo at the left, the timer in the middle, Leave at the right as a primary destructive button. It is the same bar on the opening call and over the workspace.
- **The timer** (`src/TimeLeft.tsx`, brought back from v155 at its full size) is the Test Taker's: the Hide Timer switch and its label, then a block 105 wide with a 4 px bar over the time left as HH:MM:SS. It counts the assessment's 60 minutes down; the bar is the share that is left. Hidden, the block keeps its room. Ivy still says ten and five minutes left, and hands the work in at zero, as since v154.
- **Gone from the bar:** the timer that counted up with "Recording" beside it, and the assessment's name in the middle. That the session is recorded is now a red mark on the candidate's small picture (`recording` on `SelfView`). The name is still the page's title in the browser tab.
- **The picture strip**, while there is no chat to hold it (the opening call, the walkthrough before the chat is in, the chat closed), is at the right of the bar before Leave. What the session has to say about the camera comes before the picture there, so the picture and Leave do not move.
- Asked where the time is, Ivy points at the timer in the middle; asked about recording, at the picture.

The logo is this prototype's company (Northwind), where the picture has Talview's: it is the slot for the tenant's logo. The language menu and "Chat with Alvy" are left out as asked.

Checked headless at 1440 by 900 (scratchpad `v163.cjs`): the bar 64 high with logo, timer and Leave where the picture has them, Leave filled red, the time counting down, the switch hiding it with its room kept, the strip in the bar before the chat is in and out of it after. Not checked: the bar on the opening call by eye, narrow windows, dark mode.

## The picture strip is in the chat, without a microphone button (v162)

Aswin: "move the video tile strip with video tile, mic, cam and setting button over the divider in chat. remove the mic from near the video tile. the send and mic button in chat input use secondary button".

- **The strip is in the chat.** Beside the workspace, with the chat up, the candidate's small picture with camera and settings is in the chat pane, over the divider of the input (`[data-chat-self]` in `src/Session.tsx`; `SelfView` with `up`, so the large picture on hover opens over the strip). The top bar then has only the timer at its left. On the opening call, during the walkthrough before the chat is in, and when the chat is closed, the strip is in the top bar as before, because there is no chat to hold it.
- **No microphone button beside the picture.** It is gone from the call's controls everywhere (the strip, the picture kept in the corner, the bar on the opening call). The microphone is the chat input's own button: it is open when it is pressed there, and when Ivy waits for an answer. This means there is no mute any more; "Your microphone is muted" cannot come up. Asked where the microphone is, Ivy points at the input's button.
- **Send and the microphone are secondary buttons** (a hairline round them, the text colour, no fill). The microphone, open, has the selected fill of an icon button.

Checked headless at 1440 by 900 (scratchpad `v162.cjs`): the strip in the bar before the chat is in and in the chat after, between the thread and the divider, with two controls (camera, settings); the large picture opens over it inside the pane; both buttons with a 1 px border and no fill; her answer to "where is the microphone?". Not checked: the chat closed and opened again by hand, the picture kept in the corner from the new place, dark mode.

## Talking to Ivy from the input (v161)

Aswin: "users are mostly typing to chat with ivy. How can we make them talk to ivy". The cause was in the build: Ivy heard the candidate only while she waited for an answer of her own asking, so a question during the work could only be typed, and the input read as a text chat. He asked for the first three of five proposals.

- **A microphone in the input, for a question at any time.** While nothing is typed, the input's main action is the microphone, filled, where Send was (`talk` on `ChatInput`, `[data-act="chat-talk"]`). A press opens the microphone for one thing said: the words show in the thread as she hears them, two seconds of quiet send them, and she answers as she does a typed question (and points, if it asks where something is). Pressed again it sends what was heard, or closes if nothing was. Open and silent for ten seconds, it closes by itself. Pressed while she speaks, it stops her first. Once something is typed, Send has the place back.
- **While she waits for an answer** the microphone is open already, as before, and the same button is shown pressed; a press closes it for that answer (to type, or to think aloud) and another opens it.
- **She does not speak over the candidate.** Her next scripted line, and anything she has to say on the side (a time warning, a check-in), waits while the microphone is open from a press.
- **Talking is the resting state.** The placeholder is "Talk to Ivy, or type".
- **The candidate sees they are heard.** While she hears them, the foot of the input shows their own level, in the bars of the set-up's microphone check at the size of a line of text (`MicBars`, fed by `useMicLevel`), beside "Ivy is listening". Their words are in the thread as she hears them.

Where the browser gives no words for speech (anything but Chrome and Edge) there is nothing to answer a spoken question from, so the microphone is not offered there and the input is as it was. It is also not there in `?demo`. A press with the microphone muted in the top bar unmutes it. Event: `Talk Pressed` (phase, whether she was speaking); a spoken question is `Question Asked By Voice` as before.

Not built: a key for it (every easy key is taken by the editor, the terminal or the browser), proposals 4 and 5 (a spoken question practised in the walkthrough; Ivy saying that she can be asked aloud).

Checked headless at 1440 by 900 with speech to text stood in for (scratchpad `v161.cjs`): the microphone in Send's place and "Talk to Ivy, or type"; a press opens it, the level moves with the fake microphone, the words show as heard and are sent, she answers; pressed while she speaks she stops and hears; pressed again with nothing said it closes; typing brings Send back; left open and silent it closes after ten seconds. Not checked: a real microphone and Chrome's own speech to text, how well it copes with keyboard noise, dark mode.

## The input has no outline, and a divider over it (v160)

Aswin, on the boxed composer of v157: "remove the input outline and just add a divider between the chats and the input". The box is gone (`ChatInput` has no border, no radius and no focus outline); the input is the foot of the pane with a hairline across the pane over it (`[data-chat-foot]` in `src/Session.tsx`). Everything inside is as it was: the text on top, the count and the buttons in a row under it, Send outlined and at half strength when empty and filled when there is something to send, Stop while Ivy speaks. This departs from Livy / Chat input in the Chat file, which is a box. On the opening call, where the input stands by itself on the page, it keeps an outline of its own (`[data-call-type]` in `src/Setup.tsx`).

Checked headless at 1440 by 900 (scratchpad `v160.cjs`): no border or radius on the input, a 1 px hairline over it across the pane, no outline on focus.

## No Copy in the chat (v159)

Aswin, on the Copy button under Ivy's latest reply: "No need for copy here". The message actions of v157 are gone: no Copy under Ivy's replies or under the candidate's messages (`CopyAction`, and the `copy` and `latest` props of `ChatLine`, are removed). What stays in that place is the time of a turn, at the right, on hover only, as in the file. Nothing in the thread is a button now.

Checked headless at 1440 by 900 (scratchpad `v159.cjs`): no button in the thread, the time hidden until the turn is hovered, nothing moves on hover.

## Ivy's band stays off the set-up (v158)

Aswin sent a picture of the set-up's camera step with a white band over its Continue button and Ivy's mark at the left of the band with no words. It was her subtitle band, the one that carries her line at the foot of the workspace before the chat is in. A link that jumps ahead (`?at=4` and later) starts in the workspace's phase with the set-up over it, and the band was drawn from that moment, on top of the set-up. It is now drawn only once the candidate is in (`joined` in `src/Session.tsx`). The fault was in the prototype's `?at=` links only: the application ignores `?at=`.

Checked headless at 1440 by 900 with `?at=4` (scratchpad `v158.cjs`): no band at any step of the set-up, and the band with her first line once the set-up is gone. At 414 wide the band is not there during the set-up either; the set-up was not stepped to its end at that width.

## The chat follows the agentic chat of the Chat file (v157)

Aswin gave the Tessera Chat file (`qchC9R58gTK4kofixaYoEB`) at the page "V3 Agentic (Livy)" (node 3276:43806) and asked for every page of the file to be read and the Ivy chat brought in line with it. This follows the design review of 27 November, where Mani said a chat change is a decision for every product and not for this one alone: the chat is now the file's own pattern for an agent, and the white bubbles this app made for itself in v154 are gone.

What the pages are, and why V3 is the one followed:

- **Bubbles, Headers, Inputs, Cards, Alerts, Poll Actions, Image Preview, Formatting Options**: the parts. The ones named "Livy / ..." (Feedback, Reasoning, Typing indicator, Chat input, Queued messages, and the cards) are the agent's.
- **V1 Basic, V2 Proctoring, V5 Interview Rooms**: chats between people. Each side has a bubble and a name, and Alvy speaks in the AI gradient. The pane was built after V5 in v136.
- **V3 Agentic (Livy)**: an agent leads the conversation in a pane beside the work. That is Ivy's case.
- **V4 Assessment Engine**: an assistant that writes questions and blueprints for an author.
- **Mobile components, Mobile chat panel**: the same parts at phone width. The chat is not shown on a phone here.

What changed, all in `src/Chat.tsx` and the thread in `src/Session.tsx`:

- **One white pane.** The thread is on the surface, not on the muted grey. 16 at the sides, 32 between turns.
- **Ivy speaks in plain text.** P2 across the pane, no bubble, no name over it. The candidate's words are the Sender bubble at the right. The names "Ivy" and "You" over the turns are gone: the side and the shape say who it is.
- **Turns in a row from Ivy** (she stopped to wait, and nobody spoke) are 16 apart, and count as one reply for the actions.
- **Message actions** (`ChatLine`, props `copy`, `t`, `latest`). Under a reply: Copy at the left, the time at the right. On Ivy's latest finished reply the row is there; on earlier turns it comes on hover or keyboard focus; on the line she is still saying there is none. The time shows on hover only. The row is drawn in the space between two turns, so the thread does not move when it comes and goes. Copy shows a check for a moment.
- **The composer** (`ChatInput`, after Livy / Chat input): a box of its own at the foot, a hairline round it, radius 8, 16 inside, and no hairline across the pane over it. Idle: Send outlined, at half strength. Typing: the count ("22/500") and Send filled. Focused: the box in the primary colour. While Ivy speaks: Stop (Running), and Stop beside Send once something is typed (Running + typing). The placeholder is "Ask Ivy anything".
- **Stopped.** Stop in the composer keeps her line whole and puts the file's label under it: "You stopped this response" (`ChatStopped`; event `Ivy Stopped`). The presenter's keys stop her without the label.
- **About to answer.** After the candidate asks something and before her first word, the thread shows the file's three typing dots (`ChatTyping`). With the voice muted her first word is at once, so they are seen with the real voice.
- **Workspace notes** (`ChatNote`): after the collapsed Reasoning line. A 16 icon, the words in P2 in the tertiary colour, the time after a dot. Notes in a row are 8 apart. The done mark is grey as in the file, not green.

Left out, because nothing is behind them here: Retry and the thumbs (the candidate does not rate or regenerate the interviewer), Edit on a sent message (Ivy has already taken it), the suggestion chips and the cards, the queue (a message typed while she speaks goes into the thread at once and she answers after her line), the steps list of Reasoning, the entry state with "Try asking", the header's New chat, History, Full width and Close, and Attach and Mention in the composer.

Two things differ from the file on purpose and are to be agreed:

- The line under the composer, "AI may make mistakes. Double-check all actions.", is not shown. It is about actions an agent takes for a recruiter. Whether a candidate should be told the interviewer is an AI that can be wrong, and in what words, is a product decision.
- The stop glyph in the composer is in the subtle text colour. The file has it in the border colour, which is hard to see.

The header is unchanged: Ivy's mark and her name in H5, as high as the strip beside it. The composer on the opening call (`[data-call-type]` in `src/Setup.tsx`) is the same box. Stories: Chat parts has the new Thread and Composer and a new "Message actions" story.

Checked headless at 1440 by 900 (scratchpad `v157a.cjs`): thread and Ivy's text have no fill, turn spacing 32 and 16, the row on her latest reply shown and on earlier turns at hover with nothing moving, Copy puts the reply on the clipboard, the composer's states, the stopped label inside her reply, a workspace note. Not checked: dark mode, the real voice (where the typing dots are seen for longer), the Storybook stories by eye.

## The Test Taker timer, tried and undone (v155, v156)

v155 put the timer of the existing candidate experience into the top bar as it is there (the Hide Timer switch, a 4 px bar and the time left as HH:MM:SS, in the middle), moved the assessment's name to the left and the candidate's picture and Leave to the right, and made recording a red mark on the picture. Aswin: "undo the timer". v156 takes all of it back: the bar is as it was in v154, with the live timer counting up at the left, the name in the middle and Leave at the right. The v155 code is at the tag `v155`.

One thing from v155 is kept, because it is a fault of its own: the ring Ivy points with sits on a thing that is inside the top bar (the timer, the picture, Leave). It used to be pushed under the bar and came out as a line.

## The chat is readable, and Ivy says the time (v154)

Both come from the Ivy weekly connect of 26 Nov 2026, where the published Storybook (v147) was shown. The chat was called "very difficult to read ... the size or the text or the colour, something is off". The timer at the top left was questioned, and the answer given in the meeting was that Ivy says "ten minutes left, five minutes left". She did not. A machine transcript of the meeting is in `Exp/meeting-notes/`.

**The chat** (`ChatLine` in `src/Chat.tsx`, the thread in `src/Session.tsx`).

- Ivy's bubble is the page's surface with a hairline round it and the text colour on it. The Alvy gradient with 14 px white text is gone from her bubbles, and with it the words still to come at 62% white. That it is her is said by her name over the turn and by her mark in the chat's header. This leaves the Tessera Chat frame the pane was built after (v136); it is to be agreed with the owners of the shared chat.
- A run of her lines is one bubble, a paragraph a line, with one time under it: one turn, not a bubble a sentence. The end of the walkthrough was six gradient bubbles in a row; it is one bubble of six paragraphs.
- A turn of hers ends when she stops to wait for the candidate (for an answer, or for a part of the brief to be read), so what she says after the wait starts a new bubble even when nothing was said back in the thread. A note of the workspace (a step done, a paste stopped) also ends it.
- Her latest turn is in the primary text colour and the turns behind it are in the body colour, so the eye goes to what she said last. The size is the same for all of them, so nothing moves when a new turn comes.
- The line she is saying fills inside her turn: the word she is on has the same mark as on her own screen, and what is still to come is in the subtle text colour.
- The candidate's bubble is as it was.

**The time** (`src/Session.tsx`). The assessment has the 60 minutes the landing page promises, counted from the moment the candidate is in.

- With ten minutes left Ivy says "Ten minutes left, Ashwin." With five she says "Five minutes left. Submit when you are ready. When the time is up, your work is handed in as it stands."
- She says it at once if she is not speaking, else after the line she is on. If the chat was closed it opens, so the line is seen as well as heard.
- She names a number only while it is true. A candidate who starts working with less than nine and a half minutes left is not told "ten", and one who starts with less than four and a half hears "The time is nearly up. When it is, your work is handed in as it stands." instead of "five".
- When the time is out the work is handed in as it stands: an open Submit dialog closes, the code becomes read only, the thread notes "Time is up", and Ivy opens her closing questions with "That is time, Ashwin. Your work is handed in as it stands." No tests are run for it; the report has the last run.
- Events: `Time Warning Said` (minutes_left, seconds_left), `Time Ran Out`, and `timed_out` on `Work Submitted`.
- Not for the played candidate (`?demo`). The warnings wait until the workspace is unlocked, and are not said during her closing questions.
- `?left=640` (the prototype only) opens the session with that many seconds left, for looking at this.

Not changed: the timer in the top bar still counts up. Showing the time left there instead is its own change.

Checked at 1440 by 900: the walkthrough's thread as turns (white bubble, dark text, 14 px, older turns in the body colour); a typed question answered inside a bubble as she speaks; the ten minute line with the chat closed (it opens); 5:18, 3:20 and 10:12 left on the way in; and the end of the time, with the note, the read only code and her closing line.

## Copy and paste: inside the workspace only (v153)

Copy and paste work inside the workspace: within the code, a command from the README to the terminal, a line of test output into the editor. Text copied anywhere else (another tab, another program) cannot be pasted into the code or into the terminal's prompt (`src/pasteGuard.ts`).

- The page remembers what was copied or cut on it. A paste into the code or the terminal goes through only if the clipboard holds one of those texts; otherwise it is stopped before the editor sees it. The same for text dragged in from another window, and for the editor's own Paste command, which reads the clipboard directly.
- When a paste is stopped: a line at the foot of the workspace says so for a few seconds ("Pasting from outside the workspace is off. Copy and paste inside it work."), the thread keeps a note, Ivy says it the first time, and the event `Paste Blocked` is reported (where, and how many characters; not the text).
- The chat box and the feedback box are not guarded.
- It is on from the moment the workspace is up to the end of the session, in the prototype and in the application.

It is a guard on the page, not on the computer: typing the same text by hand is not stopped, and a browser extension could get round it. It deters and it records; it does not prove.

## The links

| Link | What it is | Version |
|---|---|---|
| https://ivy-coding.vercel.app | The application: the candidate does every step, no presenter's strip, no played session. Vercel project `ivy-coding`. | v152 (26 November 2026) |
| https://ivy-candidate-stage.vercel.app | The prototype, for showing: presenter's strip, played candidate, `?demo`, `?at=`. Vercel project `ivy-candidate-stage`. | v150 |
| https://ivy-candidate-stage-storybook.vercel.app | The Storybook. Vercel project `ivy-candidate-stage-storybook`. | v147 |

All three are published only when asked. This folder is linked to the prototype's project, so `npx vercel deploy --prod --yes` here publishes the prototype. The application is the same code built with `VITE_LIVE=1`, published to its own project without changing the link:

```
VERCEL_ORG_ID=<the team id in .vercel/project.json> VERCEL_PROJECT_ID=<the id of ivy-coding> npx vercel deploy --prod --yes --build-env VITE_LIVE=1
```

Leaving `--build-env VITE_LIVE=1` out would publish the prototype there. Analytics on the application needs the PostHog key on that project as well (`POSTHOG_KEY` or `VITE_POSTHOG_KEY`); it is not set there yet, so the application sends nothing so far.

## Kept in the corner, the picture takes its controls with it (v152)

Pressing the small picture in the top bar kept the picture in the corner and left the microphone, camera and settings in the bar (v147). Now they go with it: the corner tile is the picture with its controls in a row under it, and at the end of that row the button that puts it all back. The bar then holds only the mark where the picture was (pressing it also puts everything back). Notices ("Your camera is off") are over the top of the picture on the tile while it is in the corner, and in the bar while it is not. Asked where the camera is, Ivy points at whichever of the two is on screen.

## The application, and Ivy pointing at what is asked for (v151)

Until now there was one way to publish this: the prototype, which can be driven for a showing. There are two now, from the same code (`src/mode.ts`).

**The prototype** (the first link) is as it was: the presenter's strip on `v`, which can play the candidate's part; `?demo`, which plays the whole session; `?at=`, which opens it at a step; the S key, which switches the walkthrough.

**The application** (`LIVE`, a second link) has none of that. It is chosen when the page is built, by `VITE_LIVE` (or `LIVE`) in the environment; while developing, `?live` in the address turns it on for that visit.

- No presenter's strip, no played candidate, no `?demo`, no `?at=`, no walkthrough switch, no made-up outage: those keys and links do nothing. The only way in is the landing page.
- The candidate does every step and Ivy answers what they do: she waits for Got it on each part of the brief, checks in when a step is done, stops what is off the path and shows the way back, and asks her questions at the end.
- Ivy's voice is on from the start (in the prototype she starts muted and the strip turns her on). With no ElevenLabs key on the server it is the browser's own voice.
- The candidate is still Ashwin Nair (`CANDIDATE` in `src/task.ts`).

**Asked where something is, Ivy points at it** (in both). "Where is the terminal?", "I can't find the Preview", "show me the progress", "which file do I edit?": she says where it is, her pointer goes to it and it is ringed while she speaks, then both go. She knows the Terminal, Run tests, Submit, the Tests tab, the Preview, the README, App.jsx, the test file, the help pages, the files, Progress, the camera and its controls, the clock, Leave and the chat (`PLACES` in `src/Chat.tsx`). If the thing is not on screen (a closed tab, a hidden pane) she points at the next best: its file in the tree, or its folder. On a small thing her pointer's tip is on its right end and her name is clear of its label. The question can be typed, or said while she is waiting for an answer; either way she goes back to waiting afterwards.

**On the opening call an answer can be typed.** There was no chat there, so a candidate whose speech the browser could not hear had no way on but the presenter's Next. While Ivy waits, a box under her line takes a typed answer.

## Analytics for test sessions (v148; PostHog since v149)

So that a test with people shows what they did: named events and a replay of each session go to PostHog (`src/analytics.ts`, the `posthog-js` library). It is for sessions with testers who have been told; the first use is with people inside the company. v148 built this on Mixpanel; v149 moved it to PostHog, whose free plan has events, funnels, replay and heat maps and needs no administrator to open a project. The events are the same.

**It is off until there is a key.** Nothing is sent unless the page was built with `VITE_POSTHOG_KEY` (the Project API key from PostHog's project settings; it starts with `phc_` and is a public key). `POSTHOG_KEY`, without the prefix, is read as well (v150), because Vercel offers to store it under that name; `vite.config.ts` hands the page the key and the host and nothing else from the environment. A project on PostHog's EU cloud also needs `VITE_POSTHOG_HOST=https://eu.i.posthog.com`; the default is the US cloud. On Vercel these are environment variables of the project, and the page has to be deployed again after they are set. Analytics is started only by the app's entry (`main.tsx`), so Storybook sends nothing.

**In PostHog, turn on** session replay and heat maps in the project's settings: the page asks the project whether to record, and records nothing if it says no.

**Who.** A tester's link carries their name: `...vercel.app/?u=priya`. The name is kept in that browser, so a second visit is the same person. Without it the visitor is anonymous. `?track=off` sends nothing for that visit (a demo, or a check against the live link), and neither does `?demo`.

**Events** (28 kinds; every one carries `since_open`, the seconds since the page opened, the tester, the app's version and the window's size):

| When | Events |
|---|---|
| Landing page | Landing Viewed, Continue Pressed Without Agreeing, Terms Agreed, Biometric Consent Asked, Given or Declined, Assessment Started |
| Set-up | Setup Opened, Setup Check Passed and Setup Check Failed (which check, and why it failed: not heard, blocked, none, quiet, dark, still), Diagnostics Opened, Setup Completed (seconds) |
| Call and walkthrough | Call Started, Workspace Opened, Brief Part Confirmed (which part), Chat Introduced, Walkthrough Finished (seconds, skipped or not) |
| Work | Step Completed (install, dev, preview; seconds in the workspace), Tests Run (task, passed, total, compiled), Task Passed, Moved To Next Task, Off Path (kind, where it sends back to), Way Back Pressed |
| Talking to Ivy | Answered By Voice, Answered By Typing, Question Typed (number of words, the help page it opened) |
| The page | Paste Blocked (v153), Camera Turned On or Off, Microphone Muted or Unmuted, Camera Kept In Corner or Put Back In Bar, Chat Shown or Hidden, Settings Opened, Presenter Strip Toggled |
| The end | Submit Opened (tasks open), Work Submitted (tests, tasks, seconds), Session Left, Feedback Sent (rating 1 to 5, issues, the comment) or Feedback Skipped, Session Completed |

Nothing else is sent as an event: PostHog's automatic capture of clicks, page views and errors is off.

**What is not sent in an event:** what the tester typed or said, and their code. The one exception is the comment on the feedback page, which is written for us to read. The feedback form saved nowhere before; this is now where it goes.

**The replay** records the session (and clicks, for heat maps), with three things kept out: the camera picture and sound (video and audio are blocked), whatever is typed into a field (the terminal, the chat box, the feedback box), and the text of the code editor and of the tester's own chat messages (masked). Ivy's words and the rest of the page read as they are.

PostHog drops what an automated browser sends, so a headless check has to pass as a person's browser to see anything go out; real testers are not affected.

`window.__events` holds the events of the visit in order, sent or not, for checks.

Checked with a build that had a made-up key and every request to PostHog caught and answered on this machine: events go out with the tester's name; the replay goes out; the replay has Ivy's words and the page's, and has neither the code nor a typed question; with `?track=off` no request is made. Not checked: a real PostHog project (there is no key yet), so that the events and replays show up there is still to be seen.

## Point at the small picture to see it, press it to keep it in the corner (v147)

The small picture in the top bar opened large when pressed (v144). Now:

- **Pointing at it** (or reaching it with the keyboard) shows it large under the bar, for as long as the pointer is on it. Escape closes it too.
- **Pressing it** takes the picture out of the bar and keeps it in the corner of the window, as a tile of its own, the way it was before it went into the bar (`SelfCard` in `src/RealTime.tsx`): bottom right, Tessera's S tile with the name on it, in a card. The microphone, camera and settings stay in the bar.
- **Putting it back:** the place it had in the bar holds a mark (two arrows pointing in); pressing that, or the button with the same mark on the tile, puts the picture back in the bar.
- **It covers nothing.** With the chat on screen the tile is at the foot of the chat's column, under the input, and the thread gives it the room. Without the chat the column is there for the tile alone and the workspace is that much narrower, so Run tests and Submit stay clear.
- It is one choice for the session (`pinSelf`, `useSelfPinned`): kept in the corner on Ivy's screen, it is in the same place on the call and beside the workspace. In the set-up the picture travels between the bar and the corner.

## The chat opens at its latest line (v146)

When the chat pane came on screen in the workspace it showed the top of the conversation (Ivy's welcome from the set-up), not the latest of it: the thread only went to its end when a new line arrived. It now goes to its end whenever the pane comes on screen as well: brought in by Ivy, shown again after being hidden, or there from the start. It is done before the pane is drawn, so the top is never shown first, and only the thread is scrolled.

## 4 of padding round the small picture (v145)

The small picture in the top bar was 40 high and touched the bar's hairline. It is 36 high (64 by 36), the height of the buttons beside it, so it has the bar's 4 of padding over it and under it.

## The candidate's picture is in the top bar (v144)

The candidate's own picture and the call's controls were a card at the foot of the chat (the call-out, v132; it could fold since v138). They are in the session's top bar now, after the recording timer: a small live picture, then microphone, camera and settings (`SelfView` in `src/RealTime.tsx`). The camera and the microphone are the session's, as the recording is, so they are with the timer and not in the chat.

- **Pressing the small picture** opens it large under the bar (Tessera's S tile, with the name on it). Pressing it again, a press anywhere else, or Escape closes it. (Since v147 pointing at it shows it, and pressing keeps it in the corner.)
- **Notices** are in the bar beside the controls: "Your camera is off", "Turn your camera on to continue", "You are muted". With the camera off the small picture shows a struck camera.
- **The chat has its whole column.** The input is at the foot of the pane. The chat pane is not on screen at all until Ivy brings it in; before that the workspace has the full width, and her subtitle runs across it.
- **In the set-up** the picture goes into the bar when the camera check is done (it travels there, as it did to the corner), and it is in the same place through the call and over the workspace. Before the call starts the timer's room is kept empty, so the picture does not shift when the timer comes. On a narrow window the picture stays in the column, as before.
- The call-out card, its fold and its "Your camera is on" line are gone (`CallOut` is deleted): the small picture is the folded state.

## One top bar for the session (v143)

The bar across the top of the opening call (the recording timer and Leave, 45 high, a hairline under it) is across the top of the workspace as well, and it has the name of the assessment in the middle: "Front-end developer coding assessment" (`ASSESSMENT` in `src/task.ts`). It is one component, `SessionBar` in `src/RealTime.tsx`, and it is in the same place with the same things in it on both screens, so nothing in it changes when the workspace comes up.

- **Leave** is in that bar, at the right, and nowhere else: it is gone from the chat's header and from the tab strip.
- **The recording timer** is in that bar, at the left, and gone from the bar at the bottom of the workspace, which holds Run tests and Submit only.
- **The name** is centred on the window and is cut short before it reaches either side on a narrow one.
- On the call, the small line over Ivy that named the assessment is not shown (the bar names it); it keeps its room, so Ivy does not move.
- The ring Ivy draws round a part stops under the bar.

The workspace is 45 shorter for it.

## The call's header has 4 of padding (v142)

The header on the opening call (the recording timer and Leave) had 12 above and below and 16 and 12 at the sides, 60 high. It has 4 all round now, which makes it 45 high, the height of the workspace's top strip. Leave is in exactly the same place on the call as beside the workspace (4 from the top, 4 from the right), so it does not move when the workspace comes up.

## A divider under the call's header (v141)

On the opening call the recording timer and Leave sat across the top with nothing under them. The header's own hairline is back under them, across the page. The page's colour still shows through the header.

## The chat header's name at 16 (v139)

"Ivy" in the chat header was 20 (H3, as the design draws it). It is 16 now (H5), and the Sparkle beside it is 16 to match.

## The call-out folds (v138; the call-out went in v144)

The call-out (the candidate's tile over the call's controls) can be folded. An arrow at the end of its controls puts the picture away; in its place is one line, "Your camera is on", and the chat has the room the picture took (about 150 more for the thread). The arrow, turned up, brings the picture back.

- The line says what the picture would: "Your camera is on" or "Your camera is off" (it said "video" until v140), or the notice when there is one ("Turn your camera on to continue", "You are muted"), in the notice's colour.
- The microphone, camera and settings buttons stay where they are, folded or not.
- It is one choice for the whole session (`foldCallOut` in `src/RealTime.tsx`): folded on Ivy's screen, it is folded beside the workspace.
- The picture is hidden, not removed, so it does not start again when it comes back.

## Nothing moves in the set-up (v137)

In Ivy's set-up the button and the row of checks went up and down from step to step: Ivy's line is one, two or three lines long, and everything under it followed.

- Ivy's line has the room of its longest from the start (three lines, four on a phone), so what is under it starts at one height on every step: the button of each step is in the same place.
- The row of checks (Sound, Microphone, Camera) is held at the foot of the page, whatever is over it.
- The camera's picture is as large as leaves room for Continue under it and for that row (520 wide at most, smaller on a short window), so the page does not grow, and nothing shifts, when Continue comes.

Measured at 1440 by 900, 1280 by 680, 1024 by 620 and 390 by 780: one height for the line, one for what is under it and one for the row of checks, through every step.

## The chat, after the Interview Rooms panel (v136)

The chat pane is rebuilt after the chat panel of the Interview Rooms in the Tessera Chat file (page "V5 Interview Rooms", node 4946:29347; the frame read was 4946:29653). It replaces the Livy shape from v132. All of it is in `src/Chat.tsx`.

- **Header** (`ChatHeader`): surface, a hairline under it, 16 in from the left; the Sparkle and "Ivy" in H3 (16 since v139). The design draws it 52 high; beside the workspace it is 45, so its hairline is one line with the tab strip's. Its one action is Leave. The design's Search, Pin and Close are left out: nothing is behind them here.
- **Thread:** on bg-muted, 16 in from the sides. A message is the speaker's name in L1 over a bubble (10 of padding, radius 12, text in P2, the time under it in P4). Ivy's was the Alvy bubble, the blue to purple gradient with white text, on the left (from v154 it is a surface bubble with dark text, and a run of her lines is one bubble: see "The chat is readable, and Ivy says the time"). The candidate's is the Sender bubble: bg-accent-elevated, on the right, under "You". The name is on the first of a speaker's messages in a row only; the next ones sit 4 under it. Workspace events stay one-line notes; the design has nothing for them.
- **Her line as she says it** is in her bubble whole from her first word: what is still to come is fainter white, and the word she is on has a light mark behind it.
- **Input** (`ChatInput`): surface with a hairline over it, 16 around and 18 under, "Write something", and under the text a row with Send at the right: a 36 icon button with the design's paper plane, at half strength until there is something to send. No box round it and no counter. "Ivy is listening" sits at the left of that row. While she speaks and nothing is typed, the button stops her. The design's Attach, Link and Code are left out: nothing is behind them here.
- **Ivy's mark** is now the design's Sparkle (`src/assets/chat/sparkle.svg`, exported from Figma with its white background square removed), everywhere she is named: the chat header, her own screen, beside her subtitle, the landing page. Send is `src/assets/chat/send.svg`.

How typed text is taken (answers, questions, help pages) is as in v132.

## The step asked for first: a mark and a tooltip (v135)

When an off-path notice sends the candidate back to a step, that row in Progress said "Do this first" at its end. The words are replaced by an exclamation circle; hovering it, or tabbing to it, shows a tooltip that says what to do: "Run npm install in the Terminal first", "Run npm run dev in the Terminal first", or "Press Run tests first, in the bar at the bottom" (`guardTip` in `src/OffPath.tsx`, passed to `ProjectMap` as `wantedTip`).

- The tooltip is a new Tessera part, `TsrTooltip` in `src/tessera.tsx`: bg-tooltip, radius 8, L2, an arrow 16 by 6, in and out in 200. It is drawn at the top of the page, so the pane that scrolls cannot clip it. It stands over the mark with its arrow on it, keeps inside the window, goes under when there is no room above, and closes on Escape or a scroll.
- The row keeps its tint. The mark at its start is the row's own state again (in progress or to do), not a second orange ring: the exclamation mark is the one sign that it is asked for.

## No waves round a button (v134)

v132 drew a ring going out, again and again, from the one thing to press next (Got it, the main button of each set-up step, Proceed), for point 18 of the 25 November review. It is removed everywhere: the attribute, and its styles. The thing to press is the one primary button on the screen. Point 18 is open again if a quieter signal is wanted.

## Ivy's mark (v133)

Ivy's head on her own screen was a round disc in a blue to purple gradient with a spark on it, rings going out from it while she spoke, and five bars of sound standing off to the right, over a page with two blurred fields of colour behind it. It read as decoration, not as part of the product.

Now it is one row, the way the Livy pane names Livy: Tessera's AI spark drawn in the AI gradient, her name, and "AI agent". Nothing round it and nothing moving.

- `IvyMark` in `src/Ivy.tsx` is the spark by itself (an svg with a gradient stroke). No disc, no rings, no states to look at. `size` is the glyph's size: 24 beside her name (her screen, the chat header, the landing page), 32 beside her subtitle.
- The bars of sound (`VoiceBars`) are gone everywhere, from her screen and from the line she is saying in the chat. That she is speaking shows in the line itself: the word she is on is marked. That she is listening is said in words.
- The two blurred fields behind the set-up and the call are gone. The page is one flat surface, like the landing page.
- Ivy's pointer and its name tag are one flat colour (the AI purple), not a gradient.

## The workspace after the 25 November review (v132, points 16 to 24)

Nine points from the review, on the workspace.

- **The chat is Ivy's (16).** The right pane's header said "Project task". Progress is on the left now, so the pane is the chat and nothing else: the header is Ivy's mark and her name, as the Livy pane has it. Her mark there is still (v133).
- **Leave, once (17).** (Since v143 it is in the session's top bar, on the call and over the workspace.) Leave is at the top right of the window for the whole session: in the page header on the opening call, in the chat's header beside the workspace (it stays there while the rest of the pane is not in yet), and at the right end of the tab strip while the chat is hidden. It is no longer in the bar at the bottom.
- **The presenter's strip (17).** The bar that opens on `v` was laid over the app. It is now a dark strip of its own under the app, marked "Presenter", and the app is 44 shorter while it is up, so it covers nothing. The same on the feedback and closing pages.
- **What to press (18).** Built in v132 as a ring going out from the one thing to press, and taken out in v134: Aswin asked for the waves to go. The button to press is the one primary button on the screen, and nothing moves round it.
- **Tasks, not tickets (19).** Every "ticket" is a "task": the README, the map, the Tests tab, the dialogs, Ivy's lines, the help pages. The whole thing is no longer called a "project task" anywhere.
- **Typed chat (20).** (Its look was redone in v136 after the Interview Rooms panel; this is how it was first built.) The chat takes typed text, built in the shape of the Livy chat (Tessera Chat file, page V3 Agentic): Ivy's lines are plain text across the pane, the candidate's are bubbles on the right, and the input is a bordered box with the text on top and its actions in a row under it (`src/Chat.tsx`). Enter sends, Shift and Enter makes a new line, 500 characters at most. While Ivy waits for an answer, what is typed is the answer, unless it asks something; then she answers and goes back to waiting. Any other time she answers when she is free. A how-to question opens its help page. She does not give the fix. Her line streams: it is on screen whole from her first word and fills as she says it. While she speaks, the button in the input stops her.
- **The call-out (21).** (Replaced in v144: the picture and the controls are in the top bar.) The candidate's tile and the call's controls are one object, a card at the foot of the chat (`CallOut` in `src/RealTime.tsx`), the same on the opening call and beside the workspace, in the same place. The tile inside it is Tessera's S tile (284 by 172). It has a place for a notice over the top of the picture: the camera is off, the session waits for the camera, muted while Ivy listens. Integrity checks would speak there. Raise hand has not come back.
- **Ivy's pointer (22).** Ivy has her own pointer, larger than the candidate's, in her colours, with her name on it. It goes to the part she is talking about in the walkthrough (the ring no longer carries her name). On Show me in an off-path notice, it goes to the Terminal tab, a ring is drawn, the tab opens, it types the command a key at a time and stops; she says "Press Enter to run it" and the candidate presses Enter. On Run tests in a notice, it goes to the button, the ring is drawn, and then the tests run.
- **States in Progress (23).** An item is done (a tick), in progress (a half filled disc, yellow), to do (a dashed ring), skipped (two arrows, with the word) or not needed (a dash, struck through, with the words). None of them is a ring with a dot in it. Skipped: the Preview once the tests have run without it, and what was left open when the work was handed in. Not needed: a task that was never opened, and "Move on" where there was no moving on.
- **Donuts, not counts (24).** A group shows how far it has got as a ring that fills, and a tick when it is whole. The "3/4" beside a group and the "3 of 21" on the grey line are gone.

Storybook: Candidate app / Chat parts (header, thread, input, call-out states), four typed chat stories and the presenter's strip in Chat and call, skipped and handed-in states in Project map, Ivy's pointer in Off the path.

Checked: one Leave on screen from the call to the workspace and with the chat hidden; the call-out does not move from the call to the workspace or when a notice shows; typed questions, typed answers and the help page; Show me and Run tests with Ivy's pointer; the whole walkthrough. Not checked: dark mode, a real camera and microphone, a phone.

## Ivy's words, and where they are (v131, points 13 to 15 of the 25 November review)

- **She does not say "I run it" (13).** Candidates run the code, so the line could be read wrongly. She says "I will take you through it".
- **The line she is on is whole from her first word, and the word she is on is marked (14)** (`Spoken` in `src/Ivy.tsx`). What she has said is at full strength, the word she is on has a soft mark behind it as a selection would, and what is still to come is quiet, there to be read ahead. Before, the line was typed out a word at a time, so it grew and what was under it had to keep room. This is the same everywhere she speaks: her own screen (the set-up and the call), the subtitle, and the bubble in the chat.
- **From her screen to the workspace, her words go down, not across (15).** When the workspace comes up there is no chat yet. Her words are a subtitle across the foot of the workspace, in the same large type, arriving from where her line was; "Got it" is under her line there; the candidate's tile and controls are where they were. The chat is not there until she brings it in: "From here we talk in the chat, on the right. Everything said so far is there, and I check in after each step." Then its header and thread come up around the tile, ringed, holding everything said since the welcome. Nothing in the workspace moves when it does.
- **Two ways, to compare (S shows a switch; `?walk=chat` or `?walk=big`):**
  - *Chat opens when introduced* (the default): after the brief is read, before the files and the bottom bar.
  - *Large text to the end:* her words stay a subtitle through the files and the bottom bar, and the chat opens last, just before "The workspace is yours". For the stop about the bottom bar the subtitle goes to the top, so it does not cover what she is pointing at.
- Storybook: Brief walkthrough plays the subtitle with Got it; "After the brief: Ivy brings the chat in" and "After the brief, large text to the end: no chat yet" show the two ways.

## The set-up after the 25 November review (v126, points 9 to 12)

- **A check that did not go through has two ways out under it (9):** "Run diagnostics" and "Get help", in every such state: sound not heard, microphone blocked, none found or not heard, camera blocked or none found, and the camera on but too dark or with nothing moving.
- **Run diagnostics opens the System Readiness Check (v130)** (`src/Diagnostics.tsx`), built after Talview's own pre-session diagnostics in Figma (file "Diagnostics", page "Help Center (Pre Test)", the System Readiness Check frames). Three stages on a line, Compatibility, Network and Hardware: the one in hand has a ring that turns, a finished one is a tick and the line to it turns solid. Each stage is a group under a grey heading bar, and its checks run one after the other and end in a chip: Passed, Warning or Failed. A row opens to say what was found and what to do; a blocked camera or microphone opens with the pictures of how to allow it; the speaker row has Play test sound. When all are done the Results come up on top: a banner (All checks passed, Warnings detected, Issues found), a line for each check that needs attention, Download report (a text file), Review issue (opens the first such row and scrolls to it), Run again, and the help address.
  - Compatibility: Device, Operating System (OS), Browser, Camera and Microphone (whether the page may use them).
  - Network: Connectivity (this site is reached), Bandwidth (a file of this site's downloaded afresh and timed), Latency (the middle of three timed round trips to this site; under 150 ms passes, under 400 warns).
  - Hardware: Camera and Microphone (switched on for a moment, only if access is already allowed; otherwise "Not tested"), Speaker (found, with the test sound to hear it).
  - What is not taken from the reference: its Help Center page around the check (navigation, sign-in card, footer), since this opens over Ivy's set-up; its "Allow Camera and Microphone Access" card, since Ivy asks for each device herself; and its read-aloud and live picture tests inside the Hardware rows.
- **The check in hand is a yellow dot (10).** In the row of three checks under Ivy's line, done is a green tick, to come is an empty ring, and the one in hand is a yellow dot. It was a blue ring with a dot in it, which read as something selected.
- **The camera check is bigger (11).** The picture is as wide as Ivy's column (up to 520, or half the window's height on a short window); it was 360 at most. With an outline of where the face goes while she is looking.
- **Ivy looks before she says she can see you (12; made to hold in poor light in v129).** With the camera on she says "There you are. Wave at me." and watches the picture: five looks a second at a small grey copy of it, 48 by 36, each cell the average of a patch so a webcam's grain does not count. A cell has changed when it moved by a tenth of the picture's brightness, so a dim room counts as readily as a bright one. A wave is a part of the picture (1.5 per cent) changing in three looks of the last six; it brings "I can see you clearly." and Continue. The outline of where the face goes brightens with movement, so the candidate can tell she is watching. Too dark to tell: "It is dark where you are. Turn a light on, or face a window." Nothing moving for eight seconds: "I cannot see you move. Sit in front of the camera, or pick another one.", with Continue anyway. It is movement and light that are read, not a face: there is no face or object detection here. v126 used one fixed threshold, which missed a small wave in a dim room. Checked against a stand-in person drawn on a canvas (sitting still, leaning, a small wave, a wave, a dark room; each in good light and in dim light): only the waves are seen.
- Storybook, Set-up: the camera states held still (wave at me, too dark, no movement, I can see you) and the real check; diagnostics opened from a failed check and with every mark; the three checks at each step.

## No raise hand (v114)

The raise hand button is gone from the call's controls, everywhere: on Ivy's screen and at the foot of the chat. The controls are microphone, camera and settings. What went with it: the hand on the candidate's name tag, Ivy's "Yes, go ahead" and her listening for a question, the help page she opened from a spoken how-to question, and her lines that pointed at it ("Raise your hand when you want to ask me something", "ask me anything", "Ask me, or press Command K"). Older sections of this file that describe raise hand are how it was before v114.

Left as it is: the Tessera Real-Time Video Tile and Name Tag still have their hand variant in Storybook, since that is the design system's component; and the project's own README (the brief) still tells the candidate to ask questions at any time, though there is now no control for asking Ivy outside the moments she listens.

## The picture and the controls, in the corner (v112, right in v113)

During the camera check the candidate's picture is large, under Ivy's line, so they can see themselves. As soon as that check is done (Continue), it travels to the bottom right corner (300 ms) and the call's controls come up under it: microphone, camera, settings. It stays there through "You are all set" and the whole opening call.

- **Exactly where it is beside the workspace:** the same tile (284 by 172 in shape, 303 wide) over the same row of controls, at the foot of where the chat will be. When the workspace comes up the chat forms around them and they do not move. v112 had the block on the left, as first asked; v113 moved it right.
- The controls work before the call starts: the camera button turns the set-up's own camera off.
- **No flicker (v122):** from v112 to v121 the picture on Ivy's screen was given its camera stream again on every word she typed, and a video that is handed its stream again loads afresh, so the tile flickered (22 reloads in 6 seconds on the call). It is now handed the stream only when it does not already have it: none.
- With the picture out of the column, Ivy's line has the middle of the screen to itself, and what the candidate says shows right under it.
- Not on a screen under 820 wide, measured on the set-up itself since v118 (the picture stays in the column, with the controls under it on the call).

## The Storybook link (v117)

The Storybook is published at https://ivy-candidate-stage-storybook.vercel.app as it stood at v147 (published 26 November 2026; first published at v116): 237 stories, with the working prototype as its first section. The app itself is at https://ivy-candidate-stage.vercel.app, at v150 since the same day (it was v73 before). Since later that day it is at v150, with a PostHog key set on the Vercel project (stored there as `POSTHOG_KEY`, US cloud), so the live app reports test sessions. It is its own Vercel project, `ivy-candidate-stage-storybook`, so publishing it does not touch the app's link.

To publish it again, only when asked:

```
npx storybook build                 # writes storybook-static (git-ignored)
cd storybook-static
npx vercel link --yes --project ivy-candidate-stage-storybook
rm -f .env.local                    # the link step writes a token file here; it must not stay
npx vercel deploy --prod --yes
```

Run the deploy from `storybook-static`, never from the app folder: that folder is linked to the app's own project. On the link Ivy has no voice (there is no `/api/tts` behind a static site) and the stories that show the camera ask the browser for it.

## One set-up layout (v121)

The second layout of the set-up, "Visuals and conversation" (one half of the screen for pictures and settings, the other for a thread with Ivy), is dropped. There is one set-up: Ivy's line large in the middle, what it needs under it. Gone with it: the S switch between the two, `?setup=split`, the stored choice (a browser that had the second layout picked now simply gets the one layout), `src/SetupVisual.tsx` with its pictures of the sound, the microphone and the camera, the thread of the call that layout showed, and its 12 stories. Older sections of this file that describe the split layout, its harmony pass and its live pictures (v86, v88, v91) are how it was before v121.

## The working prototype, in Storybook (v120)

Candidate app, Prototype is the first section of the Storybook, and it is the app itself, not pictures of it: the stories render the same code the app runs.

- **The working prototype, from the email link:** the whole flow. The landing page and its consent, Ivy's set-up (it asks the browser for the microphone and the camera), the opening call, the walkthrough, the workspace with its editor, terminal, tests and preview, the closing questions, feedback and the end. Press v for the presenter's bar; Next does each step.
- **The prototype, playing itself:** the same session with the candidate's part played for them, from Ivy's welcome on. Nothing to press.
- **The prototype on a phone:** in a 390 wide frame: the landing page with Start at the bottom, Ivy's set-up, then the page that sends the candidate to a laptop.

For this `PhoneFlow` is exported from `src/App.tsx`, and the entrance takes the height of what holds it, so it fits a phone-sized frame.

## In Storybook since v116

- **Landing:** the move from the landing page to Ivy, three ways (see the landing page section).
- **Set-up, the corner:** "All set: the picture and the controls in the corner", "Camera check done: the picture travels to the corner" (it presses Continue), "In the corner: camera turned off".
- **Set-up, the call on this screen:** Ivy speaking, Ivy listening, the answer as it is heard, the candidate muted. The session's part is stood in for with fixed lines, so each moment holds still. The real call is under Screens ("Call: Ivy greets", "Call: the first question").
- After v121 Set-up has 27 stories and the whole Storybook 205.

## Steps that fade, not cut (v110)

Between the steps of the set-up, and between the two beats of the welcome, what is on screen fades out, the change is made, and what comes next fades in (200 ms each way; `go` in `src/Setup.tsx`). Changes inside a step, a device answering or a setting opening, are still at once. In the layout with a thread each new line fades in. Back at the welcome from the presenter's bar, she waits for Next and does not move on by herself.

## The opening call, on the set-up's screen (v108)

The call used to have a screen of its own: a stage with Ivy's line on the left and the chat on the right, which showed the same lines again. The stage had been built for Ivy to present the brief; since v80 the brief is read in the workspace, so the stage held a greeting and one question in a lot of empty room. That screen is gone. What older sections of this file say about the stage, the call's Page Header and the tile on the call describes how it was before v108.

- **One screen from the first check to the first question.** When the set-up is done its screen stays up, and Ivy goes on where she is, in the same large type: what this assessment is, that she is an AI agent, and "tell me a little about yourself". The candidate's picture is already under her line from the camera check and stays there. Their answer shows under the picture as she hears it, two lines of room, newest words last.
- **Each line once.** The chat is not on screen during the call. It opens with the workspace, already holding everything said so far.
- **What comes up when the call starts:** the recording timer at the top left, Leave at the top right, and under the picture the call's controls (microphone, camera, raise hand, settings). The Begin button and the three checks go.
- **How it is built:** the session still does the talking and the listening (`say`, `listen`, the presenter's bar). It keeps `Setup` mounted while the phase is `hello` and hands it a `call` (`SetupCall` in `src/Setup.tsx`). The picture is the session's own camera stream once it arrives, so the camera button really turns the camera off; the set-up's stream stands in until then. `src/Stage.tsx` is deleted; `SelfVideo` moved to `src/SelfVideo.tsx`.
- **The workspace behind is inert** during the set-up and the call, so Tab no longer reaches buttons hidden behind the screen.
- **Short windows:** the picture gives way (38% of the window's height at most), so at 1280 by 700 the controls are still on screen.
- Skipping the greeting from the presenter's bar now puts the question up, so the screen never waits on a line that was not said.

## Set-up, guided by Ivy (v82)

From the 20 November review, points 1 to 3: this is an assessment, not an interview, and saying otherwise misleads people; the Interview Rooms lobby makes the candidate work out their devices alone, which Ivy does not have to do; she can take them through it in conversation, and that part should work on a phone.

- **No lobby.** The lobby page, "Join Interview" and the device card are gone (`Lobby` is removed; `src/Lobby.tsx` is now `src/Devices.tsx` and keeps only the device pieces). The word "interview" is out of everything the candidate sees: the header reads "Front-end developer assessment · Northwind", Ivy's opening lines and the project's README say assessment and Ivy.
- **Ivy runs the set-up** (`src/Setup.tsx`), one thing at a time, her line typed large as she says it, with one or two buttons under it:
  1. Welcome (v110): two beats and nothing to press. "Hi Ashwin, welcome.", then who she is (an AI agent) and what is about to happen, and she goes on to the sound check by herself. The "Let's start" button is gone: the press browsers want before sound is Start on the landing page, where the consent also is (v105).
  2. Sound: she plays two notes and asks "Can you hear me?". Yes goes on. No brings up the speaker setting and Play the notes.
  3. Microphone: she says the browser will ask and to choose Allow, and the candidate presses Allow microphone. Then "Say a few words": a level shows and she goes on once she has heard a voice for a moment. Nothing heard in eight seconds: "I cannot hear you yet. Let us pull up your settings", and the microphone setting comes up while she keeps listening. When she has heard them the same bars settle, all lit green (v101); before that a lone green check took their place and sat by itself under her line.
  4. Camera: the same ask. Then the candidate's picture and "I can see you clearly", with Continue, and Use another camera when there is more than one.
  5. All set: the session is recorded from here; Begin opens the call.
- **When the browser says no** she says what happened: blocked, or no device found ("connect one, then try again"), each with Try again.
- **Blocked comes with pictures (v83).** Under her line are two small drawings of how to turn the device back on: where to press beside the address, and what to change in the panel that opens, numbered 1 and 2. The control to press sends out a ring and the switch turns itself on. The address in the drawing is the page's own. The pair is drawn for the candidate's browser, since the control sits in a different place in each: Chrome and its relatives, Firefox, Safari on a Mac, Safari on an iPhone, Chrome on Android (`src/PermissionHelp.tsx`, `browserKind`).
- A row of three (Sound, Microphone, Camera) shows which are done, which is in hand and which are to come.
- A setting is only ever on screen when it is needed. The full device settings are still in the session, behind the Settings control.
- The camera is asked for in the set-up, with the candidate's say; it used to be taken as the page loaded.
- **On a phone** the same set-up runs in its one column (Ivy's line drops from H1 to H2). After it the candidate gets the page that sends the coding part to a laptop, which now says their devices work on the phone.
- With `?demo` the played candidate goes through the set-up on their own.
- **The presenter's bar steps through the set-up (v92).** With the bar open (v), Next (n) makes the move a candidate would make, one at a time (sound check, microphone, allow it, heard, camera, allow it, all set, begin), and Previous (p) goes back one check. Their tooltips name the move. Before this the bar took the whole set-up as one step, so Previous did nothing there and Next jumped past it.
- **The conversation carries on (v90).** When the set-up is done, what was said in it (Ivy's lines and the candidate's answers, with their times) is at the head of the session's chat, in either layout, so the chat beside the call and the workspace starts from the first hello.

- **Two layouts, switched with S (v86).** Press S during the set-up for a floating switch (S or Escape hides it); the choice is remembered, and `?setup=split` or `?setup=column` in the address picks one.
  - **Conversation only** (`column`): the one column described above.
  - **Visuals and conversation** (`split`): one half of the screen is what there is to see and to set (the three checks along the top, then the one in hand: a sign of the device, the level, the candidate's picture, its device field, or the pictures of how to unblock it), the other half is the conversation with Ivy as a thread, her line typed at its end and the candidate's answers in it, with what can be answered now at its foot. In this layout the device field for the step in hand is always there, not only when something goes wrong. Under 768 wide the halves stack.
  - Switching part way keeps where the set-up is.
  - The frame holds a live picture for each step (v91, `src/SetupVisual.tsx`): before the start, the three checks as stops on a line; for sound, rings going out from the speaker and bars moving while the two notes play; for the microphone, a glow that grows with the candidate's own voice and the last few seconds of it drawn as a waveform, turning green once Ivy has heard them; for the camera, the frame with its corners marked and a figure standing in until their picture arrives.
  - The split layout is built on one set of lines (v88): a header row of the same height on both halves with one hairline across; on the left one column of one width holding the three checks, a frame that is the same size at every step (a sign of the device, the level, the candidate's picture, or the unblock pictures), the device field and its action, each in a place that does not move; on the right Ivy's name, her lines and the replies all starting on the same line. No drifting colour field behind it.

My choices, not from the review: the two notes as the sound check (Ivy's own voice is off unless the presenter's bar turns it on, so "can you hear me" needs a sound of its own); a voice counts as heard after about 0.4 seconds of level, and only once she has finished asking; "I can see you clearly" is said as soon as the camera gives a picture, without looking at it; consent is asked on the first screen; on a phone the candidate is sent to a laptop after the set-up, which means doing the set-up again there.

## Ivy as an agent (v81)

From the 20 November review, points 4 and 5: Ivy was too big and the candidate too small; a talking face will always be out of step with the voice; she should look and act like an agent, not pass for a person, and must never read as someone whose camera is off.

- **No face, no video.** The talking clip and the still picture are out of the project (`src/IvyVideo.tsx`, `public/avatars/`). Nothing is left to lip sync.
- **Her mark** (`IvyMark` in `src/Ivy.tsx`): a round sign in the AI colours with the spark on it. Three states: quiet (still), speaking (rings go out from it), listening (one steady ring). It stands in the thread where a person's picture would, and it is her on the call and in her box.
- **Her voice as sound** (`VoiceBars`): five bars that move while she speaks and lie flat when she does not.
- **On the call** her words are the biggest thing on the screen: large type on the left, typed as she says them, under her mark, her name and "AI agent", on a soft field in her colours that stirs while she speaks. The candidate's own picture is not on the stage (v102): it sits in the chat beside it, over the controls, in the same place and at the same size it has beside the workspace, so it never moves when the workspace comes up. Her words have the stage to themselves. While she listens her question stays up to be read again.
- On the call the live line is typed on the stage only; it reaches the thread once she has said it. Beside the workspace it is typed in the thread, as before.
- **Beside the workspace** she has no avatar or box of her own (v87). She is in the thread: on the line she is saying, her mark sends out rings and the bars of her voice move beside her name; lines she has said are still. Only the candidate's own picture is at the foot of the chat, as wide as the chat and in the tile's own shape (284 by 172; v97). (v81 had her in a tile and v85 as a free-standing mark there; both are gone.)
- The loops (rings, bars, the drifting field) stand still for anyone who has asked their system for less motion.
- **She stays put (v84).** On the call her mark hangs at a fixed height, a third of the way down the stage, and her line grows down from it; in the set-up the column hangs from a fixed height too. She does not move as words are typed, when a line is longer than the last, or from one set-up step to the next.

My choices, not from the review: the spark as her mark; her words in large type as what fills the call; rings and bars as the two signs of speaking; the candidate's picture at about 30% of the stage. The word "interview" in the header and in her lines is unchanged: that belongs to points 1 to 3 (the lobby and the set-up).

## The walkthrough of the brief (v80)

From the 20 November review, points 6 and 7: the README cannot be one step. Make the candidate read it a part at a time, with the part scrolled to and lit, and a confirmation before moving on; then what was read in the middle moves to the right as checklist items.

- **Seven stops** (`BRIEF` in `src/Session.tsx`): the brief itself, Getting started, Ground rules, Task 1, Task 2, Task 3, and the last two parts together (if time allows, and Tests).
- **At each stop** Ivy scrolls the README to the part, lights it and dims the rest, says one line, and waits. The candidate presses **Got it** under the part, or says anything; the thread shows "Ivy is listening" while she waits.
- **The ring stays in the window (v100):** the ring Ivy puts around a part is drawn just outside it. The editor touches the top of the window and the files touch its left, so the ring was cut off there. It now stops at the window's edge, and her name tag, which sits across the ring's top edge, moves to the bottom edge when there is no room above (`Spotlight` in `src/Session.tsx`).
- **Then it moves to the right:** a part that is work to do leaves the README as a small card carrying the group's name and travels to the project map, where it becomes that group, open, with its items. Getting started becomes Get set up; each task becomes its task group; the last stop becomes Hand in. The map starts empty and is whole when the brief has been read.
- The first time something lands, Ivy says where it went. After the last stop the rest of the workspace is introduced as before, and the workspace is the candidate's.
- While this runs the README shows as a page even if the candidate had switched it to markdown.
- With `?demo` the played candidate reads each part for a moment and no button shows. The presenter's Next (Start the task) skips the whole walkthrough and puts every group on the map.

Where it lives: `Markdown` takes `focus` and `onConfirm` (`src/Markdown.tsx`); the workspace passes them to the README through its `brief` prop; `readIt` and `land` in `src/Session.tsx` wait for the candidate and carry a group across; `ProjectMap` takes `fresh` for the group that has just landed.

My choices, not from the review: seven stops and their wording; one Got it per stop with voice as the other way; the travelling card; Ground rules lands nothing on the map. The walkthrough is longer than before (about a minute of Ivy plus the candidate's reading), and the lines about the files and the bottom bar still follow it.

## The project map (v79)

From the 20 November review, points 8 to 10: Progress must be a real checklist with sub-items and an in-progress state, the whole map always on screen at the top of the right side, each task broken into small steps, setting up kept as its own block, and never one long flat list.

- **Where (v89):** under the files, in the bottom half of the files pane on the left, whichever of that pane's views is open (`ProjectMap` in `src/ProjectMap.tsx`; the workspace takes it as `progress`). When the files pane is hidden or the window is too narrow for it, the map comes to the top of the chat pane, so it is never off screen. In v79 to v88 it was at the top of the chat pane.
- **It folds (v93):** a click on the grey Progress line folds the map down to that one line at the foot of the files pane, and the files take the room; another click opens it. Folded, the line still shows the whole task (a piece per group and "8 of 21"). It opens by itself when there is something in it to see: an off-path notice pointing at a step, or a group landing from the brief.
- **Folded for the files (v103):** in the walkthrough, while Ivy goes through the files (README, src, help), Progress folds itself down to its line so the whole tree is on screen, and opens again when she hands the workspace over.
- **Groups:** Get set up, Task 1, Task 2, Task 3, Hand in. 21 items in all (`PROJECT_MAP` in `src/task.ts`).
- **Setting up is its own block:** install, start the app, see it in the Preview, run the tests. Nothing in it is the task itself.
- **A task is broken into what makes it done:** run the tests and see what fails, then one item per test, said as something to make true ("Search ignores letter case"), then move on to the next task. The optional task 4 and a test of the candidate's own are not in the map.
- **Folding:** the group in hand is open. Groups behind it are one line with a tick, groups ahead one line with their number. Any group can be opened or closed by hand; that is forgotten when the work moves to the next group.
- **States:** an item is done (tick), in progress (ring with its centre filled; the first item not done in the group in hand) or to do (empty ring). Items are numbered 1.1, 1.2. A group shows how far it has got (2/5).
- **One line for the whole task:** a piece per group, filled as far as that group has got, and "8 of 21".
- **Off the path (v78):** the item the candidate is sent back to is lit in the map and says "Do this first".
- Every item ticks from something the sandbox sees (`mapDone` in `src/Session.tsx`): the install, the dev server, the Preview tab opened with the app running, a test run made on that task, each test passing, Proceed, a run on the final code, Submit. Nothing is ticked by hand.

What it borrows from game onboarding and objective trackers, as far as a short search went: the tracker opens the area in hand and folds the others; finished steps stay as a record and the next one comes up; instructions arrive in small pieces when they are relevant, not all up front; setting up is a tutorial block apart from the game; optional goals stay out of the required list so nobody feels they must tick everything. No first-hand account of Rockstar's or Naughty Dog's own onboarding turned up.

My choices, not from the review: five groups and these 21 items; test names reworded; "See it in the Preview" counted as done when the Preview tab is opened with the app running; the task brief no longer shows under Progress (it is in the README).

## Off the path (v78)

From the 20 November review: say what the path is, then what happens when the candidate leaves it, to the eye and to the ear.

The path is the seven steps in order (`STEPS` in `src/task.ts`): install, start the app, run the tests, task 1, 2, 3, submit. There are three ways off it.

| Kind | Example | What happens |
|---|---|---|
| Slip | A mistyped command | The terminal answers in its own words and adds a hint line: the closest real command, or the next step's command. Nothing else. |
| Slip, twice in a row | The next command is wrong too | The strip, the step lit in Progress, a note in the thread, and Ivy. |
| Blocked | `npm test` or Run tests before install; `npm run dev` before install; Run tests before the app runs; Submit before a test run | The action does not happen. The strip names the step that is missing. |
| Warned | Code changed before the first test run; Submit with tasks still open | Allowed. The strip (or the Submit dialog, which lists the open tasks and makes Keep working the main button) says so. |

What the candidate gets, the same four things each time:

- A strip between the tabs and the open pane (Tessera Banner, one row): a lock for blocked or a triangle for warned, what is missing, and one action. (v96 tried it as a toast at the bottom right of the editor, as VS Code does; Aswin found it did not work and it went back to the strip in v98.) Show me puts the missing step's command on the terminal prompt for them to run; Run tests runs them.
- **Closing the strip does not lose it.** The step stays lit in Progress with "Do this first". A bell in the editor's status row shows there is a notice and turns amber when it has been closed; a click on it brings the strip back. Trying the same thing again brings it back too. The note is in the thread either way. Strip and bell go when the missing step is done.
- The step they are sent back to lit in Progress, marked "Do this first". Progress opens by itself.
- A note in the thread ("Off the path · Stopped: ..." or "Noted: ..."), so the record of the session has it.
- Ivy saying it, once for each kind. A second time is only shown, not said.

The strip goes away when the missing step is done.

**Seeing it and showing it (v94).** The played candidate goes off the path on the way, so the handling can be watched from the presenter's bar (press v, then Next):

| Step in the bar | What the played candidate does first | What shows |
|---|---|---|
| Install | Types `npm instal`, then `npm run install` | The hint after the first; after the second the strip, the step lit in Progress, the note and Ivy. Then Show me, and the real command runs. |
| Start the app | Presses Run tests | Stopped: "Start the app first". Then Show me. |
| Run the tests | Presses Submit | Stopped: "Run the tests first". Then the strip's Run tests. |
| Task 2 | Presses Submit with two tasks open | The dialog lists them, Ivy says so, and the candidate presses Keep working. |

The bar has a switch for this, third from the left (two arrows): on, the candidate goes wrong first; off, they stay on the path. It is on to begin with and stays as set. Next's tooltip says which it will be ("Install, after two wrong commands"). Changing code before the first test run is not in the played flow; it can be tried by hand. The recorded `?demo` run stays on the path.

Where it lives: the workspace reports a `Slip` through `onOffPath` and shows what the session passes as `guard` (`src/Workspace.tsx`); the session decides when (`offPath`, `backOnPath` in `src/Session.tsx`); what a notice says and how it looks is in `src/OffPath.tsx` (`guardFor`, `PATH_SAY`, `GuardStrip`, `GuardBell`), so Storybook shows the same strip and bell the session does. Run tests and Submit used to be greyed out with no reason while a step was missing; they can now be pressed, and say which step.

My choices, not from the review: running the tests is blocked until the app has been started (the steps put seeing the app first); a slip is only spoken about the second time; Submit with open tasks is allowed.

## Storybook (v74, screens in v76, the whole UI in v77)

The whole candidate UI is in a Storybook, 170 stories: every screen, every pane and state of the workspace, the chat and call states, the lobby, Ivy, and the Tessera components they are built from. Each can be looked at and tried on its own, in light and dark.

```
npm run storybook        # http://localhost:6212
npm run build-storybook  # static site in storybook-static/ (not committed)
```

- Setup: Storybook 10 with the React and Vite framework in `.storybook/`. It reuses the app's Vite config, so Tailwind and the Tessera tokens work as in the app; `public/` is served for Ivy's pictures. The toolbar has a light and dark switch. Telemetry is off.
- Stories live in `src/stories/`, grouped by the Tessera file each component comes from:
  - Tessera Console: Button (all types, with icons, disabled, as used in the app), Icon Button, Modal (Leave, Submit), and the atoms (chips, badge, tag, checkbox, pill tabs, tabs, menu, search, progress, spinner, banner).
  - Tessera Chat: Bubble, a short thread, and Ivy's line typed as she speaks (v75).
  - Tessera Real-Time: Video Tile (camera on and off, speaking, muted, hand raised, Ivy voice only, three sizes), Name Tag, Timer, Page Header, Push Pane Header.
  - Candidate app: the call's controls row and the device settings (it lists this computer's real devices and asks for the microphone).
  - Candidate app, Screens (v76): the session at every step of its flow, 17 stories: Lobby, the call (Ivy greets, the first question), README walkthrough, workspace walkthrough, the task (workspace opens, dependencies installed, app running, first test run, task 1, 2 and 3 fixed), closing questions, Submitted, the Leave and Submit dialogs, and the page shown on a phone. Each one is the real session opened at that step (`<Session from={n} />`), so it goes on from there: Ivy speaks with her sound off and the candidate can act. The browser asks for the camera and microphone.
  - Candidate app, Brief walkthrough (v80), 10 stories: the real session at seven points of the walkthrough (each presses Got it that many times, so the later ones take up to a minute to arrive), the README with a part in focus, and the map while it fills.
  - Candidate app, Project map (v79), 13 stories: the map at each point of the task, tests passed out of order, sent back to an item or a task, and in the app.
  - Candidate app, Off the path (v78, v99), 31 stories, from the whole to the parts to the real thing: How it works (the path and one row per notice, with the real strip and Ivy's line); the parts alone (the strip for every notice, the bell showing and waiting, Progress pointing at a step); the notice standing on the workspace without the session (stopped, noted, strip closed, Show me); every case in the real session (the 10 from the table above, then the strip closed, the bell bringing it back, trying again, and back on the path); and the moments the presenter's bar plays (each one presses v and Next, and one has the switch off). The played ones take up to 45 seconds.
  - Candidate app, Workspace (v77), 44 stories: the real workspace on its own (`Desk` in `src/stories/desk.tsx`). Editor (README as a page and as markdown, a code file, go to symbol, who wrote the line, two files side by side, a read-only file); files (tree, a new file being named, menus on a file and a folder, outline, changes, history, pane hidden, find a file, search in files); tabs (new tab page, more than fit, the More menu); terminal (ready, help, tests before install, npm install, npm run dev, git status, a wrong command, a second terminal); preview (running, not started, nothing installed, phone width, code that does not compile); Tests tab and Problems; the bottom bar (locked, with Leave); the walkthrough with parts blurred.
  - Candidate app, Chat and call (v77), 7 stories: Ivy is listening, the candidate muted, hand raised, camera off with Ivy asking for it, the Settings dialog, the chat hidden, the presenter's bar.
  - Candidate app, Set-up (v82, v83, v86), 29 stories, among them the blocked pictures for all five browsers, the split layout at each step and the S switch: every point of Ivy's set-up (welcome, sound and its setting, the microphone asked, blocked, missing, listening and not heard, the camera asked, blocked and on, all set), and five at phone width.
  - Candidate app, Ivy and the end page (v77, Ivy as an agent in v81), 6 stories: her mark in its three states and four sizes, her line in the thread while she speaks, and the end page with every test passing, some passing, and never run.
  - Candidate app, Tests, README and Preview (v76): the Tests tab in eight states (before install, not run, a run in progress, task failing, task passes with Proceed, code changed since the run, all tasks pass, code does not compile), the README as the candidate reads it, and the running app in the Preview.
- How the stories reach a state: the ones that show a pane, a menu or a typed command press the same controls a candidate would, through a play function (`act` in `src/stories/desk.tsx`: click, right click, a click on a line of code, typing, keys, waits). A control a story cannot find is written to `window.__missing`, which the headless check reads.
- Not in it: the dark mode of each story was not looked at one by one, and the states that need a real fault (connection lost, a camera the browser refuses) have no story. The stories are for this prototype; moving components into Talview's shared Tessera Storybook is a separate step.

## Feedback, at the end (v109)

Once the session is over (the closing questions answered, or Leave), the candidate is asked for feedback once, before the closing page (`src/Feedback.tsx`). It follows the feedback page of Talview's test taker app, from two screenshots.

- **One question:** "How would you rate your experience with us?", answered with one of five faces: Very bad, Bad, Average, Good, Very good.
- **Once a face is picked:** for Average or lower, "Did you face any issues of the following?" with five to tick (Internet connectivity, Unclear instructions, Accessibility issues, UI issues, Audio/Video responses); and for any rating, "Additional feedback", a box for a few words. The screenshots showed this for Very bad only; showing the issues for Average and lower and the box for all five is my reading.
- **Skip and Submit** sit under the panel, at the right. Submit waits for a face. Either one goes on to the closing page, "Task complete".
- **The picture** is Tessera's: the artwork of the feedback screen in the Illustrations file (node 308:17604), with its two people taken out so the star, the thumbs and the speech bubbles are left, as in the screenshots. Saved as `public/illustrations/feedback.svg`. It is hidden under 1024 wide.
- Nothing is sent anywhere; the prototype keeps no answers.
- Storybook: Candidate app, Feedback, 4 stories; and Screens has "Feedback, at the end" before "Submitted".

## Layout

- `src/SelfVideo.tsx`: the candidate's own camera picture. (`src/Stage.tsx`, the central stage, was removed in v108.)
- `src/Session.tsx`: the script (brief, seven-stop tour, task, four explain questions), the rail, the `ws/ivy-task` channel (call row, thread, pinned tasks, composer), submit dialog, done page.
- `src/RealTime.tsx`: Tessera Real-Time Video Tile, Name Tag and live Timer.
- `src/Setup.tsx`: Ivy's set-up before the call (consent, sound, microphone, camera). `src/Devices.tsx`: the device fields, the microphone level and the test notes.
- `src/Workspace.tsx`: the sandbox, working end to end. Tabs with a split view and a Replit-style new tab launcher (Terminal, Preview, Changes, Problems, Search, Outline, Find a file, New file, New folder, recent files). Files pane with folders, create, rename and delete (inline, context menu, starter files protected), search across files, outline, quick open (⌘P). Git: staging, commits, history, side by side diffs, and `git status | diff | add | commit | log` in the terminal. Numbered terminals with history, `ls`, `cat`, `touch`, `mkdir`, `rm`, `npm test`, `npm run dev`. Preview with reload, phone width and a window of its own. Problems from parse errors and failing tests. Status row with Ln/Col, autosave time, problem and change counts, word wrap.
- `src/git.ts`: snapshots, change detection, LCS line diff, unified diff output.
- `src/Preview.tsx`, `src/task.ts`, `src/speech.ts`: unchanged from the Replit variant.

References: Crucible screenshots from Aswin, 12 Nov 2026 (sandbox editor, terminal, files pane, channel with composer).
