import { Smartphone, Tv } from 'lucide-react';
import { t } from '../i18n';
import { Logo, Screen } from '../ui/common';
import { guessLang } from './PlayerApp';

export default function StartChoice() {
  const lang = guessLang();
  return (
    <Screen dir={lang === 'ar' ? 'rtl' : 'ltr'} className="flex h-[100dvh] flex-col items-center justify-center gap-6 p-6 text-center">
      <Logo />
      <div className="text-lg text-white/70">{t(lang, 'tagline')}</div>
      <button className="btn btn-primary w-full max-w-xs py-4 text-2xl" onClick={() => (location.hash = '#/join')}>
        <Smartphone /> {t(lang, 'joinOnPhone')}
      </button>
      <button className="btn btn-ghost w-full max-w-xs py-3 text-lg" onClick={() => (location.hash = '#/host')}>
        <Tv size={20} /> {t(lang, 'hostScreen')}
      </button>
    </Screen>
  );
}
