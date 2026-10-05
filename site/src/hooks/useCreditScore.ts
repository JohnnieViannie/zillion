import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { getStoredUser } from '../lib/user';
import type { CreditScoreDetails } from '../types';

export interface CreditScoreState {
  score: number | null;
  details: CreditScoreDetails | null;
  error: string | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

export default function useCreditScore(): CreditScoreState {
  const [score, setScore] = useState<number | null>(null);
  const [details, setDetails] = useState<CreditScoreDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getStoredUser().user_id;
    if (!userId) {
      setError('User data not found.');
      return;
    }
    try {
      setLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/credit_score.php', { id: userId });
      if (response.data.status === 'success') {
        setScore(response.data.credit_score);
        setDetails(response.data.details);
        setError(null);
      } else {
        setError(response.data.message || 'Failed to fetch credit score.');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('[CreditScore] fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { score, details, error, loading, refresh };
}
