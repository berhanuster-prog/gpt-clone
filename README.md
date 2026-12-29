# ChatGPT Clone with Google Gemini

A chat app that looks and feels like ChatGPT. Type a question and Google Gemini
answers. The chat is saved in MySQL, so it is still there when you come back.

![Chat screen](docs/screenshot.jpg)

## Features

- AI answers from Google Gemini that take the earlier messages into account
- Saved chat history, separate for each browser
- Start a new chat at any time
- Answers formatted with headings, lists and code
- Clear messages when something goes wrong
- Works on phones and computers

## Built with

React, Vite, Node.js, Express, MySQL, Google Gemini API

![Architecture](docs/architecture.png)

## Run it on your computer

You need Node.js 22 or newer, a MySQL database, and a
[Gemini API key](https://aistudio.google.com/apikey).

1. Create an empty MySQL database. The app adds its own table.
2. Start the backend:

   ```bash
   cd backend
   npm install
   cp .env.example .env
   ```

   Fill in `.env`, then run:

   ```bash
   npm run dev
   ```

3. In a second terminal, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

Open `http://localhost:3000/health` to check the database and the Gemini key.

## Environment variables

| Name | What it is |
|---|---|
| `DB_HOST` | Database address, usually `127.0.0.1` |
| `DB_PORT` | Database port, usually `3306` |
| `DB_NAME` | Database name |
| `DB_USER` | Database username |
| `DB_PASSWORD` | Database password |
| `GEMINI_API_KEY` | Your Gemini API key |
| `GEMINI_MODEL` | Optional: which Gemini model to use |

Never put your `.env` file on GitHub.

## Put it online

The backend also serves the frontend, so one Node.js app is enough:

```bash
cd frontend
npm run build
cp -R dist ../backend/public
```

Then upload the `backend` folder without `node_modules` and `.env`, set the
environment variables at your host, and start `index.js`.

## Author

Berhanu Mamo

This is a practice project. It is not affiliated with OpenAI or Google.
