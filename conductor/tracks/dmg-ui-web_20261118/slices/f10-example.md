# Бриф Ф10: `f10-example` — запускаемый пример `examples/web` (заготовка)

Бриф фазы пишется в начале Ф10. Здесь — вход для него: итог разведки сборки под браузер из Ф1.

## Итог разведки сборки под браузер (Ф1, 2026-11-18, `dmg-ui` `4e9a06f`)

Прогон: `Bun.build({ target: 'browser', metafile: true })`, вход — `PageClient`, `PageRenderer`, `PageViews` из `packages/web-ui/src/index.ts`; `examplePageViews`, `examplePageRoutes`, `ExamplePagesAppDef` из `packages/web-ui/testing/index.ts`; `exampleCodes`, `ExampleUiSetDef` из `packages/core/testing/index.ts`. Скрипт — вне репо, в прод не идёт.

- **Собирается:** успех, 133 входа, 188 КБ без минификации.
- **Запретного в выводе нет:** `node:`, `bun:`, `require(`, `Bun.`, `process.` — 0 вхождений; в метафайле нет `dmg-core/src/app/**`, `dmg-core/src/arch`, `dmg-core/src/graph`, `packages/web-ui/src/server/**`. Общий вход (barrel) `web-ui/testing` с `ExamplePagesArch` сборку не портит: `dmg-core/testing` и `dmg-core/arch` отсекаются.
- **Всё держится на отсечении неиспользуемого:** `sideEffects: false` в `package.json` у `dmg-ui` и у `dmg-core`. Тест сборки Ф10 закрепляет это списком запретных входов метафайла, а не только поиском строк в выводе.
- **Учебный домен `dmg-core` в сборке есть** — манифесты (Def) без серверного кода: `testing/example/todo` ≈ 17 КБ, `users` ≈ 4 КБ, плюс ядро манифестов (`kernel`, `domain/contracts`) ≈ 25 КБ. Их тянут `reads` экранов и набор примера. Это ожидаемо: код экрана исполняется в браузере.
- **`@valibot/to-json-schema` в сборке — 26 КБ:** его импортирует `dmg-core/src/kernel/schema/json-schema.ts` (тянется манифестами). На работу не влияет; если понадобится уменьшить сборку — правка `dmg-core` (отдельный релиз), срезу не нужна.
- **Маршрут лежит в зоне графа, а нужен клиенту:** в сборку попал `packages/web-ui/src/graph/page-route-def.ts` (через `examplePageRoutes`). Зона клиента граф не знает, а маршрут — данные клиента. Учесть в брифе адреса и маршрутов (Ф5): место `PageRouteDef` и кодека; тест сборки Ф10 запрещает `web-ui/src/server/**`, а про `graph/` решает итог Ф5.
- **`crypto.randomUUID()`** — 4 вхождения (клиент страницы). В браузере доступен только в защищённом контексте (HTTPS или `localhost`): отметить в README примера.
- **Вывод для раскладки примера:** отдельный «глубокий» вход клиента не обязателен — общие входы пакета собираются чисто. Запасной путь из рисков плана (глубокие входы, правка `dmg-core`) не понадобился.
