import { Link } from 'react-router';
import { Card } from '../components/ui/Card';

export function NotFoundPage() {
  return (
    <Card>
      <h1>That table isn't here</h1>
      <p>The page you asked for does not exist.</p>
      <Link to="/">Back to PLAYROOM</Link>
    </Card>
  );
}
