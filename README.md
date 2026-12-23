# dsh-tariff-timer

Компактный виджет для DeepSeek Harness: показывает, сколько осталось до смены тарифного окна DeepSeek API и сколько вы уже потратили за сегодня.

Compact DeepSeek Harness widget: countdown to the next DeepSeek API tariff window, a neon progress bar, your current balance and today's spend.

<img width="134" height="88" alt="Снимок экрана 2026-12-23 115315" src="https://github.com/user-attachments/assets/08aaa127-13bb-4461-8b73-c5dfa89552bf" />

<img width="1335" height="831" alt="Снимок экрана 2026-12-23 115325" src="https://github.com/user-attachments/assets/6f93ccf3-31d3-4771-9d01-2f3014bd3384" />


## Возможности / Features

- **Обратный отсчёт до смены тарифа по UTC.** Off-Peak ×1: всё время кроме пиковых окон. Peak ×2: Пн–Пт 01:00–04:00 и 06:00–10:00 UTC. Выходные — всегда Off-Peak.
- **Неоновая шкала прогресса.** Показывает, сколько текущего окна ещё осталось. За 15 минут до смены цифры и полоса начинают пульсировать.
- **Остаток баланса.** Текущие балансы в USD и CNY (например, `$13.40 + ¥0.05`).
- **Расход за сегодня (00:00–24:00 по локальному времени).** Строка `Today` под разделителем: `0`, `$0.05`, `¥0.15` или `$0.05 + ¥0.20`. Если были пополнения, точка отсчёта расхода сдвигается автоматически.
- **Компактное размещение.** Плашка закреплена в правом нижнем углу, не перекрывает полосу прокрутки.
- **Обновление.** Баланс обновляется раз в 2 минуты и по клику на плашку.

### English

- **UTC tariff countdown.** Off-Peak ×1 outside peak windows; Peak ×2 on Mon–Fri 01:00–04:00 and 06:00–10:00 UTC. Weekends are always Off-Peak.
- **Neon progress bar** with a pulse animation during the last 15 minutes of a window.
- **Balance** in USD and CNY, and **today's spend** (00:00–24:00 local time) from the balance snapshots. The spend row is labeled `Today` for every user.
- **Bottom-right overlay**, refreshed every 2 minutes and on click.

## Установка / Installation

### Через Plugin Market

1. Откройте DeepSeek Harness → Plugin Market.
2. Добавьте ссылку на этот GitHub-репозиторий.
3. Установите плагин `dsh-tariff-timer` и перезапустите DSH.

### Копированием в профиль

1. Скопируйте папку `dsh-tariff-timer` в `_plugins` вашего профиля:
   `%USERPROFILE%\.dsh\profiles\<профиль>\_plugins\dsh-tariff-timer`.
2. Перезапустите DeepSeek Harness (при необходимости включите плагин в Plugin Manager).

### Via Plugin Market

1. Open DeepSeek Harness → Plugin Market.
2. Add the link to this GitHub repository.
3. Install the `dsh-tariff-timer` plugin and restart DSH.

### By copying into the profile

1. Copy the `dsh-tariff-timer` folder into your profile's `_plugins` directory:
   `%USERPROFILE%\.dsh\profiles\<profile>\_plugins\dsh-tariff-timer`.
2. Restart DeepSeek Harness (enable the plugin in Plugin Manager if needed).

## Совместимость / Compatibility

Нужен DeepSeek Harness с поддержкой клиентских плагинов и слота `shell.overlay`. Баланс берётся из уже авторизованной учётной записи DeepSeek — отдельные токены или API-ключи не требуются.

Requires DeepSeek Harness with support for client plugins and the `shell.overlay` slot. The balance comes from the already authorized DeepSeek account — no separate tokens or API keys are required.

## Данные и приватность / Data & Privacy

Плагин не отправляет данные наружу и не хранит токены. Стартовые значения баланса для расчёта расхода за сутки хранятся только в `localStorage` браузера (`dsh-tariff-timer.daily-balance.v1`).

The plugin sends no data anywhere and stores no tokens. The starting balance values used to calculate today's spend are kept only in the browser's `localStorage` (`dsh-tariff-timer.daily-balance.v1`).

## Структура / Project Structure

- `index.js` — серверная часть bundle.
- `client.js` — собранный браузерный артефакт виджета.
- `src/tariff.ts`, `src/Widget.tsx` — исходники.
- `locale/` — русская и английская подписи плагина.
- `cordis.patch.yml` — подключение плагина в профиль.

- `index.js` — server side of the bundle.
- `client.js` — compiled browser artifact of the widget.
- `src/tariff.ts`, `src/Widget.tsx` — source files.
- `locale/` — Russian and English plugin metadata.
- `cordis.patch.yml` — connects the plugin to the profile.

## Лицензия / License

Лицензия не указана.

No license specified.
