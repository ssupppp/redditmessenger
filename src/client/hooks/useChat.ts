import { useState, useEffect, useCallback } from 'react';
import type {
  Message,
  CharacterProfile,
  InitResponse,
  SendResponse,
} from '../../shared/types';
import { CHARACTER, MAX_MESSAGES } from '../../shared/types';

interface ChatState {
  loading: boolean;
  error: string | null;
  character: CharacterProfile;
  messages: Message[];
  messagesLeft: number;
  sending: boolean;
  status: 'active' | 'won' | 'lost';
  score: number | null;
  rizzTier: string | null;
  gameOver: boolean;
}

export function useChat() {
  const [state, setState] = useState<ChatState>({
    loading: true,
    error: null,
    character: CHARACTER,
    messages: [],
    messagesLeft: MAX_MESSAGES,
    sending: false,
    status: 'active',
    score: null,
    rizzTier: null,
    gameOver: false,
  });

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch('/api/init');
        if (!res.ok) throw new Error(`Init failed: ${res.status}`);
        const data = (await res.json()) as InitResponse;

        if (data.gameState) {
          // Resuming existing game
          setState((prev) => ({
            ...prev,
            loading: false,
            character: data.character,
            messages: data.gameState!.messages,
            messagesLeft: data.gameState!.messagesLeft,
            status: data.gameState!.status,
            score: data.gameState!.score,
            rizzTier: data.gameState!.rizzTier,
            gameOver: data.gameState!.status !== 'active',
          }));
        } else {
          // New game - show opening message
          const opening: Message = {
            id: 'opening',
            role: 'character',
            text: data.character.openingMessage,
            timestamp: Date.now(),
          };
          setState((prev) => ({
            ...prev,
            loading: false,
            character: data.character,
            messages: [opening],
          }));
        }
      } catch (err) {
        setState((prev) => ({
          ...prev,
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to load',
        }));
      }
    };

    void init();
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      if (state.sending || state.gameOver || text.trim().length === 0) return;

      setState((prev) => ({ ...prev, sending: true }));

      try {
        const res = await fetch('/api/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text }),
        });

        if (!res.ok) {
          const err = (await res.json()) as { message?: string };
          throw new Error(err.message ?? 'Send failed');
        }

        const data = (await res.json()) as SendResponse;

        setState((prev) => ({
          ...prev,
          sending: false,
          messages: [...prev.messages, data.userMessage, data.characterReply],
          messagesLeft: data.messagesLeft,
          status: data.status,
          score: data.score,
          rizzTier: data.rizzTier,
          gameOver: data.status !== 'active',
        }));
      } catch (err) {
        setState((prev) => ({
          ...prev,
          sending: false,
          error: err instanceof Error ? err.message : 'Send failed',
        }));
      }
    },
    [state.sending, state.gameOver]
  );

  return {
    ...state,
    sendMessage,
  };
}
