import { Outlet } from 'react-router-dom';
import { PublicNav } from '../../components/layout/PublicNav';

/** Shell for the citizen-facing site. Works without signing in. */
export function PublicLayout() {
  return (
    <div className="public-shell">
      <PublicNav />
      <main className="public-main">
        <Outlet />
      </main>
      <footer className="public-footer">
        Published by e-CAPH under the PAF-GSE Kaduna Project, with support from Malala Fund.
        Only approved, published information is shown. Personal details and safeguarding cases are never published.
      </footer>
    </div>
  );
}
