export default function InstructorProfileLoading() {
  return (
    <div className="min-h-screen animate-pulse">
      <div className="h-64 bg-surface-container-low" />
      <div className="mx-auto max-w-6xl space-y-6 px-6 py-10">
        <div className="h-40 rounded-2xl bg-surface-container-high" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-72 rounded-2xl bg-surface-container-high" />
          ))}
        </div>
      </div>
    </div>
  );
}
