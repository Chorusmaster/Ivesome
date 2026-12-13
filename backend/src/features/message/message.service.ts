import { ApiError } from "../../types/error.types.js";
import {
  createMessage as createMessageDb,
  deleteMessage as deleteMessageDb,
  getMessageById,
  getMessageDetailsById,
  getMessagesByConversationId,
  updateMessage as updateMessageDb,
} from "./message.repository.js";
import { assertConversationMember } from "../conversation/conversation.authorization.js";
import { assertMessageAuthor } from "./message.authorization.js";
import { getConversationMemberIds } from "../conversation/conversation.repository.js";
import { createNotification } from "../notification/notification.service.js";
import { getUser } from "../user/user.service.js";
import { notifyConversationMembers } from "../../websocket/realtime-gateway.js";

export async function listMessages(conversationId: string, userId: string) {
  await assertConversationMember(conversationId, userId);
  return getMessagesByConversationId(conversationId);
}

export async function getMessage(messageId: string, userId: string) {
  const message = await getMessageById(messageId);

  if (!message) {
    throw new ApiError(404, "Message not found");
  }

  await assertConversationMember(message.conversationId, userId);
  return getMessageDetailsById(messageId);
}

export async function createMessage(
  conversationId: string,
  authorId: string,
  content: string,
  parentMessageId?: string,
) {
  await assertConversationMember(conversationId, authorId);

  if (parentMessageId) {
    const parent = await getMessageById(parentMessageId);
    if (!parent || parent.conversationId !== conversationId) {
      throw new ApiError(404, "Parent message not found");
    }
  }

  const createdMessage = await createMessageDb({
    conversationId,
    authorId,
    content,
    ...(parentMessageId !== undefined && { parentMessageId }),
  });
  const memberIds = await getConversationMemberIds(conversationId);
  notifyConversationMembers(
    memberIds,
    "conversation:message:new",
    createdMessage,
  );

  const user = await getUser(authorId);
  const authorName = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.login
      ? `User ${user.login}`
      : "Someone";
  const recipientIds = memberIds.filter((memberId) => memberId !== authorId);

  await Promise.all(recipientIds.map((recipientId) => createNotification(recipientId, {
    message: `${authorName} sent you a message`,
    referenceType: "CONVERSATION",
    referenceId: conversationId,
  })));

  return createdMessage;
}

export async function updateMessage(
  messageId: string,
  authorId: string,
  content: string,
) {
  const message = await getMessageById(messageId);
  assertMessageAuthor(message, authorId);
  const updatedMessage = await updateMessageDb(messageId, content);
  const memberIds = await getConversationMemberIds(updatedMessage.conversationId);
  notifyConversationMembers(
    memberIds,
    "conversation:message:updated",
    updatedMessage,
  );
  return updatedMessage;
}

export async function deleteMessage(messageId: string, authorId: string) {
  const message = await getMessageById(messageId);
  assertMessageAuthor(message, authorId);
  const deletedMessage = await deleteMessageDb(messageId);
  const memberIds = await getConversationMemberIds(deletedMessage.conversationId);
  notifyConversationMembers(
    memberIds,
    "conversation:message:deleted",
    { id: deletedMessage.id, conversationId: deletedMessage.conversationId },
  );
}
