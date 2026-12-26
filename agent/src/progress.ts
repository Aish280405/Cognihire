// Approximate "which planned question are we on?" tracking for the UI progress bar.
// The interviewer rephrases questions, so this matches on shared keywords rather than
// exact text. It only moves forward and never adds latency to the conversation.

const STOP = new Set(
  (
    'about above after again also always another anything around because been before being between both ' +
    'could does doing done each either ever every from have having here into just know like made make many ' +
    'maybe more most much must need only other over really same should some something such tell than that ' +
    'their them then there these they thing think this those through time very want were what when where ' +
    'which while will with would your yours you\'re you\'ve walk talk share give describe explain example ' +
    'please question next great thanks thank interesting okay alright'
  ).split(' '),
);

function keywords(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of text.toLowerCase().match(/[a-z][a-z'+#.-]*/g) ?? []) {
    const clean = raw.replace(/['.-]+$/, '');
    const stripped = clean.replace(/(ing|ed|es|s)$/, '');
    const w = stripped.length >= 4 ? stripped : clean;
    // A 5-letter prefix is a crude stem: "disagreed"/"disagreement", "design"/"designing".
    if (w.length >= 4 && !STOP.has(raw) && !STOP.has(w)) out.add(w.slice(0, 5));
  }
  return out;
}

export type Observation = { tag?: 'question' | 'followup'; changed: boolean; current: number };

export function createQuestionTracker(questions: string[]) {
  const planned = questions.map(keywords);
  let current = -1;

  return {
    get current() {
      return current;
    },
    /** Call with each interviewer utterance. */
    observe(text: string): Observation {
      const words = keywords(text);
      let best = -1;
      let bestScore = 0;
      // Look a few questions ahead in case the interviewer skipped one.
      for (let i = current + 1; i < Math.min(current + 4, planned.length); i++) {
        const q = planned[i]!;
        let overlap = 0;
        for (const w of q) if (words.has(w)) overlap++;
        const score = overlap / Math.max(3, q.size);
        const needed = Math.min(2, q.size);
        if (needed > 0 && overlap >= needed && score > bestScore) {
          best = i;
          bestScore = score;
        }
      }
      if (best >= 0 && bestScore >= 0.3) {
        current = best;
        return { tag: 'question', changed: true, current };
      }
      if (current >= 0 && text.includes('?')) return { tag: 'followup', changed: false, current };
      return { changed: false, current };
    },
  };
}
