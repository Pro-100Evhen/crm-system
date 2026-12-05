<?php

namespace App\Services;

class LocalAssistantService
{
    /**
     * @param  array{pathname?: string, roles?: array<int, string>, locale?: string, user_name?: string}  $context
     */
    public function chat(string $message, array $context): string
    {
        $text = mb_strtolower(trim($message));
        $roles = $context['roles'] ?? [];
        $isAdmin = in_array('admin', $roles, true);
        $isTeacher = in_array('teacher', $roles, true);

        if ($this->matches($text, ['слабк', 'вразлив', 'уразлив', 'hack', 'злам', 'взлом', 'exploit', 'безпек систем'])) {
            return 'Я допомагаю лише з навігацією по CRM. Питання про безпеку або вразливості — до адміністратора або розробника.';
        }

        if ($this->matches($text, ['привіт', 'hello', 'hi', 'добр', 'віта'])) {
            return $this->welcome($context, $isAdmin, $isTeacher);
        }

        if ($this->matches($text, ['розклад', 'занят', 'урок', 'schedule', 'календар'])) {
            return $this->scheduleHelp($isAdmin, $isTeacher);
        }

        if ($this->matches($text, ['колег', 'написати', 'чат', 'повідомлен', 'message', 'лист'])) {
            return <<<'TXT'
Щоб написати колезі:
1. Відкрийте **Комунікація → Чати** — `/communication/chats`
2. Створіть новий чат або оберіть існуючий і надішліть повідомлення
3. Якщо людини немає в контактах — спочатку додайте її через **Друзі** — `/communication/friends` (надішліть заявку в друзі)

Чати доступні всім авторизованим користувачам CRM.
TXT;
        }

        if ($this->matches($text, ['друг', 'контакт', 'friends', 'заявк'])) {
            return <<<'TXT'
Розділ **Друзі** — `/communication/friends`:
- перегляд контактів;
- вхідні заявки в друзі;
- пошук колег для подальшого листування в чатах.
TXT;
        }

        if ($this->matches($text, ['відвідуван', 'журнал', 'attendance', 'present', 'absent'])) {
            if ($isTeacher || $isAdmin) {
                return <<<'TXT'
**Журнал відвідуваності** для викладача:
- перейдіть на `/teacher/schedule`;
- оберіть заняття та відмітьте статуси: present, late, absent, excused.

Адміністратор керує розкладом на `/admin/schedule`; журнал відвідуваності заповнює викладач на своєму розкладі.
TXT;
            }

            return 'Журнал відвідуваності доступний викладачу в розділі `/teacher/schedule`.';
        }

        if ($this->matches($text, ['студент', 'student', 'учн'])) {
            if ($isAdmin) {
                return <<<'TXT'
**Студенти** — `/admin/students`:
- список і профілі студентів;
- lifecycle (статуси, етапи навчання).

Додавання до груп — у розділі **Групи** (`/admin/groups`).
TXT;
            }

            return 'База студентів доступна адміністратору на `/admin/students`.';
        }

        if ($this->matches($text, ['викладач', 'teacher', 'ментор'])) {
            if ($isAdmin) {
                return <<<'TXT'
**Викладачі** — `/admin/teachers`:
- список викладачів;
- їх групи та навантаження.

Кабінет викладача (групи, оцінки) — `/teacher`.
TXT;
            }

            if ($isTeacher) {
                return <<<'TXT'
Ваш кабінет викладача — `/teacher`:
- групи та студенти;
- оцінки (0–12);
- розклад і журнал — `/teacher/schedule`.
TXT;
            }

            return 'Кабінет викладача доступний за роллю teacher на `/teacher`.';
        }

        if ($this->matches($text, ['груп', 'group', 'клас'])) {
            if ($isAdmin) {
                return <<<'TXT'
**Групи** — `/admin/groups`:
- створення та редагування груп;
- призначення викладача і студентів;
- статус набору (pending / active).

Розклад для груп — `/admin/schedule`.
TXT;
            }

            if ($isTeacher) {
                return 'Ваші групи переглядайте на `/teacher` — там же оцінки студентів.';
            }

            return 'Управління групами доступне адміністратору на `/admin/groups`.';
        }

        if ($this->matches($text, ['дашборд', 'dashboard', 'статистик', 'моніторинг', 'аналітик'])) {
            if ($isAdmin) {
                return <<<'TXT'
**Дашборд** — `/admin/dashboard`:
- ключові показники (студенти, групи, відвідуваність);
- графіки та моніторинг системи.

Бухгалтерія та прибуток — `/admin/profit`.
TXT;
            }

            return 'Дашборд адміністратора — `/admin/dashboard` (потрібна роль admin).';
        }

        if ($this->matches($text, ['бухгалтер', 'прибут', 'profit', 'дохід', 'оплат', 'зарплат'])) {
            if ($isAdmin) {
                return <<<'TXT'
**Бухгалтерія** — `/admin/profit`:
- дохід і витрати за період;
- статистика по групах;
- попередній розрахунок ЗП викладачів (режим симуляції).

Розклад занять для планування — `/admin/schedule`.
TXT;
            }

            return 'Розділ бухгалтерії доступний адміністратору на `/admin/profit`.';
        }

        if ($this->matches($text, ['лог', 'logs', 'історі', 'дій', 'activity'])) {
            if ($isAdmin) {
                return '**Журнал дій** — `/admin/logs`: історія змін і дій адміністраторів у системі.';
            }

            return 'Журнал дій доступний адміністратору на `/admin/logs`.';
        }

        if ($this->matches($text, ['налаштуван', 'settings', 'профіл', 'парол', 'користувач'])) {
            if ($isAdmin) {
                return <<<'TXT'
**Налаштування** — `/admin/settings`:
- ваш профіль і пароль;
- управління користувачами та ролями (для admin).
TXT;
            }

            return 'Профіль поточного користувача можна змінити в налаштуваннях, якщо у вас є доступ до `/admin/settings`.';
        }

        if ($this->matches($text, ['головн', 'home', 'почат', 'меню', 'навігац', 'куди', 'перейти', 'як'])) {
            return $this->welcome($context, $isAdmin, $isTeacher);
        }

        return $this->welcome($context, $isAdmin, $isTeacher, true);
    }

