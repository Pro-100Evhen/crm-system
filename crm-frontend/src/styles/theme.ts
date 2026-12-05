/** Semantic Tailwind classes — палітра через CSS-змінні (світла / темна тема) */

const bg = 'bg-[var(--color-surface)]';
const bgElevated = 'bg-[var(--color-surface-elevated)]';
const bgMuted = 'bg-[var(--color-surface-muted)]';
const bgAccentSoft = 'bg-[var(--color-accent-soft)]';
const border = 'border-[var(--color-border)]';
const borderSubtle = 'border-[var(--color-border-subtle)]';
const textPrimary = 'text-[var(--color-text-primary)]';
const textSecondary = 'text-[var(--color-text-secondary)]';
const textMuted = 'text-[var(--color-text-muted)]';
const hoverSurface = 'hover:bg-[var(--color-hover-surface)]';

const shadowDark = 'dark:shadow-[0_4px_24px_rgba(0,0,0,0.35)]';
const shadowDarkLg = 'dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)]';

export const page = `min-h-screen ${bg} ${textPrimary} font-sans`;

export const card = `${bgElevated} border ${border} rounded-xl shadow-sm ${shadowDark}`;
export const cardPadding = `${card} p-6`;
export const cardInteractive = `${card} motion-card group text-left`;
export const cardClickable = `${cardInteractive} cursor-pointer`;
export const cardInactive = `${card} motion-card--inactive group opacity-55 border-dashed saturate-[0.35] cursor-not-allowed text-left`;

export const sidebar = `${bgElevated} border-r ${border} shadow-sm ${shadowDarkLg}`;
export const header = `${bgElevated} border-b ${border} shadow-sm sticky top-0 z-30 ${shadowDark}`;

export const navItem = `w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${textSecondary} ${hoverSurface} hover:text-[var(--color-text-primary)] transition-colors border border-transparent`;
export const navItemActive = `w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${bgAccentSoft} text-blue-700 dark:text-[var(--color-text-primary)] border border-blue-200 dark:border-[var(--color-border)]`;

export const sectionTitle = `px-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]`;

export const input = `w-full px-4 py-2.5 ${bgElevated} border ${border} rounded-lg ${textPrimary} placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-blue-600/30 dark:focus:ring-blue-400/25 focus:border-blue-600 dark:focus:border-blue-400/50 transition-colors text-sm`;
export const inputSearch = `w-full pl-10 pr-4 py-2.5 ${bgElevated} border ${border} rounded-lg text-sm ${textPrimary} placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-blue-600/30 dark:focus:ring-blue-400/25 focus:border-blue-600 dark:focus:border-blue-400/50 transition-colors`;
export const label = `block text-sm font-medium ${textSecondary} mb-1.5`;

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 cursor-pointer bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold rounded-lg shadow-sm transition-colors active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed';
export const btnSecondary = `inline-flex items-center justify-center gap-2 px-4 py-2.5 cursor-pointer ${bgElevated} border ${border} ${textSecondary} font-medium rounded-lg ${hoverSurface} transition-colors active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed`;
export const btnDanger =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 cursor-pointer text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/10 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export const badge = `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bgMuted} ${textSecondary} border ${border}`;
export const badgeActive = `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bgAccentSoft} text-blue-700 dark:text-blue-200 border border-blue-200 dark:border-blue-400/30`;

export const tableWrap = `overflow-x-auto rounded-xl border ${border} ${bgElevated} shadow-sm ${shadowDark}`;
export const tableHead = `${bgMuted} text-left text-xs font-semibold uppercase tracking-wide ${textMuted}`;
export const tableRow = `border-b ${borderSubtle} ${hoverSurface} transition-colors`;
export const tableCell = `px-4 py-3 text-sm ${textSecondary}`;

export const muted = textMuted;
export const pageTitle = `text-2xl font-bold ${textPrimary} tracking-tight`;
export const pageSubtitle = `text-sm ${textMuted} mt-1`;

export const emptyState = `flex flex-col items-center justify-center py-16 px-6 text-center ${bgMuted} border border-dashed ${border} rounded-xl`;

export const overlay =
  'fixed inset-0 bg-slate-900/40 dark:bg-black/65 z-40 backdrop-blur-[2px] cursor-pointer';

export const surface = bgElevated;
export const surfaceMuted = bgMuted;
export const borderDefault = border;
export const textBody = textPrimary;
export { textPrimary, textSecondary, textMuted as textMutedSm };

export const modalOverlay = 'absolute inset-0 bg-slate-900/40 dark:bg-black/65 backdrop-blur-[2px]';
export const modalPanel = `relative z-[1] w-full flex flex-col rounded-2xl border ${borderDefault} ${surface} shadow-xl ${shadowDarkLg}`;
export const modalHeader = `flex items-center justify-between px-5 py-4 border-b ${borderDefault} shrink-0`;
export const modalFooter = `shrink-0 p-5 border-t ${borderDefault} flex gap-3`;

/** Skeleton shell tokens */
export const skPage = bg;
export const skCard = `${bgElevated} border ${border}`;
export const skBorderSubtle = borderSubtle;
export const skMutedSurface = `${bgMuted} border ${borderSubtle}`;
export const skLine = `bg-[var(--color-border)] border-[var(--color-border)]`;

/** Вкладені панелі / смуги тулбару */
export const panelInset = `bg-[var(--color-surface-muted)]`;
export const toolbarShell = `rounded-xl border ${border} ${panelInset}`;
