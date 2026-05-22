#json-swiftui-render

**AI-Powered Generative SwiftUI Renderer** — Built with Bun, Fastify & xAI (Grok)
A modern backend service that brings **Generative UI** to native **SwiftUI**.  
Describe your interface in natural language → AI (Grok) generates a constrained JSON spec → Render as beautiful, type-safe native SwiftUI views.

Built on top of the excellent [@json-render/core](https://github.com/vercel-labs/json-render) framework from Vercel Labs.

---

## Features

-  **Prompt → Native SwiftUI** — Turn plain English into production-ready SwiftUI interfaces
-  **xAI Integration** — Powered by Grok via Vercel AI SDK

---

##  Project Structure
```src/
├── app.ts                 # Fastify app setup + autoload
├── main.ts                # Server entry point
├── plugins/
│   ├── app/               # App-specific plugins
│   └── external/          # External plugins (env, etc.)
├── routes/
│   └── api/
│       ├── autohooks.ts
│       └── swiftui/       # SwiftUI-specific routes
│           └── index.ts
└── schemas/
└── userInputSchema.ts # Zod/TypeBox validation schemas
```
## Quick Start

```bash
# Clone the repo
git clone https://github.com/benwu030/json-swiftui-render.git
cd json-swiftui-render

# Install dependencies
bun install

# Start development server (with hot reload)
bun dev
