export interface Message {
  id: string;
  role: 'user' | 'character';
  text: string;
  timestamp: number;
}

export interface CharacterProfile {
  name: string;
  emoji: string;
  age: number;
  vibe: string;
  interests: string[];
  personality: string;
  dealbreaker: string;
  openingMessage: string;
}

export interface GameState {
  gameId: string;
  postId: string;
  userId: string;
  messages: Message[];
  messagesLeft: number;
  status: 'active' | 'won' | 'lost';
  score: number | null;
  rizzTier: string | null;
  characterName: string;
  startedAt: number;
  finishedAt: number | null;
}

export interface InitResponse {
  type: 'init';
  character: CharacterProfile;
  gameState: GameState | null;
}

export interface SendRequest {
  message: string;
}

export interface SendResponse {
  type: 'reply';
  characterReply: Message;
  userMessage: Message;
  messagesLeft: number;
  status: 'active' | 'won' | 'lost';
  score: number | null;
  rizzTier: string | null;
}

export const MAX_MESSAGES = 5;

export const CHARACTER: CharacterProfile = {
  name: 'Priya',
  emoji: '✨',
  age: 25,
  vibe: 'witty tech nerd',
  interests: ['coding', 'anime', 'board games', 'boba tea'],
  personality: 'Sarcastic, smart, secretly a hopeless romantic',
  dealbreaker: 'Being condescending or boring',
  openingMessage: "hi! so you matched with me. bold move. what's your opening play?",
};

export function getRizzTier(score: number): string {
  if (score >= 95) return 'Legendary';
  if (score >= 80) return 'Goated';
  if (score >= 65) return 'Smooth';
  if (score >= 45) return 'Mid';
  if (score >= 25) return 'Awkward';
  return 'No Rizz';
}
