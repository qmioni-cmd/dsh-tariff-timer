import * as React from 'react';
import { getTariffState } from './tariff.ts';

const GREEN = '#00ff88';
const RED = '#ff2a55';
const GREEN_RGB = '0, 255, 136';
const RED_RGB = '255, 42, 85';
const STORAGE_KEY = 'dsh-tariff-timer.daily-balance.v1';

const CSS = `
@keyframes dsh-tariff-text-pulse {
  0%, 100% { opacity: 1; text-shadow: 0 0 8px rgba(var(--tariff-glow), .55), 0 0 18px rgba(var(--tariff-glow), .3); }
  50% { opacity: .55; text-shadow: 0 0 14px rgba(var(--tariff-glow), 1), 0 0 28px rgba(var(--tariff-glow), .8); }
}
@keyframes dsh-tariff-bar-pulse {
  0%, 100% { opacity: 1; box-shadow: 0 0 8px rgba(var(--tariff-glow), .65), 0 0 16px rgba(var(--tariff-glow), .4); }
  50% { opacity: .5; box-shadow: 0 0 14px rgba(var(--tariff-glow), 1), 0 0 28px rgba(var(--tariff-glow), .85); }
}
`;

export interface BalanceWallet {
  currency: string;
  balance: string;
}

export interface WidgetProps {
  /** Reads the account wallets; resolves to null while loading or unavailable. */
  loadBalance: () => Promise<readonly BalanceWallet[] | null>;
}

interface DayState {
  date: string;
  start: Record<string, string>;
}

function normalizeAmount(amount: string) {
  let text = String(amount).trim();
  let negative = false;
  if (text.startsWith('-')) { negative = true; text = text.slice(1); }
  else if (text.startsWith('+')) text = text.slice(1);

  let exponent = 0;
  const marker = text.search(/[eE]/);
  if (marker >= 0) {
    exponent = Number.parseInt(text.slice(marker + 1), 10) || 0;
    text = text.slice(0, marker);
  }

  let [whole = '', fraction = ''] = text.split('.');
  whole = whole.replace(/^0+(?=\d)/, '') || '0';
  const digits = whole + fraction;

  if (exponent > 0) {
    const position = whole.length + exponent;
    const padded = digits.padEnd(position, '0');
    whole = padded.slice(0, position) || '0';
    fraction = padded.slice(position);
  } else if (exponent < 0) {
    const position = whole.length + exponent;
    if (position > 0) {
      whole = digits.slice(0, position) || '0';
      fraction = digits.slice(position);
    } else {
      whole = '0';
      fraction = '0'.repeat(-position) + digits;
    }
  }

  return { negative, whole, fraction: fraction.replace(/0+$/, '') };
}

/** Mirrors the settings tab's Platform currency formatting (two decimals, sub-cent, grouping). */
export function formatBalance(amount: string, symbol: '$' | '¥'): string {
  const { negative, whole, fraction } = normalizeAmount(amount);
  if (!/[1-9]/.test(whole + fraction)) return `${symbol}0.00`;

  const centsPart = (fraction + '00').slice(0, 2);
  const belowCent = whole === '0' && centsPart === '00';
  if (belowCent) return `${negative ? '-' : '<'}${symbol}0.01`;

  let cents = BigInt(whole) * BigInt(100) + BigInt(centsPart);
  if (negative && (fraction.charAt(2) || '0') >= '5') cents += BigInt(1);

  const integer = (cents / BigInt(100)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const decimal = (cents % BigInt(100)).toString().padStart(2, '0');
  return `${negative ? '-' : ''}${symbol}${integer}.${decimal}`;
}

function formatBalanceLine(wallets: readonly BalanceWallet[]): string {
  return wallets
    .map(wallet => formatBalance(wallet.balance, wallet.currency === 'CNY' ? '¥' : '$'))
    .join(' + ');
}

function scaledValue(parts: ReturnType<typeof normalizeAmount>, scale: number): bigint {
  const fraction = (parts.fraction + '0'.repeat(scale)).slice(0, scale);
  const magnitude = BigInt(parts.whole) * (BigInt(10) ** BigInt(scale)) + BigInt(fraction || '0');
  return parts.negative ? -magnitude : magnitude;
}

function scaledToDecimal(value: bigint, scale: number): string {
  const digits = value.toString().padStart(scale + 1, '0');
  const whole = digits.slice(0, digits.length - scale);
  const fraction = digits.slice(digits.length - scale).replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole;
}

function compareBalances(startAmount: string, currentAmount: string): { spend: string | null; grown: boolean } {
  const start = normalizeAmount(startAmount);
  const current = normalizeAmount(currentAmount);
  const scale = Math.max(start.fraction.length, current.fraction.length);
  const difference = scaledValue(start, scale) - scaledValue(current, scale);
  if (difference > BigInt(0)) return { spend: scaledToDecimal(difference, scale), grown: false };
  return { spend: null, grown: difference < BigInt(0) };
}

function todayKey(now: Date): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readDayState(): DayState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || typeof parsed !== 'object') return null;
    const record = parsed as { date?: unknown; start?: unknown };
    if (typeof record.date !== 'string' || record.start === null || typeof record.start !== 'object') return null;
    const start: Record<string, string> = {};
    for (const [currency, value] of Object.entries(record.start as Record<string, unknown>)) {
      if (typeof value === 'string') start[currency] = value;
    }
    return { date: record.date, start };
  } catch {
    return null;
  }
}

