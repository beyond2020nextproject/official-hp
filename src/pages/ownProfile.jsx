import { useOutletContext } from 'react-router-dom';
import SelfProfileEditor from '../components/SelfProfileEditor';

export default function OwnProfile() {
  const { member } = useOutletContext();
  return <SelfProfileEditor member={member} />;
}
