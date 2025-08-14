# Technology Stack

## Runtime & Language

- **Node.js** with **TypeScript**
- ES modules and modern Node.js APIs

## Core Dependencies

- **AI SDK** (`ai`) - Core AI functionality and streaming
- **@ai-sdk/openai** - OpenAI provider integration
- **@ai-sdk/react** - React components (currently unused)
- **Zod** - Schema validation for tool inputs
- **dotenv** - Environment variable management

## Development Tools

- **TypeScript** - Type safety and modern JavaScript features
- **tsx** - TypeScript execution for development
- **@types/node** - Node.js type definitions

## Package Management

- Uses both **npm** (package-lock.json) and **pnpm** (pnpm-lock.yaml)
- Prefer pnpm for consistency with existing lockfile

## Common Commands

```bash
# Run the application
npx tsx index.ts

# Install dependencies
pnpm install

# Type checking
npx tsc --noEmit
```

## Environment Configuration

- Requires `OPENAI_API_KEY` in `.env` file
- Uses dotenv for automatic environment loading
