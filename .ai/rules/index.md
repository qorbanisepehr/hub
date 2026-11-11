# Rule Index

Maps file globs to the rule files an agent must read before touching those
paths. Read every rule file whose globs cover the paths in scope, and also
grep the rules for relevant keywords before writing code.

| Glob(s) | Rule file(s) |
| --- | --- |
| `**` (everything) | `project-principles.md` |
