# Prompt-Vault local plugin validation — 2026-12-29

Baseline: main commit 584a74bf7eea015513dd2d9799367364400ff362. The original catalog and public MIT license are unchanged.

## Executed

- Node v24.24.0, npm 11.21.3; locked official MCP SDK 2.6.0 and Zod 4.6.7.
- Dependency installation with lifecycle scripts disabled; generated package installed again using npm ci offline.
- Syntax check on server.mjs: PASS.
- Source protocol test: 2/2 Node test groups passed.
- Generated package protocol test: 2/2 Node test groups passed with a separate locked dependency installation.
- Actual stdio initialization and tool discovery; all seven tools advertise read-only/non-destructive metadata; retrieve and validate all 32 mobile prompts, 32 website prompts, 20 mobile journeys; verify all 20 canonical guide files exist; deterministic repeat brief, correctly filtered counts, empty search, ten negative inputs and successful subsequent read.
- No model call, hosted server, provider credentials, real user data, payment, deployment or account installation.
- Local manifest shape and matching compatibility metadata checked by test. Actual Codex UI discovery and public ChatGPT hosting/review not verified.

The pre-existing Python regression suite ran 126 tests in both the working tree and a clean archive of the baseline. Both had 119 passes and the same seven failures:

- test_concept_field_guide: test_citations_all_exist_and_have_scope_limitations
- test_guided_atlas: test_full_canonical_prompts_and_browser_mirrors_exist
- test_mg_film_styles: test_usable_without_javascript_and_under_reduced_motion
- test_reference_gallery: test_new_page_and_prompts_link_from_other_site_pages
- test_repo_integrity: test_internal_markdown_links_resolve
- test_signature_gallery: test_accessibility_and_no_misleading_native_claims
- test_tour_and_faq: test_twenty_three_plain_english_questions

These are unchanged baseline website/catalog issues; they are not evidence of a new MCP regression and are not repaired in this bounded checkpoint.

## Reproduce

In the source mcp directory, install the pinned dependencies with npm ci --ignore-scripts, then run npm test and npm run pack:plugin. In the generated package's mcp directory run npm ci --ignore-scripts. From the source mcp directory run:

    PROMPT_VAULT_TEST_SERVER=../.qa-artifacts/prompt-vault/mcp/server.mjs node --test server.test.mjs

Use the host's supported local plugin installation when authorized. A stdio manifest and local test results do not confer ChatGPT web/mobile availability or directory approval.
