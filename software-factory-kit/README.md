# Software Factory starter kit (Claude Code)

Copy these files into the root of the repository you want the factory to work on.
The full walkthrough with explanations is in the companion doc
"Building a Software Factory with Claude Code".

```
.claude/
  settings.json              permissions + hooks (guardrails)
  hooks/guard-bash.sh        blocks push/commit/merge/--force/rm -rf/network/.env
  hooks/guard-files.sh       blocks edits to .github, .claude, .env, keys
  agents/intake.md           station 1: ticket -> spec, or questions for a human
  agents/builder.md          station 2: spec -> code + tests
  agents/reviewer-code.md    station 3a: correctness vs spec
  agents/reviewer-security.md station 3b: security
  agents/reviewer-tests.md   station 3c: tests prove the criteria
  agents/approver.md         station 4: decision + risk score
CLAUDE.md                    project rules (EDIT the commands + architecture)
.github/
  workflows/factory-0-jira-bridge.yml   Jira -> GitHub issue
  workflows/factory-1-intake.yml        label `factory` or `/factory resume`
  workflows/factory-2-build.yml         label `factory:ready`, `factory:changes-requested`, `/factory fix`
  workflows/factory-3-review.yml        every push to a factory/* PR
  workflows/factory-4-done.yml          merged -> Jira Done
  factory/jira.sh                       Jira REST helper
  factory-sensitive-paths.txt           paths that always need a human
  CODEOWNERS                            GitHub-enforced human review for sensitive paths
  ISSUE_TEMPLATE/factory-task.yml       good tickets in = good PRs out
scripts/
  setup-labels.sh            create the state-machine labels
  run-stage-locally.sh       try a station on your laptop first
docs/jira-automation-rule.md
.gitignore.factory           add `.factory/` to your .gitignore
```

## Repository settings checklist

Secrets: `CLAUDE_CODE_OAUTH_TOKEN`, `FACTORY_APP_PRIVATE_KEY`, `JIRA_API_TOKEN` (optional)
Variables: `FACTORY_APP_ID`, `FACTORY_BOT_NAME` (e.g. `my-factory[bot]`),
`FACTORY_AUTONOMY` (`suggest` | `auto-low` | `auto-medium`, start with `suggest`),
`FACTORY_HUMAN_REVIEWERS` (comma-separated logins), `FACTORY_MAX_ROUNDS` (default 3),
`JIRA_BASE_URL`, `JIRA_EMAIL` (optional)

Things you must edit: `CLAUDE.md` commands, the install step and `--allowedTools`
in `factory-2-build.yml`, `CODEOWNERS` owners, `factory-sensitive-paths.txt`.
