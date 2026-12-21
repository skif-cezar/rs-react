# Decision log — Character Catalog (Task 2)

## 2026-12-21 — Выбор роутера

- **Did:** Выбран React Router в declarative-режиме.
- **Options considered:** React Router или TanStack Router; затем data mode или declarative mode для React Router. Сравнивались нужные API для маршрутов и query-параметров, типизация, модель загрузки и стоимость изучения. Чтение: `docs/router.md` → Getting Started / API Reference.
- **Decision & justification:** Выбрал React Router в declarative-режиме: приложению нужна только клиентская маршрутизация с пятью маршрутами и двумя query-параметрами; типизация TanStack Router здесь окупается слабее, а declarative-режим проще освоить.
- **Concepts explained:** Declarative-режим описывает маршруты компонентами и использует хуки для URL.
- **TODO:** Зафиксировать URL-схему детали (выполнено в следующем шаге).

## 2026-12-21 — URL-схема детали

- **Did:** Выбран URL `/character/:id?page=...&search=...` для выбранного персонажа.
- **Options considered:** ID детали как динамический сегмент пути или как query-параметр; сравнивались прямые ссылки, back/forward, закрытие карточки, `useParams` и вложенный `Outlet`. Чтение: `docs/router.md` → Basic Routing / URL values и Hooks / `useSearchParams`, `useParams`.
- **Decision & justification:** Выбрал деталь в пути (`/character/42?page=2&search=rick`), потому что задание просит маршрут с параметром и `Outlet`; `useParams` получает ID, а `useSearchParams` — page и search.
- **Concepts explained:** Динамический сегмент пути читается как route param; query-параметры читаются отдельно.
- **TODO:** Установить React Router и определить дерево layout/list/detail до реализации.

## 2026-12-21 — Дерево маршрутов

- **Did:** Спланировано общее layout с отдельными вложенными маршрутами каталога, About и 404; маршрут персонажа вложен в каталог.
- **Options considered:** Размещать страницы как дочерние маршруты общего layout и отдельно вкладывать деталь в каталог; оценивались уровни `Outlet`, общий каркас и требуемый master-detail. Чтение: `docs/router.md` → Navigation and Outlet.
- **Decision & justification:** Выбрал общий layout без path, каталог на `/`, деталь `character/:id` внутри каталога, а About и `*` как соседние маршруты — так список и деталь используют вложенный `Outlet`, а остальные страницы общий.
- **Concepts explained:** Вложенный маршрут отображается в ближайшем родительском `Outlet`; у каталога может быть свой Outlet внутри общего layout.
- **TODO:** Установить пакет роутера, затем написать минимальное дерево маршрутов и заглушки страниц.

## 2026-12-21 — Подключение BrowserRouter

- **Did:** Обернул `App` в `BrowserRouter` в точке входа, сохранив `StrictMode`.
- **Options considered:** Подключить declarative router в `main.tsx` вокруг приложения; чтение: `docs/router.md` → Basic Routing / Installation Declarative Mode.
- **Decision & justification:** Выполнено по выбранному declarative-подходу, чтобы приложение работало с browser URL и router-компонентами.
- **Concepts explained:** `BrowserRouter` предоставляет контекст маршрутизации вложенному приложению.
- **TODO:** Объявить маршруты и компоненты layout (план описан в следующем шаге).

## 2026-12-21 — Вложенная декларация маршрутов

- **Did:** В `App.tsx` создан каркас `<Routes>` / `<Route>` с layout без `path`, каталогом, вложенной деталью, About и wildcard-маршрутом; добавлены страницы-заглушки.
- **Options considered:** Размещать wildcard внутри общего layout или вне него; оценивались сохранение общей навигации на 404 и место рендеринга через `Outlet`. Чтение: `docs/router.md` → Navigation and Outlet.
- **Decision & justification:** Разместил `*` внутри layout, чтобы на 404 сохранялась общая навигация. `BrowserRouter` оставил в `main.tsx`, чтобы тесты могли оборачивать `App` в `MemoryRouter` с разным начальным URL.
- **Concepts explained:** Вложенность Route определяет, в какой родительский `Outlet` попадает дочерний элемент; тестовый `MemoryRouter` задаёт URL без реального browser history.
- **TODO:** Добавить маршрутные ссылки в список и синхронизировать page/search с URL.

## 2026-12-21 — Поведение поиска в URL

- **Did:** Поле поиска реализовано через `useSearchParams`; при вводе обновляется `search`, `page` сбрасывается на `1`, пустой `search` удаляется. При отсутствующем или некорректном page компонент выполняет replace-навигацию к page=1, сохраняя остальные query-параметры.
- **Options considered:** Оставлять пустой `search=` или удалять параметр; создавать history entry при каждом вводе или заменять текущую; обрезать пробелы на вводе или сохранять их; делать запрос сразу или debounce. Критерии: один URL на одно состояние, удобство Back, возможность вводить составные имена и число сетевых запросов. Чтение: `docs/router.md` → Hooks / `useSearchParams`.
- **Decision & justification:** При пустом поле удалять `search`, потому что он не добавляет смысла и иначе одно состояние имело бы два адреса. Использовать `replace: true`, чтобы Back не откатывал текст по символам; не применять `trim()` на вводе, чтобы можно было набирать составные имена с пробелом. Debounce отложить до появления слоя загрузки данных.
- **Concepts explained:** URL может быть источником значения поиска; `replace` меняет текущую запись истории, а не добавляет новую.
- **TODO:** Подключить данные каталога; убедиться, что ссылки на персонажей сохраняют page/search.
