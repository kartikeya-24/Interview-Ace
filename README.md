# InterviewAce: AI-Powered Interview Practice

This is a Next.js application built in Firebase Studio that helps students prepare for job interviews using generative AI.

## Features

- **Realistic AI Interviews:** Choose between general interviews for a specific role/industry or a deep dive on a project from your resume.
- **Multiple Personas:** Practice with different interviewer styles, such as 'Friendly' or 'Strict & Technical'.
- **Instant Feedback:** Get immediate, detailed feedback on your answers, scored on clarity, relevance, and impact.
- **Ideal Answer Generation:** See how an expert might answer a question to learn best practices.
- **Speech-to-Text:** Record your answers using your microphone for a more realistic practice experience.

## Running Locally

To get this project up and running on your local machine, follow these steps.

### 1. Install Dependencies

First, install the necessary Node.js packages using npm:

```bash
npm install
```

### 2. Set Up Environment Variables

The application requires a Gemini API key to power its AI features.

1.  Create a new file in the root of your project named `.env`.
2.  Add your Gemini API key to the `.env` file like this:

    ```
    GEMINI_API_KEY=YOUR_API_KEY_HERE
    ```

    You can get a free API key from [Google AI Studio](https://aistudio.google.com/app/apikey).

### 3. Run the Development Server

Once your dependencies are installed and your environment variable is set, you can start the local development server:

```bash
npm run dev
```

The application will be available at `http://localhost:9002`.
