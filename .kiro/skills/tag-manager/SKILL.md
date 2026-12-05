---
name: tag-manager
description: Inspects current version in the package.json, parses it and suggests next version, also accepts users input. Sets the version to the one agreed, creates annotated tag an pushes.
---

# Repository tag manager

## Preflight

1. Ensure working tree is clean (git status) and highglight to user the current branch name
2. Determine the next version by checking git tag --sort=-v:refname | head -1 and asking the user what kind of bump (major/minor/patch) if not specified.
3. Make suggestion in semver format for the next version, examples:

| Current          |     | Suggested        |
| :--------------- | :-: | :--------------- |
| `1.0.0`          | --> | `1.0.1`          |
| `1.0.0-beta.1.0` | --> | `1.0.0-beta.2.0` |
| `2.0.0-rc.3.0`   | --> | `2.0.0-rc.4.0`   |

4. Ask user if suggested version is fine or accept user's input
5. Next version should follow valid SemVer format and not be less that current.
6. Update package.json with that version
7. Created annotated tag of that version with message in a format: "Tech: version bump to vx.x.x
8. Push and report any errors that may occur in human readable format
