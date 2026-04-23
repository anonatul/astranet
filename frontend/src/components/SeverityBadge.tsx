export default function SeverityBadge({ severity }: { severity: string }) {
  const normalized = severity.toLowerCase();
  
  // Use the predefined CSS classes from index.css
  let colorClass = 'severity-info';
  
  switch (normalized) {
    case 'critical':
      colorClass = 'severity-critical';
      break;
    case 'high':
      colorClass = 'severity-high';
      break;
    case 'medium':
      colorClass = 'severity-medium';
      break;
    case 'low':
      colorClass = 'severity-low';
      break;
  }

  return (
    <span className={`severity-badge ${colorClass}`}>
      {severity}
    </span>
  );
}
