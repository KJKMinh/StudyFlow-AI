# StudyFlow

A React/Vite prototype for learning and experimenting with AI workflows.

## Local development

Run `npm ci`, then `npm run dev`. Run `npm run lint` and `npm run build` to verify changes.

## Security and feature status

The current login and account screens are browser-only mock behavior. They do not authenticate users or protect private data. The AI account/status screen uses demo information; live provider status and AI calls require a server-side integration. Do not place API keys in Vite client environment variables or use this prototype with private user data. See [SECURITY.md](SECURITY.md).

Other documentation under `docs/` describes the prototype and may include historical design notes.
