import type { PaymentResult } from '../components/ui/PaymentResultModal';
import axios from 'axios';

/**
 * Turns Relworx's own status messages into plain words for members and admins.
 * The raw Relworx text is always shown underneath, so nothing is hidden.
 * Codes taken from real webhook replies (server/webhook_log.txt).
 */
const KNOWN: [RegExp, string][] = [
  [/COULD_NOT_PERFORM_TRANSACTION/i, 'The payment was not completed. It was cancelled, or the PIN was not entered.'],
  [/LOW_BALANCE|PAYEE_LIMIT|NOT_ALLOWED/i, 'Not enough money on the mobile money account, or a transaction limit was reached.'],
  [/insufficient (funds|balance)/i, 'Not enough money on the mobile money account.'],
  [/expired/i, 'The PIN prompt expired before it was approved.'],
  [/wrong pin/i, 'A wrong PIN was entered.'],
  [/did not reply within/i, 'Relworx did not reply in time.'],
  [/could not reach relworx/i, 'Could not reach Relworx.'],
];

export function friendlyRelworx(message?: string | null): string | null {
  if (!message) return null;
  const hit = KNOWN.find(([re]) => re.test(message));
  return hit ? hit[1] : null;
}

/** Pull the most useful text out of a server reply (our message, or Relworx's own). */
export function replyMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>;
    if (typeof d.message === 'string' && d.message) return d.message;
  }
  if (typeof data === 'string' && data.trim()) return data.trim().slice(0, 300);
  return fallback;
}


/** Build the result modal state from a payout endpoint's reply (withdraw.php, addWithdraw.php, …). */
export function payoutResult(
  data: unknown,
  opts: { okTitle: string; okMessage: string; failTitle: string; details?: [string, string][] },
): PaymentResult {
  const d = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const details = [...(opts.details ?? [])];
  if (typeof d.reference === 'string' && d.reference) details.push(['Reference', d.reference]);
  const relworxMessage = typeof d.relworx_message === 'string' ? d.relworx_message : null;
  if (d.status === 'success') {
    return { state: 'success', title: opts.okTitle, message: opts.okMessage, relworxMessage, details };
  }
  return { state: 'error', title: opts.failTitle, message: replyMessage(data, 'The request failed. Please try again.'), relworxMessage, details };
}

/** Same, for a request that threw (network error / timeout). */
export function payoutFailure(err: unknown, failTitle: string, details?: [string, string][]): PaymentResult {
  let message = 'Network error. Please check your connection and try again.';
  if (axios.isAxiosError(err)) {
    if (err.code === 'ECONNABORTED') {
      message = 'The server took too long to answer. The money may still be sent, so check before trying again.';
    } else if (err.response) {
      message = replyMessage(err.response.data, `Server error (${err.response.status}).`);
    }
  }
  return { state: 'error', title: failTitle, message, details };
}
