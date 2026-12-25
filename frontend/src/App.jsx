import { useEffect, useState } from 'react';
import Landing from './pages/Landing.jsx';
import Chat from './pages/Chat.jsx';
import Ops from './pages/Ops.jsx';

export default function App() {
  const [path, setPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function navigate(nextPath) {
    if (nextPath !== path) {
      window.history.pushState({}, '', nextPath);
      setPath(nextPath);
    }
  }

  if (path.startsWith('/chat')) return <Chat navigate={navigate} />;
  if (path.startsWith('/ops')) return <Ops navigate={navigate} />;
  return <Landing navigate={navigate} />;
}
