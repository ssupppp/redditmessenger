import { useState, useRef, useEffect } from 'react';
import { useChat } from '../hooks/useChat';
import type { Message } from '../../shared/types';

function TypingIndicator() {
  return (
    <div className="flex items-start gap-2 mb-3">
      <div className="bg-gray-200 rounded-2xl rounded-bl-sm px-4 py-2.5 max-w-[75%]">
        <div className="flex gap-1 items-center h-5">
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}

function ChatBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex mb-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`px-4 py-2.5 max-w-[75%] text-[15px] leading-relaxed ${
          isUser
            ? 'bg-blue-500 text-white rounded-2xl rounded-br-sm'
            : 'bg-gray-200 text-gray-900 rounded-2xl rounded-bl-sm'
        }`}
      >
        {message.text}
      </div>
    </div>
  );
}

function ResultOverlay({
  score,
  rizzTier,
  status,
}: {
  score: number;
  rizzTier: string;
  status: 'won' | 'lost';
}) {
  const won = status === 'won';

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl p-8 mx-6 max-w-sm w-full text-center shadow-2xl">
        <div className="text-5xl mb-3">{won ? '🎉' : '💔'}</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-1">
          {won ? 'She said yes!' : 'Not this time...'}
        </h2>
        <p className="text-gray-500 text-sm mb-5">
          {won ? 'You got the date!' : 'Better luck next time'}
        </p>

        <div className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-2xl p-5 mb-5">
          <div className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">
            {score}
          </div>
          <div className="text-xs text-gray-400 uppercase tracking-wider mt-1">Rizz Score</div>
          <div className="mt-2 inline-block px-3 py-1 bg-white rounded-full text-sm font-semibold text-purple-600 shadow-sm">
            {rizzTier}
          </div>
        </div>

        <p className="text-gray-400 text-xs">Try again on the next post</p>
      </div>
    </div>
  );
}

export default function App() {
  const {
    loading,
    error,
    character,
    messages,
    messagesLeft,
    sending,
    status,
    score,
    rizzTier,
    gameOver,
    sendMessage,
  } = useChat();

  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = () => {
    if (input.trim() && !sending && !gameOver) {
      void sendMessage(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50 px-6">
        <div className="text-center">
          <div className="text-3xl mb-3">😵</div>
          <p className="text-red-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 relative">
      {/* Result overlay */}
      {gameOver && score !== null && rizzTier !== null && (
        <ResultOverlay score={score} rizzTier={rizzTier} status={status as 'won' | 'lost'} />
      )}

      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-100 shrink-0">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-400 to-purple-400 flex items-center justify-center text-lg">
          {character.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-gray-900 text-[15px]">{character.name}</div>
          <div className="text-xs text-green-500 font-medium">online</div>
        </div>
        <div className="text-xs text-gray-400 font-medium bg-gray-100 px-2.5 py-1 rounded-full">
          {messagesLeft} left
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.map((msg) => (
          <ChatBubble key={msg.id} message={msg} />
        ))}
        {sending && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 bg-white border-t border-gray-100 shrink-0">
        {gameOver ? (
          <div className="text-center text-gray-400 text-sm py-1">Chat ended</div>
        ) : (
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={sending ? 'Waiting...' : 'Type a message...'}
              disabled={sending}
              maxLength={500}
              className="flex-1 bg-gray-100 rounded-full px-4 py-2.5 text-[15px] text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-200 disabled:opacity-50"
            />
            <button
              onClick={handleSend}
              disabled={sending || input.trim().length === 0}
              className="w-10 h-10 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 flex items-center justify-center text-white shrink-0 disabled:opacity-40 active:scale-95 transition-transform"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5"
              >
                <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
