import db from "../../../../db/db.config.js"; // Imports the database connection configuration
import { GoogleGenAI } from "@google/genai"; // Imports the official Google GenAI SDK

// Sets the Gemini model name from environment variables, defaulting to 'gemini-3.5-flash-lite'
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const HISTORY_FOR_GEMINI = 10; // Earlier messages sent along with a question
const HISTORY_FOR_PAGE = 100; // Messages shown when the page opens
const MAX_QUESTION_LENGTH = 4000;

// An error whose message is safe to show to visitors
const publicError = (status, message, cause) =>
  Object.assign(new Error(message, { cause }), { status, isPublic: true });

// Created on first use, so a missing key does not stop the whole site
let geminiClient = null;
const getGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw publicError(503, "The AI assistant is not set up yet.");
  }
  geminiClient ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return geminiClient;
};

const checkChatId = (chatId) => {
  if (typeof chatId !== "string" || !/^[0-9a-f-]{36}$/i.test(chatId)) {
    throw publicError(400, "The chat id is missing. Please reload the page.");
  }
  return chatId;
};

const getRecentConversationRows = async (chatId, limit) => {
  const [rows] = await db.query(
    "SELECT id, role, content, created_at FROM conversations WHERE chat_id = ? ORDER BY id DESC LIMIT ?",
    [chatId, limit],
  );

  // Reverses the array so older messages appear first in chronological order
  return rows.reverse();
};

const generateAssistantAnswer = async ({ historyRows, question }) => {
  // Gemini expects the history to start with a user message
  const firstUser = historyRows.findIndex((row) => row.role === "user");
  const history = firstUser === -1 ? [] : historyRows.slice(firstUser);

  // Format history for Gemini startChat format (mapping 'assistant' to 'model')
  const formattedHistory = history.map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.content }],
  }));

  // Create a chat session with the previous history
  const chat = getGeminiClient().chats.create({
    model: GEMINI_MODEL,
    config: {
      maxOutputTokens: 2048,
    },
    history: formattedHistory,
  });

  let result;
  try {
    // Send the new user question to the model
    result = await chat.sendMessage({ message: question });
  } catch (error) {
    console.error("Gemini error:", error.message);
    throw error.status === 429
      ? publicError(429, "The AI assistant is busy. Please try again in a minute.")
      : publicError(502, "The AI assistant could not answer. Please try again later.");
  }

  if (!result.text) {
    throw publicError(502, "The AI assistant gave no answer. Please try asking another way.");
  }

  return {
    text: result.text,
    totalTokens: result.usageMetadata?.totalTokenCount ?? 0,
  };
};

const getMessageById = async (messageId) => {
  const [rows] = await db.execute(
    "SELECT id, role, content, token_count, created_at FROM conversations WHERE id = ? LIMIT 1",
    [messageId],
  );

  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    role: rows[0].role,
    content: rows[0].content,
    tokenCount: Number(rows[0].token_count || 0),
    createdAt: rows[0].created_at,
  };
};

const saveMessage = async (chatId, role, content, tokenCount = 0) => {
  const [result] = await db.execute(
    "INSERT INTO conversations (chat_id, role, content, token_count) VALUES (?, ?, ?, ?)",
    [chatId, role, content, tokenCount],
  );
  return getMessageById(result.insertId);
};

export async function createConversationService(question, rawChatId) {
  // Validate that the question is not empty or just whitespace
  if (typeof question !== "string" || !question.trim()) {
    throw publicError(400, "Question is required!");
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    throw publicError(400, `Please keep the question under ${MAX_QUESTION_LENGTH} characters.`);
  }
  const chatId = checkChatId(rawChatId);

  const historyRows = await getRecentConversationRows(chatId, HISTORY_FOR_GEMINI);
  const { text, totalTokens } = await generateAssistantAnswer({ historyRows, question });

  // Saved together after the answer arrives, so no question is stored without its answer
  const userConversation = await saveMessage(chatId, "user", question);
  const assistantConversation = await saveMessage(chatId, "assistant", text, totalTokens);
  return { userConversation, assistantConversation };
}

export async function getConversationService(rawChatId) {
  return getRecentConversationRows(checkChatId(rawChatId), HISTORY_FOR_PAGE);
}
