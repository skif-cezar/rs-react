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

## 2026-12-21 — Источник данных

- **Did:** Для каталога выбран Rick and Morty REST API; согласованы поля списка и деталей, query-фильтр `name`, page и `info.pages`.
- **Options considered:** Rick and Morty API или другой key-free paginated API; сравнивались нужные поля, сочетание поиска с пагинацией и возможность получать деталь отдельным запросом. Чтение: `docs/TASK.md` → Suggested API; [официальная документация Rick and Morty API](https://rickandmortyapi.com/documentation) → Info and Pagination / Character / Filter characters.
- **Decision & justification:** Выбрал Rick and Morty API: ответ сразу содержит нужные плоские поля и location.name, а фильтр по name сочетается с page.
- **Concepts explained:** Список возвращает `{ info, results }`, а endpoint одного персонажа — объект персонажа.
- **TODO:** Определить, где разместить запрос списка и loading/error состояния, затем описать TypeScript типы ответа.

## 2026-12-21 — Модуль запросов и хук

- **Did:** Создан общий `useFetch<T>`: он загружает URL через `fetch`, хранит data/error, отслеживает загрузку через URL, отменяет запрос при смене URL и пропускает fetch при `url=null`.
- **Options considered:** Запрос непосредственно в `CatalogPage` или typed request module + hook; сравнивались разделение UI/fetch, повторное использование в деталях, расположение loading/error и тестирование. Чтение: официальный React `useEffect` reference и Rick and Morty API docs.
- **Decision & justification:** Выбрал модуль + хук: `CatalogPage` будет решать, что отображать, а хук — выполнять запрос; список и деталь получат независимые loading/error состояния. URL остаётся единственным источником `page`/`search`; кэш и повторные попытки пока не нужны.
- **Concepts explained:** Изменение query через router вызывает ререндер потребителей `useSearchParams`, URL запроса меняется, а эффект может отменить устаревший fetch через `AbortController`.
- **TODO:** Решить типизацию общего ответа персонажа и списка, затем создать типы и request module.

## 2026-12-21 — Модель персонажа

- **Did:** В `src/types/character.ts` добавлены единая модель `Character`, ответ `CharacterList`, UI-проекция `CharacterPreview` через `Pick`, а также URL builders для списка и детали.
- **Options considered:** Одна полная модель для результатов списка и endpoint детали либо отдельный тип деталей; сравнивались совпадение API-контрактов и повторение полей. Чтение: Rick and Morty API docs → Character schema / Get all characters / Get a single character.
- **Decision & justification:** Выбрал единую `Character`, потому что оба endpoint возвращают объекты с одинаковыми полями; отдельная модель деталей не добавляет полей API. Для карточки использую `Pick` с нужными list-полями.
- **Concepts explained:** `CharacterPreview` описывает проекцию для UI, а ответ API списка содержит `info.pages` и массив `results`.
- **TODO:** Использовать `CharacterPreview` в props карточки, добавить пагинацию и загрузку detail.

## 2026-12-21 — Граница пагинации

- **Did:** Добавлен `Pagination` с Previous / Next и `Page n of total`; `CatalogResults` вызывает callback, а `CatalogPage` передаёт `setPage` из `useCatalogParams`.
- **Options considered:** Controls в `CatalogResults` или в `CatalogPage`; сравнивались близость к `info.pages`, владение URL-состоянием и отделение вывода результатов от навигации. Чтение: `docs/router.md` → Hooks / `useSearchParams`.
- **Decision & justification:** Кнопки будут в `CatalogResults`, потому что там загружаются данные и доступен `info.pages`; `CatalogResults` сообщает выбранный номер через callback, а `CatalogPage` и `useCatalogParams` меняют URL. Для смены страницы не использовать `replace`, чтобы Back возвращал предыдущую страницу.
- **Concepts explained:** Callback передаёт намерение дочернего компонента родителю; query-param остаётся единственным источником текущей страницы.
- **TODO:** Дальше проверить список/деталь вместе, затем перейти к тестам и E2E решениям.

## 2026-12-21 — Стратегия RTL-сетевых моков

- **Did:** Выбрано мокирование `fetch` на глобальной границе в RTL; Playwright остаётся для сквозных браузерных потоков на собранном приложении, сеть можно перехватывать на browser уровне.
- **Options considered:** Мокать `fetch` или мокать `useFetch` / request module; сравнивались проверка URL, AbortSignal, response/error handling, устойчивость к рефакторингам и объём setup. Чтение: `docs/README.md` → Vitest / RTL и Playwright.
- **Decision & justification:** Выбрал fetch mock: он сохраняет в RTL проверку передачи URL, signal, response.ok и обработки ошибок внутри реального `useFetch`; мок всего хука скрывал бы эту связку. Для Playwright оставляю реальные роуты и сборку, сеть при необходимости перехвачу в браузере.
- **Concepts explained:** Граница fetch позволяет тестировать hook + UI без настоящей сети; `vi.stubGlobal` / `vi.spyOn` подменяют внешний эффект.
- **TODO:** Обновить RTL-тесты под реальный detail и mocked fetch; затем определить E2E journeys и структуру spec.

## 2026-12-21 — Router harness для RTL

- **Did:** Тесты `App` используют `MemoryRouter` с начальными адресами и `LocationProbe` для проверки текущего router location; fetch заменён reusable mock.
- **Options considered:** `MemoryRouter` с тестовой location probe или `BrowserRouter` с проверкой `window.location`; сравнивались изоляция unit-тестов и проверка browser history. Чтение: `docs/router.md` → API Reference / BrowserRouter.
- **Decision & justification:** Выбрал изоляцию unit-тестов в `MemoryRouter`; browser URL проверяется E2E.
- **Concepts explained:** `MemoryRouter` держит location внутри router, поэтому `LocationProbe` читает её через `useLocation`.
- **TODO:** Определить Playwright user journeys и структуру spec.

## 2026-12-21 — Playwright E2E стратегия

- **Did:** Добавлены inline Playwright specs для pagination/back, поиска с проверкой результата, open/close detail и unknown route; API перехватывается через helper `mockApi` и `page.route`.
- **Options considered:** Inline locators или page-object helper; настоящий API или browser-level network interception. Критерии: размер набора, повторение локаторов, читаемость, стабильность данных и выявление изменения внешнего API. Чтение: `docs/README.md` → Playwright / network.
- **Decision & justification:** Выбрал inline locators, потому что набор мал и шаги читаются в тестах; helper добавлю при повторении API setup. Перехвачу сеть в браузере, потому что ответы и число страниц будут детерминированы; отдельный ручной smoke без мока может замечать изменения API.
- **Concepts explained:** `page.route()` перехватывает запросы в браузере и позволяет вернуть тестовый ответ без внешней сети.
- **TODO:** После ручного прогона `pnpm e2e` записать его результат; затем проверить unit coverage и оставшиеся требования.

## 2026-12-21 — Содержание About

- **Did:** В `AboutPage` добавлены имя автора, ссылка на GitHub и ссылка на курс RS School React.
- **Options considered:** Указать author info и курс в About; авторские данные взяты из предоставленного студентом проекта, адрес курса сверил с сайтом RS School.
- **Decision & justification:** Unresolved (not student's call) — About content follows the task requirement; no separate choice was asked.
- **Concepts explained:** Внешняя ссылка на курс открывается отдельно и использует `rel="noreferrer"`.
- **TODO:** После ручного прогона `pnpm e2e` записать его результат; затем проверить unit coverage и оставшиеся требования.
