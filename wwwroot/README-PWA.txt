# PWA-патч для вашего проекта

## Что добавлено
- `wwwroot/manifest.webmanifest` — манифест PWA
- `wwwroot/service-worker.js` — сервис-воркер (precache + runtime cache + offline fallback)
- `wwwroot/offline.html` — оффлайн-страница
- Иконки в `wwwroot/icons/` (96, 128, 192, 512)
- `wwwroot/js/register-sw.js` — регистратор SW

## Что нужно дописать вручную
1. Подключить манифест и мета-теги в разметке (обычно в `_Layout.cshtml` в `<head>`):
   ```html
   <link rel="manifest" href="/manifest.webmanifest">
   <meta name="theme-color" content="#14141c">
   <link rel="apple-touch-icon" href="/icons/icon-192.png">
   ```

2. Подключить регистрацию SW (внизу макета, перед `</body>`):
   ```html
   <script type="module">
     import { registerServiceWorker } from '/js/register-sw.js';
     registerServiceWorker();
   </script>
   ```

3. Убедиться, что эти файлы реально доступны как статика:
   - лежат в `wwwroot`,
   - в `Program.cs` используется `app.UseStaticFiles();`.

4. Протестировать в dev:
   - Запустить сайт по HTTPS (важно для PWA).
   - Открыть в Chrome DevTools → Application → Manifest — проверить, что **Installable**.
   - Отключить сеть и убедиться, что загружается `/offline.html`, а статика/данные берутся из кэша.

5. Версионировать кэш:
   - Меняйте `CACHE_NAME` в `service-worker.js` при релизе (`dz-pwa-v2`, и т.д.).

## Необязательно, но полезно
- Добавить иконки других размеров (256, 384).
- Тонкая настройка кэширования API (например, ограничить время жизни, добавить clean-up).
- Обновление SW без ожидания: отправлять пользователю prompt на перезагрузку при появлении нового SW.
