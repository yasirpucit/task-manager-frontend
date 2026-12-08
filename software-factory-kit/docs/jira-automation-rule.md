# Jira Automation rule: send tickets to the factory

This rule fires when a Jira ticket is ready for the AI and calls GitHub's
`repository_dispatch` API. The `Factory 0 - Jira bridge` workflow then mirrors
the ticket into a GitHub issue labeled `factory`.

## 1. Create a GitHub token for Jira
Create a fine-grained personal access token (or better, use a machine user)
scoped to ONLY the factory repository, with:
- Repository permissions -> Contents: Read and write
  (GitHub requires this for `repository_dispatch`)

## 2. Create the rule (Project settings -> Automation -> Create rule)

**Trigger:** Work item transitioned, to status `Ready for AI`
(or: Field value changed -> Labels, with a condition that labels contain `ai-factory`).

**Condition (recommended):** Issue type is one of Story, Bug, Task.

**Action:** Send web request
- URL: `https://api.github.com/repos/OWNER/REPO/dispatches`
- HTTP method: `POST`
- Web request body: Custom data
- Headers:
  - `Authorization`: `Bearer <the GitHub token>` (mark it as hidden)
  - `Accept`: `application/vnd.github+json`
  - `X-GitHub-Api-Version`: `2022-11-28`
  - `Content-Type`: `application/json`
- Custom data:

```json
{
  "event_type": "jira-ticket",
  "client_payload": {
    "key": "{{issue.key}}",
    "summary": {{issue.summary.jsonEncode}},
    "description": {{issue.description.jsonEncode}},
    "url": "{{issue.url}}"
  }
}
```

Note `jsonEncode` wraps the value in quotes and escapes it, so `summary` and
`description` have no quotes around the smart value. GitHub answers `204 No
Content` on success. Use the rule's audit log to debug.

## 3. Let GitHub talk back to Jira
In the GitHub repository settings:
- Variables: `JIRA_BASE_URL` (e.g. `https://yourco.atlassian.net`),
  `JIRA_EMAIL` (the bot account's email), optional `JIRA_IN_PROGRESS_STATUS`,
  `JIRA_DONE_STATUS`
- Secret: `JIRA_API_TOKEN` (create at id.atlassian.com -> Security -> API tokens,
  ideally for a dedicated bot account)

The factory then comments on the Jira ticket when it picks it up, when it needs
a human, and when the PR merges, and moves the ticket to In Progress / Done.

## Alternative: no Jira Automation
If you can't create Automation rules, run a scheduled GitHub workflow that
queries Jira with JQL (`status = "Ready for AI"`) every 15 minutes via the
REST API and mirrors new tickets. It's slower and polls, but needs no Jira admin.
