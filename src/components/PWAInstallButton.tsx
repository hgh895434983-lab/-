import { useState } from 'react';
import { Download, Laptop, Smartphone, X } from 'lucide-react';
import { usePWAInstall, type InstallPlatform } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'title';
}

type GuideTab = 'android' | 'macos' | 'ios';

function defaultTab(platform: InstallPlatform): GuideTab {
  if (platform === 'android') return 'android';
  if (platform === 'macos') return 'macos';
  if (platform === 'ios') return 'ios';
  return 'android';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [tab, setTab] = useState<GuideTab>(() => defaultTab(platform));

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setTab(defaultTab(platform));
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'title'
      ? 'flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#11151d]/85 hover:bg-[#1a2230] border border-[#a8792d]/60 text-[#fde68a] text-xs font-bold tracking-wider shadow-lg transition-colors cursor-pointer whitespace-nowrap'
      : 'h-8 px-2.5 rounded-lg bg-[#202731] hover:bg-[#2c3543] border border-[#a8792d]/45 flex items-center gap-1 text-[#fde68a] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="下载安装到设备"
        className={buttonClass}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={variant === 'header' ? 'hidden sm:inline' : ''}>
          {isInstallable ? '安装到本地' : '下载/安装'}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[120] bg-[#06090f]/82 flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#141a24] border-2 border-[#a8792d]/75 p-5 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  className="text-lg font-bold text-[#fde68a] tracking-wider"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  安装《转盘战争》到本地
                </h3>
                <p className="mt-0.5 text-xs text-[#b8ae99]">
                  支持离线游玩 · 适配手机触控与桌面窗口
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="关闭"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#d6ccb8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInstallable && (
              <button
                type="button"
                onClick={async () => {
                  await install();
                  setShowGuide(false);
                }}
                className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-[#1b150c] font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <Download className="w-4 h-4" />
                立即一键安装到当前设备
              </button>
            )}

            {/* Platform Guide Tabs */}
            <div className="mt-4 grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0c1118] border border-white/10">
              {([
                { id: 'android', label: 'Android', icon: Smartphone },
                { id: 'macos', label: 'macOS', icon: Laptop },
                { id: 'ios', label: 'iPhone/iPad', icon: Smartphone },
              ] as const).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    tab === id
                      ? 'bg-[#253042] text-[#fde68a] border border-[#a8792d]/50'
                      : 'text-[#9aa4b2] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="mt-3 rounded-xl bg-[#0d121a] border border-white/10 p-4 text-xs leading-relaxed text-[#e6dcc8] space-y-2">
              {tab === 'android' && (
                <>
                  <p>1. 用 Chrome 或 Edge 打开本游戏链接。</p>
                  <p>2. 点击上方「立即一键安装」，或点击浏览器右上角 <strong>⋮ 菜单</strong> → <strong>添加到主屏幕 / 安装应用</strong>。</p>
                  <p className="text-[#5eead4]">安装后即生成独立应用图标，横屏或竖屏均可离线游玩。</p>
                </>
              )}
              {tab === 'macos' && (
                <>
                  <p>1. 使用 <strong>Safari</strong>：点击顶部菜单栏「文件」→ <strong>添加到程序坞…</strong>。</p>
                  <p>2. 或使用 <strong>Chrome / Edge</strong>：点击地址栏右侧的「安装」图标。</p>
                  <p className="text-[#5eead4]">完成后可直接从 Dock 或启动台独立全屏启动，断网也可游玩。</p>
                </>
              )}
              {tab === 'ios' && (
                <>
                  <p>1. 使用 <strong>Safari</strong> 打开本游戏链接。</p>
                  <p>2. 点击底部工具栏 <strong>分享</strong> 按钮，向下滚动选择 <strong>添加到主屏幕</strong>。</p>
                  <p className="text-[#5eead4]">从主屏幕打开后将隐藏浏览器栏，提供全屏触控体验。</p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full py-2.5 rounded-lg bg-[#242c39] hover:bg-[#2e3848] text-[#efe6d2] text-sm font-medium transition-colors cursor-pointer"
            >
              知道了
            </button>
          </div>
        </div>
      )}
    </>
  );
}