    /**
     * @param  list<string>  $needles
     */
    private function matches(string $text, array $needles): bool
    {
        foreach ($needles as $needle) {
            if (str_contains($text, $needle)) {
                return true;
            }
        }

        return false;
    }

    private function welcome(array $context, bool $isAdmin, bool $isTeacher, bool $generic = false): string
    {
        $name = $context['user_name'] ?? 'користувач';
        $pathname = $context['pathname'] ?? '/';

        $lines = [
            $generic
                ? 'Я локальний помічник CRM (режим без Gemini). Ось куди можна перейти:'
                : 'Вітаю, '.$name.'! Я допоможу з навігацією по CRM.',
            '',
            '- **Головна** — `/`',
            '- **Чати** — `/communication/chats`',
            '- **Друзі** — `/communication/friends`',
        ];

        if ($isTeacher) {
            $lines[] = '- **Кабінет викладача** — `/teacher`';
            $lines[] = '- **Розклад / журнал** — `/teacher/schedule`';
        }

        if ($isAdmin) {
            $lines[] = '- **Дашборд** — `/admin/dashboard`';
            $lines[] = '- **Групи** — `/admin/groups`';
            $lines[] = '- **Студенти** — `/admin/students`';
            $lines[] = '- **Викладачі** — `/admin/teachers`';
            $lines[] = '- **Розклад** — `/admin/schedule`';
            $lines[] = '- **Бухгалтерія** — `/admin/profit`';
            $lines[] = '- **Журнал дій** — `/admin/logs`';
            $lines[] = '- **Налаштування** — `/admin/settings`';
        }

        $lines[] = '';
        $lines[] = 'Зараз ви на: `'.$pathname.'`.';
        $lines[] = 'Запитайте, наприклад: «Як перейти до розкладу?» або «Як написати колезі?»';

        return implode('\n', $lines);
    }

    private function scheduleHelp(bool $isAdmin, bool $isTeacher): string
    {
        if ($isAdmin && $isTeacher) {
            return <<<'TXT'
**Розклад:**
- **Адмін** (календар, CRUD, bulk, навантаження, ЗП) — `/admin/schedule`
- **Викладач** (мої заняття, журнал відвідуваності) — `/teacher/schedule`

На головному меню адмінки: **Навчання → Розклад**.
TXT;
        }

        if ($isAdmin) {
            return <<<'TXT'
**Розклад адміністратора** — `/admin/schedule`:
- календар занять;
- створення / редагування / bulk-створення уроків;
- навантаження викладачів і калькулятор ЗП.

Статуси уроку: scheduled, in_progress, completed, cancelled (скасовані не входять у навантаження).
TXT;
        }

        if ($isTeacher) {
            return <<<'TXT'
**Розклад викладача** — `/teacher/schedule`:
- майбутні та минулі заняття;
- журнал відвідуваності та оцінок.

Групи та оцінки — на `/teacher`.
TXT;
        }

        return 'Розклад доступний викладачам (`/teacher/schedule`) та адміністраторам (`/admin/schedule`).';
    }
}
