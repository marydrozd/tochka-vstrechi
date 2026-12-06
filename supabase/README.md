# supabase/

Серверная часть «Точки встречи» (проект Supabase `jhaauzgpykbcxljtkaxh`).

- `migrations/` — схема базы. `20261207000000_remote_schema.sql` снята с живой базы перед v36, дальше каждое изменение отдельным файлом.
- `functions/plan-walk` — подбор мест и маршрута (GigaChat, data.mos.ru, KudaGo, OSM). Только для вошедших.
- `functions/telegram-bot` — бот @tochka_vstrechi_app.
- `functions/telegram-login` — вход в мини-приложение Telegram.

Секреты (`GIGACHAT_KEY`, `MOS_KEY`, `RU_CA`, `TELEGRAM_BOT_TOKEN`, `ALLOWED_ORIGIN`, `APP_URL`) в git не хранятся: Supabase → Edge Functions → Secrets.

Команды CLI, если понадобятся:

```bash
supabase link --project-ref jhaauzgpykbcxljtkaxh
supabase migration new <имя>      # новый файл миграции
supabase db push                  # применить миграции
supabase functions deploy plan-walk
supabase functions deploy telegram-bot --no-verify-jwt
supabase functions deploy telegram-login --no-verify-jwt
```

Правило: после каждой новой функции базы, которую вызывает сайт, пиши
`grant execute on function public.<имя>(<типы>) to authenticated;` (или `to anon, authenticated`, если она нужна до входа).
Новые функции по умолчанию закрыты для всех.
