/** Empty outlet for shell review only. No toolbar, data grid or business controls yet. */
export function ShellPage({ title }: { title: 'Stores' | 'Store Visits' | 'Users' }) {
  return (
    <section className="shell-page" aria-label={title}>
      <h1 className="page-title">{title}</h1>
      <div className="page-body" />
    </section>
  );
}
