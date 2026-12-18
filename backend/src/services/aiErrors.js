import { APICallError, RetryError } from 'ai';

/**
 * Turns an AI provider failure into { status, message } that is safe to show
 * the user, or null when the error is not a provider error.
 * Used by the streaming routes (chat, agent) and the global error handler
 * (flashcards, quizzes, voice).
 */
export function describeAiError(error) {
  // After the SDK's automatic retries the provider error arrives wrapped in a RetryError.
  const cause = RetryError.isInstance(error) ? error.lastError : error;
  const name = cause?.name;
  if (name === 'TimeoutError' || name === 'AbortError') {
    return {
      status: 504,
      message:
        'The AI took too long to answer. On the free tier this usually means the rate limit was hit: wait a minute and retry.',
    };
  }
  // Request errors are APICallErrors; errors that arrive mid-stream (StreamProviderError) carry the same statusCode.
  const status = APICallError.isInstance(cause) ? cause.statusCode : Number(cause?.statusCode) || undefined;
  if (!status) return null;
  const details = `${cause.message} ${cause.responseBody ?? ''}`;
  if (status === 401 || status === 403 || (status === 400 && /api key/i.test(details))) {
    return { status: 502, message: 'The AI provider rejected the API key. Check the server configuration.' };
  }
  if (status === 429) {
    if (/per\s*day|PerDay/i.test(details)) {
      return {
        status: 429,
        message:
          "Today's free-tier quota for this AI model is used up. Set CHAT_MODEL to a model with quota left (for example gemini-3.5-flash-lite) and restart the backend, or try again tomorrow.",
      };
    }
    return {
      status: 429,
      message:
        "The AI provider's rate limit was reached (free tiers allow only a few requests per minute). Wait a minute and retry.",
    };
  }
  if (status >= 500) {
    return {
      status: 503,
      message: /high demand|overloaded|UNAVAILABLE/i.test(details)
        ? 'The AI model is overloaded right now (high demand on the free tier). Press Retry in a few seconds.'
        : 'The AI provider is having trouble. Please retry.',
    };
  }
  return null;
}
