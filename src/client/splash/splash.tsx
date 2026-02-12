import '../index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const Splash = () => {
  return (
    <div className="flex flex-col justify-center items-center min-h-screen bg-gradient-to-b from-pink-50 to-purple-50 gap-5 px-6">
      <div className="text-6xl">💬</div>
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
          Rizz
        </h1>
        <p className="text-base text-center text-gray-500 max-w-[260px] leading-relaxed">
          You have 5 messages to get a date. How smooth are you?
        </p>
      </div>
      <button
        className="mt-4 px-8 py-3 bg-gradient-to-r from-pink-500 to-purple-500 text-white font-semibold rounded-full text-lg shadow-lg active:scale-95 transition-transform"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        Start Chat
      </button>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
