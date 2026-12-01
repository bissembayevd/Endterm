import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';

export default function About() {
  return <>
    <PageHeader title="About CS2 Arena" description="A university project for exploring Counter-Strike 2 teams, players, matches and tournaments." />
    <section className="section-card" aria-labelledby="about-rosters">
      <h2 id="about-rosters">Explore the directory</h2>
      <p>Browse the public player catalog and free-agent list. Sign in to create private rosters and track their available slots on your dashboard.</p>
      <Link className="text-link" to="/players">Browse players →</Link>
    </section>
  </>;
}
