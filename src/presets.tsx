import { CalendarDays, ChevronRight } from 'lucide-react'

export function PackagePresets({ onChoose }: { onChoose: (nightsPerCity: number) => void }) {
  return <section className="presets" aria-labelledby="presets-title">
    <header><h2 id="presets-title">Start from a package template</h2><p>Each template fills in sample hotels and services. Review and change them before saving.</p></header>
    <div className="preset-grid">
      {[5, 7, 10].map(nights => <button className="preset panel" key={nights} onClick={() => onChoose(nights)}>
        <span className="tile-icon"><CalendarDays size={19}/></span>
        <span><strong>{nights * 2}-night package</strong><small>{nights} nights in each city</small></span>
        <ChevronRight size={17} aria-hidden="true"/>
      </button>)}
    </div>
  </section>
}
