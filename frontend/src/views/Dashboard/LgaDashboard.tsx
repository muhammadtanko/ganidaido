import { useDataStore } from '../../store/DataStore';
import { computeLgaStats } from '../../utils/lgaStats';
import { LgaOverview } from './LgaOverview';

export function LgaDashboard() {
  const { state } = useDataStore();
  const rows = computeLgaStats({ ...state, feedback: state.feedback.filter(f => !f.isSafeguarding) });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">LGA Performance Dashboard</h1>
        <p className="page-subtitle">Project delivery across Kaduna's 23 local government areas</p>
      </div>
      <LgaOverview rows={rows} projectPath="/projects"
        inactiveNote="No projects registered for these LGAs. Consider whether interventions exist and have not been entered, or whether coverage is genuinely absent." />
    </div>
  );
}