function writeDayState(state: DayState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable: the spend row simply stays hidden.
  }
}

export function Widget({ loadBalance }: WidgetProps) {
  const [now, setNow] = React.useState(() => new Date());
  const [balance, setBalance] = React.useState<string | null>(null);
  const [spend, setSpend] = React.useState('0');

  const refreshBalance = React.useCallback(async () => {
    try {
      const wallets = await loadBalance();
      if (wallets === null || wallets.length === 0) {
        setBalance(null);
        setSpend('0');
        return;
      }
      setBalance(formatBalanceLine(wallets));

      const today = todayKey(new Date());
      const day = readDayState();
      if (day === null || day.date !== today) {
        const start: Record<string, string> = {};
        for (const wallet of wallets) start[wallet.currency] = wallet.balance;
        writeDayState({ date: today, start });
        setSpend('0');
        return;
      }

      let changed = false;
      const spendParts: string[] = [];
      for (const wallet of wallets) {
        const startBalance = day.start[wallet.currency];
        if (startBalance === undefined) {
          day.start[wallet.currency] = wallet.balance;
          changed = true;
          continue;
        }
        const comparison = compareBalances(startBalance, wallet.balance);
        if (comparison.spend !== null) {
          spendParts.push(formatBalance(comparison.spend, wallet.currency === 'CNY' ? '¥' : '$'));
        } else if (comparison.grown) {
          day.start[wallet.currency] = wallet.balance;
          changed = true;
        }
      }
      if (changed) writeDayState(day);
      setSpend(spendParts.length > 0 ? spendParts.join(' + ') : '0');
    } catch {
      setBalance(null);
      setSpend('0');
    }
  }, [loadBalance]);

  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    void refreshBalance();
    const timer = setInterval(() => { void refreshBalance(); }, 120_000);
    return () => clearInterval(timer);
  }, [refreshBalance]);

  const { isPeak, remainingMinutes, remainingRatio, isEndingSoon } = getTariffState(now);
  const color = isPeak ? RED : GREEN;
  const rgb = isPeak ? RED_RGB : GREEN_RGB;
  const hours = String(Math.floor(remainingMinutes / 60)).padStart(2, '0');
  const minutes = String(remainingMinutes % 60).padStart(2, '0');
  const isRussian = typeof navigator !== 'undefined' && String(navigator.language || '').toLowerCase().startsWith('ru');
  const todayLabel = isRussian ? 'Сегодня' : 'Today';

  return (
    <div
      onClick={() => { void refreshBalance(); }}
      style={{
        position: 'fixed',
        right: 16,
        bottom: 16,
        width: 128,
        boxSizing: 'border-box',
        padding: '5px 10px 6px',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        borderRadius: 10,
        background: 'var(--dsw-alias-bg-2, #171b21)',
        border: '1px solid var(--dsw-alias-border-1, rgba(255, 255, 255, 0.08))',
        boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
        pointerEvents: 'auto',
        cursor: 'pointer',
        userSelect: 'none',
        ['--tariff-glow' as string]: rgb,
      }}
    >
      <style>{CSS}</style>
      <div
        style={{
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
          fontSize: 22,
          fontWeight: 700,
          lineHeight: '22px',
          letterSpacing: '0.5px',
          fontVariantNumeric: 'tabular-nums',
          textAlign: 'center',
          color,
          textShadow: `0 0 8px rgba(${rgb}, .55), 0 0 18px rgba(${rgb}, .3)`,
          animation: isEndingSoon ? 'dsh-tariff-text-pulse 1.1s ease-in-out infinite' : 'none',
          transition: 'color .3s ease',
        }}
      >
        {hours}:{minutes}
      </div>
      <div
        style={{
          width: '100%',
          height: 5,
          borderRadius: 999,
          background: 'rgba(255, 255, 255, 0.08)',
        }}
      >
        <div
          style={{
            width: `${remainingRatio * 100}%`,
            height: '100%',
            borderRadius: 999,
            background: color,
            boxShadow: `0 0 8px rgba(${rgb}, .65), 0 0 16px rgba(${rgb}, .4)`,
            transition: 'width 10s linear, background-color .3s ease',
            animation: isEndingSoon ? 'dsh-tariff-bar-pulse 1.1s ease-in-out infinite' : 'none',
          }}
        />
      </div>
      {balance !== null && (
        <div
          style={{
            fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
            fontSize: 10,
            lineHeight: '12px',
            fontWeight: 500,
            color: '#ffffff',
            textAlign: 'center',
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '0.1px',
          }}
        >
          {balance}
        </div>
      )}
      {balance !== null && (
        <>
          <div
            style={{
              height: 1,
              background: 'rgba(255, 255, 255, 0.15)',
              margin: '4px 0',
            }}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
              fontSize: 9,
              lineHeight: '11px',
              fontWeight: 500,
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '0.1px',
            }}
          >
            <span style={{ color: '#9ca3af' }}>{todayLabel}</span>
            <span style={{ color: spend === '0' ? '#9ca3af' : '#fbbf24' }}>{spend}</span>
          </div>
        </>
      )}
    </div>
  );
}
