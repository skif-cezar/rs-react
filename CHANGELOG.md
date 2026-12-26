# Decision log — Mini-shop (Task 3)

## 2026-12-26 — Выбор библиотеки состояния

- **Did:** Выбрали и установили Zustand через pnpm.
- **Options considered:** Redux Toolkit и Zustand. Сравнили структуру, селекторы, обновления, persistence и тестирование по `docs/state-management.md`.
- **Decision & justification:** Zustand — даёт минимальный шаблонный код, удобную подписку через селекторы, middleware `persist`, простое тестирование и сброс состояния; сочетается с TanStack Query в Task 4.
- **Concepts explained:** Селекторы позволяют подписываться на отдельные значения store.
- **TODO:** Определить структуру состояния товаров и корзины, затем создать store.
