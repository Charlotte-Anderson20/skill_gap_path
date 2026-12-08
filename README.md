# Skill Gap Pathfinder

An AI-assisted learning roadmap builder built with Next.js, TypeScript, Tailwind CSS and React Flow. AI roadmap generation uses Google's Gemini Interactions API with `gemini-3.5-flash-lite`.

## Features
- Choose a target role and enter your current skills.
- Generate a connected learning map with current strengths, skill gaps and project milestones.
- Edit skill chips, mark roadmap milestones complete and inspect roadmap nodes.
- Gemini Interactions API integration through a server-side Next.js API route.
- Sample roadmap fallback when no API key is configured.
- Responsive light-theme dashboard with visible `Powered by Codyza.` branding.

## Run locally
1. Install Node.js 18.17+.
2. Extract this ZIP and open the project folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env.local` and add your Google AI Studio API key:
   ```env
   GEMINI_API_KEY=your_google_ai_studio_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
5. Get an API key at https://aistudio.google.com/apikey.
6. Run `npm run dev` and open http://localhost:3000.

Without an API key, the app uses sample roadmap data. The API key is read only by the server-side route and is never exposed in browser code.

## Gemini integration
The `/api/roadmap` route calls:
`POST https://generativelanguage.googleapis.com/v1beta/interactions`

It sends the model ID `gemini-3.5-flash-lite`, your roadmap prompt, and `store: false`. The route reads the generated text from the Interaction's `model_output` step and validates the returned roadmap before sending it to the UI.

The Interactions API request uses the model ID without the legacy `models/` prefix. No extra AI SDK dependency is required; the integration uses server-side `fetch`.

## Build
`npm run build` then `npm start`.

## Usage and pricing note
Gemini API free-tier eligibility, model availability, quotas and rate limits depend on Google's current terms and your project. Check Google AI Studio for your current limits. `store: false` requests stateless processing; it does not change the provider's own service logging or safety policies.

Recommendations are learning guidance, not guarantees of employment. Validate suggested skills against current job descriptions and your own goals.
