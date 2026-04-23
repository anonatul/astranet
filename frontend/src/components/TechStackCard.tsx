import { Code, Server, Layout, Cloud, Database, Globe } from 'lucide-react';

const categoryIcons: Record<string, React.ElementType> = {
  Frontend: Code,
  Backend: Server,
  CMS: Layout,
  Server: Server,
  CDN: Cloud,
  Database: Database,
};

function confidenceBadge(confidence: string) {
  return confidence === 'high' 
    ? 'bg-green-500/20 text-green-400 border-green-500/30'
    : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
}

export function TechStackCard({ technologies = [] }: { technologies: any[] }) {
  if (technologies.length === 0) return null;
  
  const byCategory = technologies.reduce((acc, tech) => {
    const cat = tech.category || 'Other';
    (acc[cat] = acc[cat] || []).push(tech);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="card-dark p-6 mb-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-ink z-0" />
      <div className="hex-grid opacity-5 absolute inset-0" />
      
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-6">
          <Globe className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-mono font-bold text-white tracking-wider">TECHNOLOGY_STACK</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(byCategory).map(([category, techs]) => {
            const Icon = categoryIcons[category] || Code;
            const techList = techs as any[];
            return (
              <div key={category} className="bg-ink-50/30 rounded-xl border border-ink-200/20 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Icon className="w-4 h-4 text-ink-faint" />
                  <p className="text-xs font-mono text-ink-faint uppercase tracking-wider">{category}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {techList.map((tech: any) => (
                    <span 
                      key={tech.id || tech.name}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${confidenceBadge(tech.confidence)}`}
                      title={`Confidence: ${tech.confidence}`}
                    >
                      {tech.name}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}