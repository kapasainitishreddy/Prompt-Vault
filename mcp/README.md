# Prompt-Vault MCP server (read-only)

Expose Prompt-Vault's 32 mobile UX patterns, 20 connected app journeys and 32 website sections to compatible coding agents through **Model Context Protocol v2**. Uses the official SDK packages, with no model credentials or paid API.

## Install and run

From the repository root:

    cd mcp
    npm ci --ignore-scripts
    npm run check
    npm test
    npm start

Node 20.19+ required. The server communicates by stdio, so stdout contains MCP protocol messages only.

## Configure a local MCP host

Most MCP hosts accept an entry like:

    {
      "mcpServers": {
        "prompt-vault": {
          "command": "node",
          "args": ["/absolute/path/to/Prompt-Vault/mcp/server.mjs"]
        }
      }
    }

Replace /absolute/path/to/Prompt-Vault with your actual clone path. A host may use a different configuration format; follow its current instructions. Dependencies must be installed within mcp first.

## Local plugin package

The existing server can also be installed as a local agent plugin. Build a detached package from the existing original catalog:

    cd mcp
    npm ci --ignore-scripts
    npm test
    npm run pack:plugin

The command creates the ignored directory `.qa-artifacts/prompt-vault/` at the repository root. It refuses to overwrite an earlier build; move that prior directory elsewhere before rebuilding. The package contains the canonical Agent Plugins 1.0 manifest, a Codex compatibility manifest, the existing server, a workflow skill, MIT license and only the three original data catalogs and two original prompt collections used by its tools. It does not redistribute linked external assets, models or videos.

Install the locked runtime dependencies inside the generated package's `mcp/` subdirectory before configuring a local host:

    cd ../.qa-artifacts/prompt-vault/mcp
    npm ci --ignore-scripts
    npm start

For local hosts use the package's portable `mcp.json` (or its Codex compatibility overlay) or configure the actual absolute server path with the example above. The runtime executable is an ordinary Node process, not a hosted service. This source package has not been installed into the account or tested in the Codex UI. A local stdio command is not a ChatGPT web/mobile hosted MCP connection. Do not upload this as a remote ChatGPT app without a supported verified remote MCP endpoint, appropriate authorization, privacy/reviewer materials and review.

## Available tools

- search_app_patterns — find among the 32 flow specs
- get_app_pattern — get rationale and optional source prompt
- list_app_journeys — all 20 app categories and ordered screens
- get_app_journey — full linked screen journey
- compose_app_brief — deterministic build brief based on a selected journey
- search_website_sections — find among 32 website sections
- get_website_section — retrieve a website pattern, optionally with full prompt

Every tool is read-only and requires no API keys. compose_app_brief is a template composer, **not** an LLM inference endpoint. The server does not expose payment, account management, deployment, cloud storage or write actions.

## Validation boundary

Run the included stdio protocol tests after installing the SDK. They cover discovery, read-only annotations, all seven tool routes, invalid input, path traversal attempts, deterministic brief output and recovery after rejected calls. This is local execution evidence, not an automated protocol conformance certificate or a hosted public MCP URL. The website and Native Kit are independent; do not confuse website browser previews with actual Expo builds.

Protocol and official SDK: https://ts.sdk.modelcontextprotocol.io/v2/
