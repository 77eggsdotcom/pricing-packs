# 77eggs Agent Skills

These skills connect a coding agent to the 77eggs economics engine over Streamable HTTP MCP.

| Skill | Use it to |
| --- | --- |
| [Repo to Economics](repo-to-economics/SKILL.md) | Turn a repository’s service dependencies and local usage aggregates into a cost and margin model for review. |
| [Author a Pricing Pack](author-pricing-pack/SKILL.md) | Turn public vendor pricing into a declarative pack with exact conformance cases and a reviewable diff. |
| [77eggs + Vantage FinOps](77eggs-plus-vantage-finops/SKILL.md) | Deliver an approved budget to Vantage and reforecast from monthly actuals. |

## Assess a codebase with the 77eggs connector

Connect to [77eggs MCP](https://77eggs.com/agents#mcp-setup), open the relevant projects in your coding agent and try this request.

> Use 77eggs’ repo-to-economics workflow to assess the cost of launching this app. Inspect authorized, nonsecret files locally. Explain what drives cost, what you can verify, and what is missing. Ask before saving anything.

The read-only `repo_to_economics` tool returns the workflow. It accepts an empty object and uses no model slot. Your agent needs local access or approved usage totals. Keep source files, secrets and raw logs out of 77eggs. Reconnect if your client has cached an older tool list.

## Optional local installation

The same files ship in `@77eggs/pricing-packs` starting with version 1.5.0. After installing the package, copy the desired folder from `node_modules/@77eggs/pricing-packs/skills/` or use an opt-in `npx skills sync` in a project with that dependency. Alternatively, install just this skill from GitHub with `npx skills add 77eggsdotcom/pricing-packs --skill repo-to-economics`. Installing the files does not sign you in or change your 77eggs account.

Copy the entire folder for each skill you want. The FinOps skill uses its sibling workflow guide. Add `https://77eggs.com/mcp` as a Streamable HTTP server, then sign in through the client's OAuth 2.1 flow and select the intended organization. [77eggs MCP setup](https://77eggs.com/agents#mcp-setup)

- **Claude Code.** Copy the skill folders into `.claude/skills/` in your project and invoke the skill by its slash command. To load Repo to Economics with its MCP server as a local plugin, copy its folder to a separate directory, copy `claude-plugin.json` to `.claude-plugin/plugin.json` inside that directory, and run `claude --plugin-dir /path/to/repo-to-economics` from your project. The manifest loads the root `./SKILL.md`. Select 77eggs in `/mcp` to sign in. [Claude Code plugin manifest](https://code.claude.com/docs/en/plugins/manifest-reference)
- **Codex CLI.** Copy the folders into `.agents/skills/` in your project. Run `codex mcp add 77eggs --url https://77eggs.com/mcp`, then `codex mcp login 77eggs`. Select a skill with `/skills` or use a name such as `$repo-to-economics` in a prompt. [Codex skills](https://learn.chatgpt.com/docs/build-skills)
- **Cursor.** Copy the folders into `.cursor/skills/`. To install the Repo to Economics project rule, copy `repo-to-economics/cursor-rule.mdc` to `.cursor/rules/repo-to-economics.mdc` and reference the rule in an economics task. Add the MCP URL in Cursor's MCP settings and connect. [Cursor MCP setup](https://cursor.com/docs/mcp)
- **Antigravity.** Copy the folders into `.agents/skills/` in your workspace. Add the 77eggs URL under MCP Servers and authorize it, then invoke a skill such as `/repo-to-economics`. [Antigravity skills](https://antigravity.google/docs/skills)

Call `workspace_whoami` after connecting to check the organizations available to your client. The FinOps guide describes the full MCP surface for exports.
