// Browser half: plain-JS artifact kept in sync with src/tariff.ts and src/Widget.tsx.
window.__ModuleLoader__.load({
  id: 'dsh-tariff-timer',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    // --- src/tariff.ts ---
    const MINUTE_MS = 60000;

    function isPeakMs(ms) {
      const date = new Date(ms);
      const day = date.getUTCDay();
      if (day === 0 || day === 6) return false;
      const minutes = date.getUTCHours() * 60 + date.getUTCMinutes();
      return (minutes >= 60 && minutes < 240) || (minutes >= 360 && minutes < 600);
    }

    function getTariffState(now) {
      const ms = now.getTime();
      const minuteStart = Math.floor(ms / MINUTE_MS) * MINUTE_MS;
      const peak = isPeakMs(minuteStart);

      let next = minuteStart + MINUTE_MS;
      while (isPeakMs(next) === peak) next += MINUTE_MS;
      let prev = minuteStart - MINUTE_MS;
      while (isPeakMs(prev) === peak) prev -= MINUTE_MS;

      const windowStart = prev + MINUTE_MS;
      const windowEnd = next;
      const remainingMs = windowEnd - ms;

      return {
        isPeak: peak,
        remainingMinutes: Math.max(0, Math.floor(remainingMs / MINUTE_MS)),
        remainingRatio: Math.min(1, Math.max(0, remainingMs / (windowEnd - windowStart))),
        isEndingSoon: remainingMs <= 15 * MINUTE_MS,
      };
    }

    // --- src/Widget.tsx ---
    const GREEN = '#00ff88';
    const RED = '#ff2a55';
    const GREEN_RGB = '0, 255, 136';
    const RED_RGB = '255, 42, 85';
    const STORAGE_KEY = 'dsh-tariff-timer.daily-balance.v1';

    const CSS = [
      '@keyframes dsh-tariff-text-pulse {',
      '  0%, 100% { opacity: 1; text-shadow: 0 0 8px rgba(var(--tariff-glow), .55), 0 0 18px rgba(var(--tariff-glow), .3); }',
      '  50% { opacity: .55; text-shadow: 0 0 14px rgba(var(--tariff-glow), 1), 0 0 28px rgba(var(--tariff-glow), .8); }',
      '}',
      '@keyframes dsh-tariff-bar-pulse {',
      '  0%, 100% { opacity: 1; box-shadow: 0 0 8px rgba(var(--tariff-glow), .65), 0 0 16px rgba(var(--tariff-glow), .4); }',
      '  50% { opacity: .5; box-shadow: 0 0 14px rgba(var(--tariff-glow), 1), 0 0 28px rgba(var(--tariff-glow), .85); }',
      '}',
    ].join('\n');

    function normalizeAmount(amount) {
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

      let parts = text.split('.');
      let whole = parts[0] || '0';
      let fraction = parts[1] || '';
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

    function formatBalance(amount, symbol) {
      const parsed = normalizeAmount(amount);
      const negative = parsed.negative;
      const whole = parsed.whole;
      const fraction = parsed.fraction;
      if (!/[1-9]/.test(whole + fraction)) return symbol + '0.00';

      const centsPart = (fraction + '00').slice(0, 2);
      const belowCent = whole === '0' && centsPart === '00';
      if (belowCent) return (negative ? '-' : '<') + symbol + '0.01';

      let cents = BigInt(whole) * BigInt(100) + BigInt(centsPart);
      if (negative && (fraction.charAt(2) || '0') >= '5') cents += BigInt(1);

      const integer = (cents / BigInt(100)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      const decimal = (cents % BigInt(100)).toString().padStart(2, '0');
      return (negative ? '-' : '') + symbol + integer + '.' + decimal;
    }

    function formatBalanceLine(wallets) {
      return wallets
        .map(wallet => formatBalance(wallet.balance, wallet.currency === 'CNY' ? '¥' : '$'))
        .join(' + ');
    }

    function scaledValue(parts, scale) {
      const fraction = (parts.fraction + '0'.repeat(scale)).slice(0, scale);
      const magnitude = BigInt(parts.whole) * (BigInt(10) ** BigInt(scale)) + BigInt(fraction || '0');
      return parts.negative ? -magnitude : magnitude;
    }

    function scaledToDecimal(value, scale) {
      const digits = value.toString().padStart(scale + 1, '0');
      const whole = digits.slice(0, digits.length - scale);
      const fraction = digits.slice(digits.length - scale).replace(/0+$/, '');
      return fraction ? whole + '.' + fraction : whole;
    }

    function compareBalances(startAmount, currentAmount) {
      const start = normalizeAmount(startAmount);
      const current = normalizeAmount(currentAmount);
      const scale = Math.max(start.fraction.length, current.fraction.length);
      const difference = scaledValue(start, scale) - scaledValue(current, scale);
      if (difference > BigInt(0)) return { spend: scaledToDecimal(difference, scale), grown: false };
      return { spend: null, grown: difference < BigInt(0) };
    }

    function todayKey(now) {
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      return year + '-' + month + '-' + day;
    }

    function readDayState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== 'object') return null;
        if (typeof parsed.date !== 'string' || parsed.start === null || typeof parsed.start !== 'object') return null;
        const start = {};
        for (const [currency, value] of Object.entries(parsed.start)) {
          if (typeof value === 'string') start[currency] = value;
        }
        return { date: parsed.date, start };
      } catch {
        return null;
      }
    }

    function writeDayState(state) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Storage unavailable: the spend row simply stays hidden.
      }
    }

    function Widget(props) {
      const loadBalance = props.loadBalance;
      const [now, setNow] = React.useState(() => new Date());
      const [balance, setBalance] = React.useState(null);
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
            const start = {};
            for (const wallet of wallets) start[wallet.currency] = wallet.balance;
            writeDayState({ date: today, start });
            setSpend('0');
            return;
          }

          let changed = false;
          const spendParts = [];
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
        const timer = setInterval(() => setNow(new Date()), 10000);
        return () => clearInterval(timer);
      }, []);

      React.useEffect(() => {
        void refreshBalance();
        const timer = setInterval(() => { void refreshBalance(); }, 120000);
        return () => clearInterval(timer);
      }, [refreshBalance]);

      const state = getTariffState(now);
      const isPeak = state.isPeak;
      const remainingMinutes = state.remainingMinutes;
      const remainingRatio = state.remainingRatio;
      const isEndingSoon = state.isEndingSoon;
      const color = isPeak ? RED : GREEN;
      const rgb = isPeak ? RED_RGB : GREEN_RGB;
      const hours = String(Math.floor(remainingMinutes / 60)).padStart(2, '0');
      const minutes = String(remainingMinutes % 60).padStart(2, '0');
      const isRussian = typeof navigator !== 'undefined' && String(navigator.language || '').toLowerCase().startsWith('ru');
      const todayLabel = isRussian ? 'Сегодня' : 'Today';

      const children = [
        h('style', { key: 'css' }, CSS),
        h(
          'div',
          {
            key: 'time',
            style: {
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
            },
          },
          hours + ':' + minutes,
        ),
        h(
          'div',
          {
            key: 'bar',
            style: {
              width: '100%',
              height: 5,
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.08)',
            },
          },
          h('div', {
            style: {
              width: (remainingRatio * 100) + '%',
              height: '100%',
              borderRadius: 999,
              background: color,
              boxShadow: `0 0 8px rgba(${rgb}, .65), 0 0 16px rgba(${rgb}, .4)`,
              transition: 'width 10s linear, background-color .3s ease',
              animation: isEndingSoon ? 'dsh-tariff-bar-pulse 1.1s ease-in-out infinite' : 'none',
            },
          }),
        ),
      ];

      if (balance !== null) {
        children.push(h(
          'div',
          {
            key: 'balance',
            style: {
              fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
              fontSize: 10,
              lineHeight: '12px',
              fontWeight: 500,
              color: '#ffffff',
              textAlign: 'center',
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '0.1px',
            },
          },
          balance,
        ));
      }

      if (balance !== null) {
        children.push(h(
          'div',
          {
            key: 'divider',
            style: {
              height: 1,
              background: 'rgba(255, 255, 255, 0.15)',
              margin: '4px 0',
            },
          },
        ));
        children.push(h(
          'div',
          {
            key: 'today',
            style: {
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
            },
          },
          h('span', { style: { color: '#9ca3af' } }, todayLabel),
          h('span', { style: { color: spend === '0' ? '#9ca3af' : '#fbbf24' } }, spend),
        ));
      }

      return h(
        'div',
        {
          onClick: () => { void refreshBalance(); },
          style: {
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
            '--tariff-glow': rgb,
          },
        },
        children,
      );
    }

    const loadBalance = async (ctx) => {
      const result = await ctx.remote.account.getBalance(
        ctx.accountUi.clientMetadata(ctx.locale.getSnapshot().active),
      );
      if (!result.ok) return null;
      const value = result.value;
      if (value === null || value === undefined || value.status !== 'ready') return null;
      return value.value;
    };

    return {
      inject: ['slots', 'locale', 'remote', 'remote.account', 'accountUi'],
      apply(ctx) {
        const load = () => loadBalance(ctx);
        const TariffWidget = () => h(Widget, { loadBalance: load });
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'tariff-timer',
          order: 200,
        }, TariffWidget));
      },
    };
  },
});
