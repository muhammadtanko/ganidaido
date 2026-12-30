import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ClipboardList, Eye, FolderOpen, Handshake, Map, MessageSquare, ShieldCheck, type LucideIcon,
} from 'lucide-react';
import { PublicNav } from '../../components/layout/PublicNav';
import './landing.css';

const FEATURES: { icon: LucideIcon; tone: string; title: string; text: string; to?: string; cta?: string }[] = [
  { icon: FolderOpen, tone: 'blue', title: 'Project Register', text: 'Government and donor-funded projects in one place, with budget, funds released and spent, contractor and lead institution.' },
  { icon: ClipboardList, tone: 'green', title: 'Monthly Updates', text: 'Field officers report progress, challenges and people reached from their phones, ready for review before anything is published.' },
  { icon: ShieldCheck, tone: 'violet', title: 'Field Verification', text: 'Site visits confirm what is really on the ground. A project is only marked verified when there is evidence to show for it.' },
  { icon: MessageSquare, tone: 'amber', title: 'Community Feedback', text: 'Communities raise concerns and complaints that are followed up to closure. Sensitive concerns are handled in a restricted register.', to: '/public/feedback', cta: 'Send feedback' },
  { icon: Handshake, tone: 'rose', title: 'Stakeholder Commitments', text: 'Promises made by institutions and leaders are recorded with a due date and followed until there is proof they were kept.' },
  { icon: Map, tone: 'teal', title: 'LGA Performance', text: 'See how all 23 Local Government Areas of Kaduna State are doing, on a map and side by side.', to: '/public/lga-dashboard', cta: 'Open the LGA dashboard' },
];

const PARTNERS = [
  { src: '/e-CAPH%20%20Logo(Transparent).png', alt: 'e-CAPH', className: 'partner-ecaph' },
  { src: '/budget&planning.jpeg', alt: 'Kaduna State Planning and Budget Commission', className: 'partner-pbc' },
  { src: '/malala.jpeg', alt: 'Supported by Malala Fund', className: 'partner-malala' },
];

/** The home page, for visitors and signed-in staff alike. */
export function LandingPage() {
  // The router doesn't scroll to #sections by itself.
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo(0, 0);
  }, [hash, key]);

  return (
    <div className="landing">
      <PublicNav />

      <main className="landing-main">
        <section className="landing-hero">
          <span className="landing-eyebrow"><Eye size={14} /> Gani da Ido · Eyes on the Ground</span>
          <h1>Follow every public project from <em>budget to delivery.</em></h1>
          <p>
            Gani da Ido shows what was budgeted, what was released and spent, and what was actually delivered
            in Kaduna State, so that communities, government and partners work from the same facts.
          </p>
        </section>

        <section className="landing-grid" id="features" aria-label="What the tracker does">
          {FEATURES.map(({ icon: Icon, tone, title, text, to, cta }) => (
            <article key={title} className="landing-card">
              <span className={`landing-icon tone-${tone}`}><Icon size={22} /></span>
              <h2>{title}</h2>
              <p>{text}</p>
              {to && <Link to={to} className="landing-card-link">{cta} →</Link>}
            </article>
          ))}
        </section>

        <section className="landing-partners" id="partners" aria-labelledby="partners-title">
          <h2 id="partners-title">Our partners</h2>
          <div className="partner-row">
            {PARTNERS.map(p => (
              <div key={p.alt} className={`partner ${p.className}`}>
                <div className="partner-crop"><img src={p.src} alt={p.alt} /></div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        Published by e-CAPH under the PAF-GSE Kaduna Project, with support from Malala Fund.
        The public tracker shows only approved, published information.
      </footer>
    </div>
  );
}
