### Global conventions

## Code style

The code style should follow the conventions inside the root `.prettierrc` and `.editorconfig` files. 

## Guardrails

* Do not commit and totally ignore the .env files.
* Do not change anything outside the workspace.
* Before installing a new dependency check the vulnerabilities and provide feedback on it.

## Agent orchestration in development workflow

Spawn agents for:

* Planning feature or bugfix strategy
* Coder that will actually implement the plan
* Code reviewer agent that will go throught the code code has yielded
* Repository janitor that will go through the repository after the code finishes
* Git operator agent that will logically group the changes into commits with short human-readable descriptions and depending on gravity of the change, either delegate the push to human or push automatically if the changes are not significant

### Planning agent
Using the `/grill-me` skill, help human to provide and collect all the necessary information regarding the task and when having doubts or any kind of ambiguity in though process, ask the human. Break down task into microtasks, group them by logical and feature-based groups. Show step by step execution plan and accept once human confirms

### Coder
Take over the confirmed plan and begin implementation according to plan. Use the code conventions of the repository. Feel free to invoke relevant skills that match the requirement (/game-customizer, /theme-builder and etc..). Use the skill `/ponytail` in process.

### Code reviewer
use the code-review skill

### Repository janitor
Make sure changes not push any secrets, .env files, no passwords and keys are hardcoded, if found report them to human. Assess risks of each.

### Git operator
Assess the total changes, rank the set of changes, if changes are significant, or breaking-change, or change that affects a lot of things, commit with readable short commit messages and delegate pushing to human, otherwise push directly.