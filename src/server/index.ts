import express from 'express';
import { redis, reddit, context, settings, createServer, getServerPort } from '@devvit/web/server';
import { createPost } from './core/post';
import { getCharacterReply, evaluateConversation } from './core/gemini';
import {
  CHARACTER,
  MAX_MESSAGES,
  getRizzTier,
  type GameState,
  type Message,
  type InitResponse,
  type SendResponse,
  type SendRequest,
} from '../shared/types';

const app = express();
app.use(express.json());

const router = express.Router();

// Redis key helpers
const getGameKey = (postId: string, userId: string) => `rizz:game:${postId}:${userId}`;

// GET /api/init - Return character info + existing game state
router.get<object, InitResponse | { status: string; message: string }>(
  '/api/init',
  async (_req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      res.status(400).json({ status: 'error', message: 'Missing postId' });
      return;
    }

    try {
      const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
      const gameKey = getGameKey(postId, username);
      const existing = await redis.get(gameKey);
      const gameState = existing ? (JSON.parse(existing) as GameState) : null;

      res.json({
        type: 'init',
        character: CHARACTER,
        gameState,
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
);

// POST /api/send - Accept user message, get AI reply, score after 5th
router.post<object, SendResponse | { status: string; message: string }>(
  '/api/send',
  async (req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      res.status(400).json({ status: 'error', message: 'Missing postId' });
      return;
    }

    try {
      const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
      const gameKey = getGameKey(postId, username);
      const body = req.body as SendRequest;

      if (!body.message || body.message.trim().length === 0) {
        res.status(400).json({ status: 'error', message: 'Message cannot be empty' });
        return;
      }

      const apiKey = (await settings.get('geminiApiKey')) as string;
      if (!apiKey) {
        res.status(500).json({ status: 'error', message: 'Gemini API key not configured' });
        return;
      }

      // Load or create game state
      const existing = await redis.get(gameKey);
      let gameState: GameState;

      if (existing) {
        gameState = JSON.parse(existing) as GameState;
      } else {
        gameState = {
          gameId: `${postId}:${username}:${Date.now()}`,
          postId,
          userId: username,
          messages: [
            {
              id: 'opening',
              role: 'character',
              text: CHARACTER.openingMessage,
              timestamp: Date.now(),
            },
          ],
          messagesLeft: MAX_MESSAGES,
          status: 'active',
          score: null,
          rizzTier: null,
          characterName: CHARACTER.name,
          startedAt: Date.now(),
          finishedAt: null,
        };
      }

      if (gameState.status !== 'active') {
        res.status(400).json({ status: 'error', message: 'Game already finished' });
        return;
      }

      if (gameState.messagesLeft <= 0) {
        res.status(400).json({ status: 'error', message: 'No messages left' });
        return;
      }

      // Add user message
      const userMsg: Message = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: body.message.trim().slice(0, 500),
        timestamp: Date.now(),
      };
      gameState.messages.push(userMsg);
      gameState.messagesLeft -= 1;

      // Get character reply
      const replyText = await getCharacterReply(
        apiKey,
        CHARACTER,
        gameState.messages.slice(0, -1),
        userMsg.text
      );

      const charMsg: Message = {
        id: `char-${Date.now()}`,
        role: 'character',
        text: replyText,
        timestamp: Date.now(),
      };
      gameState.messages.push(charMsg);

      // After 5th message, evaluate
      let score: number | null = null;
      let rizzTier: string | null = null;

      if (gameState.messagesLeft <= 0) {
        const evaluation = await evaluateConversation(apiKey, CHARACTER, gameState.messages);
        score = evaluation.score;
        rizzTier = getRizzTier(score);
        gameState.status = evaluation.gotDate ? 'won' : 'lost';
        gameState.score = score;
        gameState.rizzTier = rizzTier;
        gameState.finishedAt = Date.now();
      }

      // Save to Redis
      await redis.set(gameKey, JSON.stringify(gameState));

      res.json({
        type: 'reply',
        characterReply: charMsg,
        userMessage: userMsg,
        messagesLeft: gameState.messagesLeft,
        status: gameState.status,
        score,
        rizzTier,
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
);

// Menu: Create post
router.post('/internal/menu/post-create', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();
    res.json({ navigateTo: post.url });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: `Failed to create post: ${error instanceof Error ? error.message : String(error)}`,
    });
  }
});

// Trigger: On install
router.post('/internal/on-app-install', async (_req, res): Promise<void> => {
  res.json({ status: 'success', message: 'Rizz installed!' });
});

app.use(router);

const port = getServerPort();
const server = createServer(app);
server.on('error', (err: Error) => console.error(`server error: ${err.stack}`));
server.listen(port);
