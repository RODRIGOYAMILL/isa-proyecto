import { useCallback } from 'react';
import { api } from '@/lib/api';

interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
  message_type?: string;
}

/**
 * Hook to persist and retrieve chat history from the backend (SQL Server)
 */
export const useChatHistory = (userNit: string) => {
  
  const saveMessage = useCallback(async (
    message: string,
    isBot: boolean,
    messageType: string = 'text'
  ) => {
    try {
      if (!userNit) return null;
      await api.chatSave({
        nit: userNit,
        role: isBot ? 'assistant' : 'user',
        content: message,
        message_type: messageType,
      });
      return true;
    } catch (err) {
      console.error('Error saving chat message');
      return null;
    }
  }, [userNit]);

  const loadChatHistory = useCallback(async (limit: number = 50) => {
    try {
      if (!userNit) return [];
      const data = await api.chatLoad({ nit: userNit, limit });
      return data || [];
    } catch (err) {
      console.error('Error loading chat history');
      return [];
    }
  }, [userNit]);

  const clearChatHistory = useCallback(async () => {
    try {
      if (!userNit) return false;
      await api.chatClear(userNit);
      return true;
    } catch (err) {
      console.error('Error clearing chat history');
      return false;
    }
  }, [userNit]);

  return {
    saveMessage,
    loadChatHistory,
    clearChatHistory,
  };
};
