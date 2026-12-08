---
name: mr-description
description: >-
  Writes the title and body of a Tabler Icons pull request in simple English
  from the current branch versus `main`. Use it for every PR description in
  this repo: when asked for one, and on your own before `gh pr create` or
  `gh pr edit`.
metadata:
  internal: true
---

# MR / PR description from branch

Produce a **short title** and a **markdown body**, each in its own fenced `markdown` block, ready to paste into GitHub. Ground everything in **actual git output** from this repo, not guesses. Same shape as the `mr-description` skill in `tabler/tabler`.

## 1. Gather facts

From the repository root, against `origin/main` (or the base of an existing PR, `gh pr view --json baseRefName`):

- `git log origin/main...HEAD --oneline`
- `git diff origin/main...HEAD --stat`
- `git diff origin/main...HEAD`; when it is very large, use `--stat` plus `git diff origin/main...HEAD -- <paths>` for the touched areas
- uncommitted work: `git status -sb`

Use this to infer **intent**, **what changes for users of the icons or packages**, and **risk**, not only file names.

**Existing PR.** If a PR exists for this branch (`gh pr view --json title,body,number,url`), read its title and body first. Carry every issue reference it contains (`Closes #N`, `Fixes #N`, `Resolves #N`, a plain `#N`) into the new body, under **Notes**. The old body is often the only place that link is recorded.

**Changeset.** Follow `.agents/rules/main.mdc`: a change to `packages/` or to an existing icon has a changeset in `.changeset/` (written with the `generate-changeset` skill); new icons have none. Note which applies.

## 2. Title

- One line, **imperative mood**, **≤ 72 characters** when possible.
- Name the **outcome**, not the activity: `Add 14 outline icons`, not `Update icons`.
- Sentence case, no prefix, no trailing period.
- Wrap code-level identifiers (icon names, packages, exports, props, files) in backticks.

```markdown
Add `brand-grok` icon
```

## 3. Body

Use this structure. Omit **Notes** when nothing applies. Do not add a `## Test plan` section; **How to review** covers it.

```markdown
## Summary

- …

## How to review

- …

## Notes

- …
```

**Summary:** 1–4 bullets tying the change to its effect for people who use the icons or packages, or for contributors. For icons, name them and their category (`building-garage` in Buildings); past ~6 icons, give the count and the categories. Say why the change is needed when the diff does not make it obvious.

**How to review:** concrete steps tied to the diff: which files to read first, which command to run and what it should print, what to look at. Take script names from `package.json`:

- icons: `pnpm run validate`, and the icon files to open next to an existing icon they should match.
- packages: the package's tests (`pnpm turbo run test --filter=<package>`), and `pnpm run test:contract` when an `exports` map or the package recipe changes.
- anything else: the file or output that shows the change works.

When you ran a command on this branch, give its result in one line ("`pnpm run validate` passes"). Say plainly what you did not check.

**Notes:** only what the diff or commits support: the changeset (package and bump, or "no changeset: new icons get one at release"), anything that cannot be undone after release (a published package name, an `exports` entry, an icon name, which then needs an alias to rename), consumer impact, and issue references carried over from an existing PR.

## 4. Language (simple English)

Write the title and the full body in **simple English**, even if the user asked in another language.

- Short sentences. Common words. One idea per sentence when possible.
- No buzzwords or filler. Use technical terms only when they appear in the code or are needed to name a behavior.
- Bullets should be easy to scan; avoid nested lists unless necessary.

## 5. After output

Show the title and body to the user. When the PR already has a body, also say what the new one drops from the old one. Offer to run `gh pr create` or `gh pr edit`; run it only after the user approves.

## Guardrails

- Link package docs to the README in this repo (`packages/icons-<name>/README.md`), not to pages on tabler.io.
- Keep `tabler.io/api/icons/downloads` out of the body: the endpoint is private.
- End the body with its last section: no attribution or "generated with" lines.
- Push from a branch named for the change. Rename a branch with `claude` in its name before the first push (`git branch -m <name>`); renaming after the PR exists closes it.
