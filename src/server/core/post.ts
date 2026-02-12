import { reddit, context } from '@devvit/web/server';

export const createPost = async () => {
  const { subredditName } = context;

  if (!subredditName) {
    throw new Error('subredditName is required but not available in context');
  }

  const post = await reddit.submitCustomPost({
    subredditName: subredditName,
    title: 'Rizz Challenge - Can You Get The Date?',
    entry: 'default',
    textFallback: { text: 'You have 5 messages to convince an AI match to go on a date. How much rizz do you have?' },
  });

  return post;
};
