export default function SettingsLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-3 w-24 rounded bg-surface-container-high" />
        <div className="h-10 w-48 rounded bg-surface-container-high" />
        <div className="h-4 w-72 rounded bg-surface-container-high" />
      </div>
      <div className="h-12 rounded-xl bg-surface-container-high" />
      <div className="h-64 max-w-xl rounded-xl bg-surface-container-high" />
    </div>
  );
}
