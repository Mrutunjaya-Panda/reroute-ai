import Landing from './pages/Landing.jsx';
import Chat from './pages/Chat.jsx';
import Ops from './pages/Ops.jsx';

export default function App() {
  const path = location.pathname.replace(/\/$/, '');
  if (path === '/chat') return <Chat />;
  if (path === '/ops') return <Ops />;
  return <Landing />;
}
