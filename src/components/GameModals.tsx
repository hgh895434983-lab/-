import type { HudSnapshot } from '../game/types';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onTitle }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-[#0e131b]/75 flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl bg-[#1d2430] border-2 border-[#a8792d] p-7 shadow-2xl text-center">
        <h2
          className="text-2xl font-bold text-[#f5efe1] tracking-wider"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          游戏暂停
        </h2>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#1b1610] font-bold text-sm transition-colors cursor-pointer"
          >
            继续对战
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 rounded-lg bg-[#2a3444] hover:bg-[#354155] text-[#f5efe1] font-medium text-sm transition-colors cursor-pointer"
          >
            重新开始
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2.5 rounded-lg text-[#c9bfa8] hover:text-white text-sm transition-colors cursor-pointer"
          >
            返回主菜单
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  snapshot: HudSnapshot;
  onRestart: () => void;
  onTitle: () => void;
}

export function GameOverModal({ snapshot, onRestart, onTitle }: GameOverModalProps) {
  const p1Won = snapshot.winner === 'p1';
  const titleColor = p1Won ? 'text-[#fcd34d]' : 'text-[#5eead4]';
  const winnerLabel = p1Won ? '圣冠同盟获胜' : '深渊密教获胜';

  const rows = [
    { label: '抽奖次数', p1: snapshot.p1.spins, p2: snapshot.p2.spins },
    { label: '中奖 / 多线', p1: `${snapshot.p1.wins} / ${snapshot.p1.multiWins}`, p2: `${snapshot.p2.wins} / ${snapshot.p2.multiWins}` },
    { label: '累计出兵', p1: snapshot.p1.summoned, p2: snapshot.p2.summoned },
    { label: '塔楼形态', p1: snapshot.p1.turretName, p2: snapshot.p2.turretName },
    { label: '造成伤害', p1: snapshot.p1.damageDealt, p2: snapshot.p2.damageDealt },
    { label: '堡垒余血', p1: Math.max(0, snapshot.p1.hp), p2: Math.max(0, snapshot.p2.hp) },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#080a0e]/85 flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl bg-[#151a22] border-2 border-[#a8792d] p-7 shadow-2xl">
        <div className="text-center">
          <p className="text-xs text-[#c9bfa8] font-mono tabular-nums">
            对局时长 {formatTime(snapshot.elapsed)} · {snapshot.winReason}
          </p>
          <h2
            className={`mt-2 text-3xl font-black tracking-wider ${titleColor}`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {winnerLabel}
          </h2>
        </div>

        <div className="mt-6 rounded-xl bg-[#0e1218] border border-white/10 overflow-hidden">
          <div className="grid grid-cols-3 px-4 py-2.5 text-xs font-bold border-b border-white/10 bg-black/25">
            <span className="text-[#fcd34d] text-left">圣冠同盟</span>
            <span className="text-[#a89f8b] text-center">数据对比</span>
            <span className="text-[#5eead4] text-right">
              {snapshot.p2.isAi ? '深渊密教 (电脑)' : '深渊密教'}
            </span>
          </div>
          {rows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-3 px-4 py-2 text-sm border-b border-white/5 last:border-b-0"
            >
              <span className="font-mono tabular-nums text-left text-[#f5efe1]">{row.p1}</span>
              <span className="text-xs text-[#a89f8b] text-center self-center">{row.label}</span>
              <span className="font-mono tabular-nums text-right text-[#f5efe1]">{row.p2}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#1b1610] font-bold text-sm transition-colors cursor-pointer"
          >
            再来一局
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="px-6 py-3 rounded-lg bg-[#2a3444] hover:bg-[#354155] text-[#f5efe1] font-medium text-sm transition-colors cursor-pointer"
          >
            返回标题
          </button>
        </div>
      </div>
    </div>
  );
}
