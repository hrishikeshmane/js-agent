# Job Application Agent

An AI-powered job application automation tool that uses browser automation to fill out job applications on Workday and other platforms.

## Features

- 🤖 AI-powered form analysis and completion
- 🌐 Browser automation with Stagehand
- 📝 Intelligent field mapping from user profile
- 📸 Screenshot capture for debugging
- 🔄 Support for multiple AI providers (OpenAI, Anthropic, Google)
- 📋 Comprehensive error handling and reporting

## Setup

1. **Install dependencies:**

   ```bash
   pnpm install
   ```

2. **Configure environment variables:**
   Add at least one API key to your `.env` file:

   ```env
   OPENAI_API_KEY=your_openai_key_here
   ANTHROPIC_API_KEY=your_anthropic_key_here
   GOOGLE_API_KEY=your_google_key_here
   ```

3. **Prepare documents:**

   - Place your resume at `./documents/resume.pdf`
   - Optionally add a cover letter at `./documents/cover-letter.pdf`

4. **Update user profile:**
   Edit the `userProfile` object in `index.ts` with your actual information.

## Usage

Run the application:

```bash
pnpm start
```

## Configuration

### User Profile

Update the `userProfile` object in `index.ts` with your information:

- Personal details (name, email, phone, address)
- Work experience
- Education
- Skills
- Application preferences

### Job Details

Update the `jobDetails` object with the target job information:

- Job URL (must be a Workday job posting)
- Company and position details
- Requirements and salary range

### Model Provider

The application automatically selects the AI provider based on available API keys:

1. OpenAI (if `OPENAI_API_KEY` is set)
2. Anthropic (if `ANTHROPIC_API_KEY` is set)
3. Google (if `GOOGLE_API_KEY` is set)

## Browser Automation

The application uses Stagehand for browser automation. By default:

- Runs in non-headless mode (you can see the browser)
- Uses Browserbase environment
- Takes screenshots for debugging

For production use, set `headless: true` in the JobApplicationAgent constructor.

## File Structure

```
├── index.ts              # Main application entry point
├── job-agent.ts          # Core job application logic
├── types/                # TypeScript type definitions
│   ├── ApplicationResult.ts
│   ├── Errors.ts
│   ├── JobDetails.ts
│   └── enums.ts
├── documents/            # Resume and cover letter storage
├── package.json          # Dependencies and scripts
└── .env                  # Environment variables
```

## Important Notes

⚠️ **Testing Mode**: The application is configured for testing and will NOT actually submit applications by default. The final submit step is commented out in the code.

⚠️ **Legal Compliance**: Ensure you comply with the terms of service of job platforms and applicable laws when using automation tools.

⚠️ **Rate Limiting**: Be mindful of API rate limits and add appropriate delays between applications.

## Troubleshooting

1. **Browser issues**: Make sure you have Chrome/Chromium installed
2. **API errors**: Verify your API keys are correct and have sufficient credits
3. **Form detection**: Some job sites may have anti-automation measures
4. **File uploads**: Ensure resume files exist at the specified paths

## Development

To extend the application:

1. Add new form field types in the schema
2. Implement custom screening question handlers
3. Add support for additional job platforms
4. Enhance error recovery mechanisms

## License

MIT License - see LICENSE file for details.
