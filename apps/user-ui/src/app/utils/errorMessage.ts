import { isAxiosError } from 'axios';

// The server's own message when there is one; otherwise say the server could not be reached.
export const errorMessage = (error: unknown, fallback = 'Something went wrong. Please try again.') => {
  if (isAxiosError(error)) {
    if (!error.response) return 'Could not reach the server. Please try again.';
    const message = (error.response.data as { message?: string } | undefined)?.message;
    if (message) return message;
  }
  return fallback;
};
