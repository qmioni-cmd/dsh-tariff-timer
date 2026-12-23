# dsh-tariff-timer

Компактный виджет для **DeepSeek Harness**, который помогает экономить на запросах к API. В официальном API DeepSeek действуют два тарифа, привязанных ко времени по UTC: **выгодный базовый (Off-Peak, в 2 раза дешевле)** и **пиковый (Peak, в 2 раза дороже)**. Виджет в реальном времени показывает, какой тариф действует сейчас, сколько осталось до его смены, ваш текущий баланс и сумму, потраченную за сегодня.

Compact widget for **DeepSeek Harness** that helps you save on API costs. Official DeepSeek API pricing switches automatically based on UTC time between **Off-Peak (50% cheaper)** and **Peak (2x more expensive)** windows. This overlay shows the active pricing window, a live countdown to the next switch, your current account balance, and today's spend.

<img width="134" height="88" alt="Снимок экрана 2026-12-23 115315" src="https://github.com/user-attachments/assets/19da97fa-5ebc-42d2-8852-ef7ff37d7d09" /><img width="139" height="89" alt="Снимок экрана 2026-12-23 130045" src="https://github.com/user-attachments/assets/455215ed-5ebb-4dfc-8364-be6e46aac05f" />




## Зачем это нужно / Why Use This?

- **Экономия до 50% на токенах:** Вы сразу видите по цвету индикатора, когда лучше запускать тяжёлые задачи и длинные контексты (зелёный режим — базовый тариф ×1), а когда стоит сделать паузу (красный режим — пиковый тариф ×2).
- **Save up to 50% on tokens:** Instantly see whether it's a low-cost Off-Peak window (neon green, ×1 rate) or an expensive Peak window (neon red, ×2 rate) before sending heavy prompts.

## Возможности / Features

- **Обратный отсчёт до смены тарифа по UTC:**
  - 🟢 **Зелёный режим (Off-Peak ×1, скидка 50%):** всё время в будни вне пиковых часов, а также **круглосуточно в субботу и воскресенье**.
  - 🔴 **Красный режим (Peak ×2, пиковый тариф):** с понедельника по пятницу с **01:00 до 04:00 UTC** и с **06:00 до 10:00 UTC**.
- **Неоновая шкала прогресса:** Плавно уменьшается по мере истечения текущего окна. За **15 минут** до смены тарифа цифры и полоса начинают пульсировать.
- **Остаток баланса:** Отображает текущие средства в USD и CNY (например, `$13.40 + ¥0.05`).
- **Расход за сегодня (`Today`, 00:00–24:00 по локальному времени):** Показывает, сколько потрачено с начала суток (`0`, `$0.05`, `¥0.15` или `$0.05 + ¥0.20`). Автоматически корректируется при пополнении счёта.
- **Компактность:** Закреплён в правом нижнем углу и не перекрывает полосу прокрутки или поле ввода.

### English Features

- **UTC Pricing Window Countdown:**
  - 🟢 **Green (Off-Peak ×1, 50% off):** All non-peak hours on weekdays + **24/7 on weekends (Sat–Sun UTC)**.
  - 🔴 **Red (Peak ×2):** Monday–Friday **01:00–04:00 UTC** and **06:00–10:00 UTC**.
- **Neon Progress Bar:** Shrinks smoothly as the current window expires and pulses during the **last 15 minutes** before a rate switch.
- **Live Balance:** Displays your remaining USD and CNY balances (`$13.40 + ¥0.05`).
- **Today's Spend (`Today`, 00:00–24:00 local time):** Tracks daily usage (`0`, `$0.05`, `¥0.15`, or `$0.05 + ¥0.20`) and auto-adjusts if you top up your balance.
- **Unobtrusive Overlay:** Fixed in the bottom-right corner without blocking chat messages or the scrollbar.

<img width="1335" height="831" alt="Снимок экрана 2026-12-23 115325" src="https://github.com/user-attachments/assets/507c3941-8b5a-4ae7-977b-12147cbd04d3" />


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

- **Работает с официальным аккаунтом / API DeepSeek:** При использовании официального DeepSeek API внутри DeepSeek Harness плагин показывает таймер смены тарифа (Off-Peak ×1 / Peak ×2), текущий баланс (USD + CNY) и расход за день (`Today`).
- **Без настройки API-ключей:** Баланс считывается автоматически из вашей активной сессии в DeepSeek Harness (требуется поддержка клиентских плагинов и слота `shell.overlay`).
- **Ограничение для сторонних провайдеров:** Если вы используете сторонних посредников (OpenRouter, локальные модели и т.д.), их баланс не подтягивается, а расписание скидок DeepSeek на них не распространяется.
- **Works with Official DeepSeek Account / API:** When using the official DeepSeek API inside DeepSeek Harness, the widget displays the tariff countdown (Off-Peak ×1 / Peak ×2), live balance (USD + CNY), and daily spend (`Today`).
- **No extra API keys needed:** Balance is fetched automatically from your active DSH session (requires client plugin support and the `shell.overlay` slot).
- **Third-party providers note:** External providers (OpenRouter, local models, etc.) are not supported for balance tracking and do not follow DeepSeek's Off-Peak schedule.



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

MIT License
