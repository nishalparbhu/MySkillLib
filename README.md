# MySkillLib

Turn the engineering words you learn into suggestions that appear when you describe work to a coding agent. Save a term with a plain meaning, a situation where it applies, and wording you could use. When a submitted prompt matches, the agent gets up to two relevant entries and can offer a short optional rewrite alongside its answer.

For example, “When I press Back from the video, I want the same result selected” matches **focus restoration**. You could then ask for “focus restoration to the exact result that launched playback” and verify it with the keyboard or TV remote.

The coach reads the vocabulary on each call and matches it locally in memory. It returns supplemental context to the host, which receives your original prompt as usual. For longer technical feedback with no saved match, it can ask the host agent to suggest one established term if useful. The host agent decides whether to show a note. [pstack Reframe](https://github.com/backnotprop/pstack/blob/bbbb41f4b3545c444bbe0ffb6d67b2129af06c76/skills/reframe/SKILL.md) is the inspiration for the coaching step and is available separately for deeper research and rewrites.

## Try it

Node.js 20 or newer is the only prerequisite. Clone this repository or download its ZIP.

```sh
git clone https://github.com/nishalparbhu/MySkillLib.git
cd MySkillLib
echo "When I press Back from playback, focus the same result I had selected." | node prompt-coach.cjs --text
npm test
```

## Set it up

Start with the project-specific configuration file if you want to try it in one repo. Use the user file for all local projects. Merge the `UserPromptSubmit` entry into your existing `hooks` object and keep other hook entries. Replace the path with the absolute path to your checkout. On Windows, use forward slashes in the path, such as `C:/Users/you/MySkillLib/prompt-coach.cjs`.

| Tool | One project | All local projects |
| --- | --- | --- |
| Codex | `.codex/hooks.json` | `~/.codex/hooks.json` |
| Claude Code | `.claude/settings.local.json` | `~/.claude/settings.json` |

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"/absolute/path/to/MySkillLib/prompt-coach.cjs\"",
            "timeout": 3
          }
        ]
      }
    ]
  }
}
```

In Codex, review and trust the hook in **Settings → Hooks** or with `/hooks` in the CLI. In Claude Code, use `/hooks` to inspect the setup. Try one technical prompt and a short reply such as “yes” to see the difference. Remove the entry from your tool's configuration to pause it. [Codex hooks](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) · [Claude Code hooks](https://code.claude.com/docs/en/hooks#userpromptsubmit)

**Other tools.** If your harness has a submitted-prompt callback, pipe the prompt text to `node prompt-coach.cjs --text` and pass any output to its model as supplemental context. The command returns no text when coaching doesn't apply. A tool with no interception point can still use this command as a manual preflight. The included JSON hook contract is tested locally. Live integration for additional harnesses depends on their context-injection API.

## Add a word

Edit [prompt-vocabulary.json](prompt-vocabulary.json). Set `term`, `meaning`, `when`, and `example`. Add small groups of `cues`. Each group needs at least one matching phrase, and every group must match for the entry to apply. The coach already skips a term when you use it in your prompt.

```json
{
  "term": "Cache invalidation",
  "meaning": "Remove cached data that is no longer current.",
  "when": "An edit should refresh data visible elsewhere.",
  "example": "Invalidate the results cache after saving an edit.",
  "cues": [["cache", "cached"], ["stale", "old values"]]
}
```

Add the entry inside the `terms` array. Try one prompt that should trigger it and one similar prompt that should stay quiet. Run `npm test` to check the vocabulary and the hook protocol.
