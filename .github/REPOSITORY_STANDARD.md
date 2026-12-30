# Repository workflow and access standard

Baseline for hmziqrs repositories. Pull-request CI runs automatically, while credentials and deploy/publish paths stay behind a default-branch environment boundary.

## Trust boundaries

- Fork pull requests are untrusted. On a public repository, `pull_request` workflows run with a read-only token and no repository or environment secrets. Returning contributors run automatically; first-time contributors require one maintainer approval once. This is the most permissive setting GitHub offers for public repositories.
- Same-repository branches are trusted because only collaborators with write access can push them. Agents and external contributors open pull requests from forks, never from branches in the upstream repository.
- Never use `pull_request_target` or check out untrusted pull-request code in a job with secrets.
- `push` to the default branch, `schedule` and `workflow_dispatch` are privileged triggers. Only jobs on those triggers may reach deployment or publishing credentials.

## Repository settings

| Setting                | Value                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| Merge methods          | Merge commit enabled; squash and rebase disabled                                                     |
| Default workflow token | Read-only; allow Actions to approve pull requests: off                                               |
| Fork pull requests     | Require approval for first-time contributors                                                         |
| Allowed actions        | Selected: GitHub-owned actions plus explicit third-party allowlist; verified marketplace off         |
| Environments           | `github-pages`, `cloudflare`, `npm` with custom branch policies allowing only the default branch     |
| Default-branch ruleset | Block deletion and non-fast-forward, require `lint` and `types` checks, admin bypass for emergencies |
| Credentials            | Deploy and publish secrets stored as environment secrets, never repository secrets                   |

For private repositories, set fork pull-request workflows to run, but disable sending write tokens, secrets and variables, and enable approval for fork pull-request workflows.

## Workflow rules

- Declare minimal top-level permissions (`contents: read` plus `actions: read` when the workflow reads Actions data). Grant write scopes only on the specific privileged job.
- Never interpolate event fields directly into `run:`. Pass them through `env:` so pull-request text cannot become shell syntax.
- Deploy and publish jobs declare the matching environment, guard on the default branch, share a concurrency group and run only on privileged triggers. The environment branch policy is the backstop if the YAML guard regresses.
- Never deploy an artifact produced by a fork pull request. Reuse an artifact only when its workflow run is a successful `pull_request` run from the same repository (`.workflow_run.repository_id == .head_repository_id`) and matches the current tree. Verify the deployed commit is still the tip of the default branch.
- Publish jobs use `workflow_dispatch` (plus optional maintainer-owned tag triggers), reject non-default refs before real releases and declare the `npm` environment. Configure the same environment name in npm trusted publishing.
- Add third-party actions to the allowlist only when necessary. Prefer full commit SHA pins for third-party actions; enable `sha_pinning_required` once every workflow is pinned.

## README

Order the root README for someone who has not seen the project:

1. Logo for dark and light (`<picture>`), the name as the only `h1`, then badges for CI, release, website and license. Every badge links to what it reports.
2. One paragraph that says what the project is and who it is for, with its limits (platform, beta, paid license).
3. A picture of the real product when it has a screen.
4. Quick start with commands that work as pasted.
5. License in one sentence with a link to `LICENSE`.
6. Contributor notes (setup, checks, release) last, inside `<details>`.

Workflow file names in badges and links must match the files in `.github/workflows/`.

## Applying to another repository

```sh
OWNER=hmziqrs
REPO=my-project
DEFAULT_BRANCH=master

gh api -X PATCH "repos/$OWNER/$REPO" --input - <<'EOF'
{"allow_merge_commit":true,"allow_squash_merge":false,"allow_rebase_merge":false}
EOF

gh api -X PUT "repos/$OWNER/$REPO/actions/permissions" --input - <<'EOF'
{"enabled":true,"allowed_actions":"selected","sha_pinning_required":false}
EOF

gh api -X PUT "repos/$OWNER/$REPO/actions/permissions/selected-actions" --input - <<'EOF'
{"github_owned_allowed":true,"verified_allowed":false,"patterns_allowed":["oven-sh/setup-bun@*"]}
EOF

gh api -X PUT "repos/$OWNER/$REPO/actions/permissions/workflow" --input - <<'EOF'
{"default_workflow_permissions":"read","can_approve_pull_request_reviews":false}
EOF

gh api -X PUT "repos/$OWNER/$REPO/actions/permissions/fork-pr-contributor-approval" --input - <<'EOF'
{"approval_policy":"first_time_contributors"}
EOF

for env in github-pages cloudflare npm; do
  gh api -X PUT "repos/$OWNER/$REPO/environments/$env" --input - >/dev/null <<'EOF'
{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}
EOF
  gh api -X POST "repos/$OWNER/$REPO/environments/$env/deployment-branch-policies" --input - >/dev/null <<EOF
{"name":"$DEFAULT_BRANCH","type":"branch"}
EOF
done
```

Migrate existing repository secrets into the matching environment (`gh secret set NAME --env ENV`) and delete the repository-level copies before treating the boundary as complete.
