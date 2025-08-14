# Project Structure

## Root Level Organization

```
├── index.ts           # Main application entry point
├── package.json       # Project configuration and dependencies
├── .env              # Environment variables (API keys)
├── pnpm-lock.yaml    # Package manager lockfile
└── .kiro/            # Kiro AI assistant configuration
    └── steering/     # AI assistant guidance documents
```

## Code Organization Patterns

### Single Entry Point

- All application logic currently resides in `index.ts`
- Monolithic structure suitable for this demo/prototype scale

### Tool Definition Pattern

- Tools are defined inline within the `streamText` configuration
- Each tool includes:
  - Description for AI understanding
  - Zod schema for input validation
  - Async execute function for implementation

### Message Handling

- Uses `ModelMessage[]` array to maintain conversation history
- Follows standard user/assistant role pattern
- Streaming responses with real-time output

## Conventions

- Use TypeScript for all source files
- Import statements use ES module syntax
- Async/await pattern for all asynchronous operations
- Environment variables loaded via dotenv at startup
- Console-based user interaction using readline
