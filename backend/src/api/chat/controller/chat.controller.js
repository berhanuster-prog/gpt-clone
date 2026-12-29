import {
  createConversationService,
  getConversationService,
} from "../service/chat.service.js";

export async function createConversationController(req, res) {
  const { question, chatId } = req.body ?? {};
  const response = await createConversationService(question, chatId);
  res.status(201).json({
    success: true,
    data: response,
  });
}

export async function getConversationController(req, res) {
  const response = await getConversationService(req.get("X-Chat-Id"));
  res.status(200).json({
    success: true,
    data: response,
  });
}
