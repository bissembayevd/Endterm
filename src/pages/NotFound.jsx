import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';

export default function NotFound() {
  return <>
    <PageHeader title="404 · Page not found" description="The requested page does not exist." />
    <Link className="button" to="/">Back to Home</Link>
  </>;
}
