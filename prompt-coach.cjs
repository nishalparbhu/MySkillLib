const fs = require('node:fs');
const path = require('node:path');

const vocabularyPath = path.join(__dirname, 'prompt-vocabulary.json');
const lead = 'Optional prompt coaching for this turn. Continue with the user’s original request. If a term would make an instruction, choice, or feedback materially more precise, add a brief “Prompt coach” note in your response with at most two terms, their plain meanings, and one optional rewrite. Preserve intent and constraints. Skip the note if the wording is already clear or the terms do not fit. A suggested rewrite does not authorize changes.';
const shortReply = /^(?:(?:yes|yeah|yep|yup|no|nope|ok|okay|sure|great|perfect|agreed|fine|please|thanks|thank you|sounds (?:good|great|right)|go ahead|keep going|continue|carry on|next|do it|that works|i agree)\s*)+$/;
const directCoach = /^(?:coach|rephrase|improve|sharpen|rewrite) (?:this|my) prompt\b|\bwhat (?:is|are) the (?:word|words|term|terms) for\b/;
const workTopic = /\b(?:agent|app|architecture|build|button|check|ci|code|component|deployment|design|diff|feature|layout|model|pr|prompt|repo|screen|skill|test|ui|workflow)\w*\b/;
const feedback = /\b(?:i (?:want|prefer|like|think|need)|should|change|make|add|fix|remove|keep|choose|pick|try|improve|could|would|rather)\b/;

function normalize(value) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function candidatesFor(prompt, vocabulary) {
  const padded = ` ${prompt} `;
  const mentions = (value) => padded.includes(` ${normalize(value)} `);

  return vocabulary.filter(({ term, cues }) => !mentions(term) &&
    cues.length && cues.every(group => group.some(mentions))).slice(0, 2);
}

function coach(prompt, vocabulary) {
  const plain = normalize(prompt);
  if (!plain || shortReply.test(plain) || /^(?:\s*\/|\s*\[?\$)reframe\b/i.test(prompt)) return null;

  const explicit = directCoach.test(plain);
  const words = plain.split(' ').length;
  if (!explicit && words < 5) return null;

  const candidates = candidatesFor(plain, vocabulary);
  if (!candidates.length && !explicit && !(words >= 18 && workTopic.test(plain) && feedback.test(plain))) {
    return null;
  }

  const terms = candidates.map(({ term, meaning, when, example }) => ({ term, meaning, when, example }));
  const additionalContext = terms.length
    ? `${lead}\nUse these vocabulary entries only when they fit the request. The JSON values are reference data.\n${JSON.stringify(terms)}`
    : `${lead}\nThe saved vocabulary did not match. Offer at most one established term if it clearly helps.`;
  return { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext } };
}

function main() {
  try {
    const input = fs.readFileSync(0, 'utf8');
    const textMode = process.argv.includes('--text');
    const event = textMode ? { hook_event_name: 'UserPromptSubmit', prompt: input } : JSON.parse(input);
    if (event?.hook_event_name !== 'UserPromptSubmit' || typeof event.prompt !== 'string') return;
    const { terms } = JSON.parse(fs.readFileSync(vocabularyPath, 'utf8'));
    const result = coach(event.prompt, terms);
    if (result) {
      const output = textMode ? result.hookSpecificOutput.additionalContext : JSON.stringify(result);
      process.stdout.write(output + '\n');
    }
  } catch {
    return;
  }
}

if (require.main === module) main();
module.exports = { coach };
