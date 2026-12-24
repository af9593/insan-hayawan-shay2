import { useEffect, useState } from 'react';
import HostApp from './host/HostApp';
import { isRoomCode } from './lib/ids';
import PlayerApp from './player/PlayerApp';
import StartChoice from './player/StartChoice';

function parse(hash: string): { view: 'host' | 'join' | 'choice'; code?: string } {
  const h = hash.replace(/^#\/?/, '');
  if (h.startsWith('join')) {
    const code = h.split('/')[1]?.toUpperCase();
    return { view: 'join', code: code && isRoomCode(code) ? code : undefined };
  }
  if (h === 'host') return { view: 'host' };
  // Phones landing on the bare link get a choice; big screens host.
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  return { view: small ? 'choice' : 'host' };
}

export default function App() {
  const [route, setRoute] = useState(() => parse(location.hash));
  useEffect(() => {
    const on = () => setRoute(parse(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  if (route.view === 'host') return <HostApp />;
  if (route.view === 'join') return <PlayerApp code={route.code} />;
  return <StartChoice />;
}
