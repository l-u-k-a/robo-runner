---
name: tag-manager
description: Inspects current version in the package.json, parses it and suggests next version, also accepts users input. Sets the version to the one agreed, creates annotated tag an pushes.
---

# Repository tag manager
When called upon, take the package.json, extract the version field. Parse it in a standard semver format. Make suggestion in semver format for the next version, examples:
current | suggested
1.0.0 | 1.0.1
1.0.0-beta.1.0 | 1.0.0-beta.2.0
2.0.0-rc.3.0 | 2.0.0-rc.4.0

User should be able to accept your suggestion or type new one manually. If provided by user, validate it again, make sure it does not downgrade and is in valid stadard semver format.

After agreeing on the version itself, apply the change to the package.json > version field, ask user confirmation to proceed, create annotated tag with message "Tech: version bump to x.x.x" and push. If error occurs, notify and put a human readable response. If passwords are required, let user input.