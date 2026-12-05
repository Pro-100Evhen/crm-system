import { skPage } from '@/styles/theme';

/** Мінімальний фон під час auth / lazy route — без окремого «карткового» skeleton. */
export default function AppShellSkeleton() {
  return <div className={`min-h-screen ${skPage}`} aria-busy='true' aria-label='Завантаження' />;
}
