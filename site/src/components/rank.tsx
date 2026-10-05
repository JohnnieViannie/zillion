import React from 'react';
import { Trophy, Sparkles } from 'lucide-react';
import { Card } from './ui';
import { formatUGX } from '../lib/format';
import type { RankInfo } from '../types';

interface RankProps {
  myRank: RankInfo;
}

const Rank: React.FC<RankProps> = ({ myRank }) => {
  const myPosition = myRank.currentUser;
  const rank = parseInt(myPosition.rank, 10);

  const getMotivationalMessage = () => {
    if (rank === 1) {
      return 'You are our top saver, ranked number 1. Can you hold on to the top spot?';
    } else if (rank > 1 && rank <= 5) {
      return 'You are among the top 5 savers. Can you hit the top spot?';
    } else if (rank > 5 && rank <= 10) {
      return 'You are doing great with your savings! Keep saving for a better rank.';
    } else if (rank > 10 && rank <= 20) {
      return 'Your savings have improved. Keep pushing up!';
    } else if (rank > 20) {
      return 'Make saving your culture and your ranking will improve.';
    }
    return 'You can only improve by saving more!';
  };

  const tier = rank === 1 ? 'Top saver' : rank <= 5 ? 'Top 5' : rank <= 10 ? 'Top 10' : rank <= 20 ? 'Top 20' : 'Saver';

  return (
    <Card className="relative flex h-full flex-col overflow-hidden">
      <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-peach-100" />
      <div className="relative flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-500">Savings rank</p>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-peach-500 shadow-sm ring-1 ring-peach-200">
            <Trophy className="h-5 w-5" />
          </span>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-display text-5xl font-bold tracking-tight text-slate-900 tabular-nums">
            {Number.isFinite(rank) ? `#${rank}` : '—'}
          </span>
          {Number.isFinite(rank) && (
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">{tier}</span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {myPosition.totalSavings ? `${formatUGX(myPosition.totalSavings.toString().replace(/,/g, ''))} saved` : 'Start saving to get ranked'}
        </p>

        <div className="mt-auto pt-5">
          <div className="flex gap-2.5 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-600">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
            <p>{getMotivationalMessage()}</p>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default Rank;
