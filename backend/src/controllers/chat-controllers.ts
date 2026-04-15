import { NextFunction, Request, Response } from "express";
import { configureOpenAI } from "../config/openai-config.js";
import { OpenAIApi, ChatCompletionRequestMessage } from "openai";
import {
  appendChats,
  deleteChatsByUserId,
  findChatsByUserId,
  findUserById,
} from "../repositories/user-repository.js";
import { ChatRole } from "../types/user.js";

export const generateChatCompletion = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { message } = req.body;
  try {
    const userId = Number(res.locals.jwtData.id);
    const user = await findUserById(userId);
    if (!user)
      return res
        .status(401)
        .json({ message: "User not registered OR Token malfunctioned" });

    const chats = user.chats.map(({ role, content }) => ({
      role,
      content,
    })) as ChatCompletionRequestMessage[];
    chats.push({ content: message, role: "user" });

    const config = configureOpenAI();
    const openai = new OpenAIApi(config);
    const chatResponse = await openai.createChatCompletion({
      model: "gpt-3.5-turbo",
      messages: chats,
    });

    const assistantMessage = chatResponse.data.choices[0].message;
    const assistantRole: ChatRole =
      assistantMessage.role === "user" ||
      assistantMessage.role === "system" ||
      assistantMessage.role === "assistant"
        ? assistantMessage.role
        : "assistant";
    const updatedChats = await appendChats(user.id, [
      { content: message, role: "user" },
      {
        content: assistantMessage.content || "",
        role: assistantRole,
      },
    ]);

    return res.status(200).json({ chats: updatedChats });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const sendChatsToUser = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = Number(res.locals.jwtData.id);
    const user = await findUserById(userId);
    if (!user) {
      return res.status(401).send("User not registered OR Token malfunctioned");
    }
    if (user.id.toString() !== res.locals.jwtData.id) {
      return res.status(401).send("Permissions didn't match");
    }

    const chats = await findChatsByUserId(user.id);
    return res.status(200).json({ message: "OK", chats });
  } catch (error) {
    console.log(error);
    return res.status(200).json({ message: "ERROR", cause: error.message });
  }
};

export const deleteChats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = Number(res.locals.jwtData.id);
    const user = await findUserById(userId);
    if (!user) {
      return res.status(401).send("User not registered OR Token malfunctioned");
    }
    if (user.id.toString() !== res.locals.jwtData.id) {
      return res.status(401).send("Permissions didn't match");
    }

    await deleteChatsByUserId(user.id);
    return res.status(200).json({ message: "OK" });
  } catch (error) {
    console.log(error);
    return res.status(200).json({ message: "ERROR", cause: error.message });
  }
};
