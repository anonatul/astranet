interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export default function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="text-center py-16 animate-fade-in">
      {icon && (
        <div className="mx-auto w-12 h-12 bg-cream-100 rounded-2xl flex items-center justify-center text-ink-muted mb-5 shadow-sm">
          {icon}
        </div>
      )}
      <h3 className="text-base font-display font-semibold text-ink">{title}</h3>
      <p className="text-sm text-ink-muted mt-2 max-w-sm mx-auto leading-relaxed">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
