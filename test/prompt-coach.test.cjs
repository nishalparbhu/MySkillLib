const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const { coach } = require('../prompt-coach.cjs');
const { terms } = require('../prompt-vocabulary.json');

const hookPath = path.join(__dirname, '..', 'prompt-coach.cjs');
const prompt = 'When I press Back from playback, focus the same result I had selected.';

function invoke(input, args = []) {
  const result = spawnSync(process.execPath, [hookPath, ...args], { input, encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  return result.stdout;
}

test('the starter vocabulary has complete, unique entries with usable cues', () => {
  assert.equal(new Set(terms.map(entry => entry.term.toLowerCase())).size, terms.length);
  for (const entry of terms) {
    for (const field of ['term', 'meaning', 'when', 'example']) assert.ok(entry[field]?.trim());
    assert.ok(entry.cues.length && entry.cues.every(group => group.length && group.every(cue => cue.trim())));
  }
});

test('the coach surfaces useful words for feedback and design choices', () => {
  const examples = [
    [prompt, 'Focus restoration'],
    ['I prefer option B because I can read the labels from the sofa.', '10-foot UI'],
    ['The artwork loads late and pushes down the buttons. Can we fix that?', 'Layout shift'],
    ['If my laptop sleeps, the agent job should resume from a checkpoint.', 'Durable execution'],
  ];
  for (const [feedback, term] of examples) {
    const suggestion = coach(feedback, terms)?.hookSpecificOutput.additionalContext;
    assert.ok(suggestion?.includes(term));
    const entries = JSON.parse(suggestion.slice(suggestion.lastIndexOf('\n') + 1));
    assert.ok(entries.length <= 2);
  }
});

test('acknowledgements, status requests and explicit Reframe calls stay quiet', () => {
  for (const input of ['Yes', 'Okay, thanks. Go ahead.', 'What is the status of the build?', '/reframe this please', 'Use focus restoration after pressing Back to the selected tile.']) {
    assert.equal(coach(input, terms), null, input);
  }
});

test('both prompt hook and text mode return context without echoing the prompt', () => {
  const marker = 'sample-private-identifier-03';
  const output = invoke(JSON.stringify({ hook_event_name: 'UserPromptSubmit', prompt: `${prompt} ${marker}` }));
  assert.ok(!output.includes(marker));
  const result = JSON.parse(output);
  assert.equal(result.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
  assert.match(result.hookSpecificOutput.additionalContext, /Focus restoration/);
  assert.equal(result.decision, undefined);
  assert.equal(invoke(prompt, ['--text']).trim(), result.hookSpecificOutput.additionalContext);
  assert.equal(invoke('Yes', ['--text']), '');
  assert.equal(invoke('{'), '');
  assert.equal(invoke(JSON.stringify({ hook_event_name: 'SessionStart', prompt })), '');
});
