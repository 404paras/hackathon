import { ErrorBlock } from '../../components/ui/ErrorBlock';
import { LoadingBlock } from '../../components/ui/LoadingBlock';
import { useApp } from '../../context/AppContext';

/** Spinner while the dashboard loads; a retryable error if the fetch failed. */
export function DashboardPending({ title, subtitle, widthClass = 'max-w-6xl' }: { title: string; subtitle: string; widthClass?: string }) {
  const { dashboardError, refreshDashboard } = useApp();
  return (
    <main className={`mx-auto ${widthClass} px-3 py-8 sm:px-5`}>
      {dashboardError ? (
        <ErrorBlock
          title="Couldn't load your dashboard"
          message={dashboardError}
          onRetry={() => void refreshDashboard().catch(() => {})}
        />
      ) : (
        <LoadingBlock title={title} subtitle={subtitle} />
      )}
    </main>
  );
}
