import { META } from '../kind'

// What Ivy says when the candidate asks her something in the versions beside coding. The version's own topics
// come first, then the ones every version shares: time, recording, the microphone, repeating the question.
// `current` is what she last asked, for "can you repeat that".
export type Topic = { match: RegExp; say: string | (() => string) }

export function answerFrom(own: Topic[], current: () => string) {
  const shared: Topic[] = [
    { match: /repeat|say (that|it) again|again\b|didn.?t (catch|hear)|pardon|what was the question/, say: () => (current() ? `Of course. ${current()}` : 'I have not asked anything yet.') },
    { match: /how (long|much time)|time (left|is left)|minutes|timer/, say: `You have ${META.minutes} minutes in all. The timer at the top shows the time used, from the moment the assessment began.` },
    { match: /\b(un)?mute\b|(turn|switch) (off|on) (my |the )?(mic|microphone)|microphone|\bmic\b/, say: 'Your microphone stays on for the whole assessment. Just speak, and I hear you whenever I am not speaking myself.' },
    { match: /record|camera|who (sees|watches)|privacy/, say: `From the start of the assessment your camera, your voice and your screen here are recorded. They go to the hiring team and nobody else.` },
    { match: /skip|pass\b|next question|move on/, say: 'We can keep it short. Give me your best answer in a sentence or two, and we will move on.' },
    { match: /break|bathroom|pause/, say: 'The timer keeps running, so take a moment if you need it, and carry on when you are ready.' },
  ]
  return (q: string) => {
    const t = q.toLowerCase()
    for (const topic of [...own, ...shared]) if (topic.match.test(t)) return typeof topic.say === 'function' ? topic.say() : topic.say
    return 'I cannot help with that one during the assessment. I can repeat the question, or tell you how much time you have.'
  }
}

export const wordsIn = (text: string) => (text === 'Answered by voice.' ? 99 : text.trim().split(/\s+/).filter(Boolean).length)
