import { Component, type ReactNode, useEffect } from 'react';
import { music, setSounds } from '../audio';
import { type Screen, useGame } from '../state/store';
import { Button, onColour, toast, ToastHost } from '../ui/kit';
import { BoxScreen } from '../ui/screens/BoxScreen';
import { CompareScreen } from '../ui/screens/CompareScreen';
import { DesignScreen } from '../ui/screens/DesignScreen';
import { DeviceScreen } from '../ui/screens/DeviceScreen';
import { HomeScreen } from '../ui/screens/HomeScreen';
import { SettingsScreen } from '../ui/screens/SettingsScreen';
import { UnboxScreen } from '../ui/screens/UnboxScreen';
import { WelcomeScreen } from '../ui/screens/WelcomeScreen';
import { StudioProvider, useStudio } from './studio';

export function App() {
  return (
    <Guard>
      <StudioProvider>
        <Look />
        <Sound />
        <Current />
        <ToastHost />
      </StudioProvider>
    </Guard>
  );
}

function show(screen: Screen): ReactNode {
  switch (screen.name) {
    case 'welcome':
      return <WelcomeScreen />;
    case 'home':
      return <HomeScreen />;
    case 'design':
      return <DesignScreen id={screen.id} />;
    case 'box':
      return <BoxScreen id={screen.id} />;
    case 'unbox':
      return <UnboxScreen id={screen.id} />;
    case 'device':
      return <DeviceScreen id={screen.id} />;
    case 'compare':
      return <CompareScreen ids={screen.ids} />;
    case 'settings':
      return <SettingsScreen />;
  }
}

function Current() {
  const screen = useGame((s) => s.stack.at(-1)!);
  const { error } = useStudio();
  return (
    <main className="screen" key={'id' in screen ? `${screen.name}:${screen.id}` : screen.name}>
      {error && (
        <p className="no-3d" role="alert">
          The 3D view could not start on this device. Closing other tabs or updating the browser may
          help.
        </p>
      )}
      {show(screen)}
    </main>
  );
}

/** Theme and company colour, on the root element where the kit expects them. */
function Look() {
  const theme = useGame((s) => s.settings.theme);
  const accent = useGame((s) => s.company?.colour);
  const quality = useGame((s) => s.settings.quality);
  const saveFailed = useGame((s) => s.saveFailed);
  const { studio } = useStudio();
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'auto' && system.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    system.addEventListener('change', apply);
    return () => system.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => {
    if (!accent) return;
    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--on-accent', onColour(accent));
  }, [accent]);
  useEffect(() => studio?.setQuality(quality), [studio, quality]);
  useEffect(() => {
    if (saveFailed)
      toast({
        text: 'This browser is not storing the game, so it will be lost when you close it.',
      });
  }, [saveFailed]);
  return null;
}

/** Browsers only allow sound after a tap, so music waits for the first one. */
function Sound() {
  const { music: on, musicVolume, track, sounds } = useGame((s) => s.settings);
  useEffect(() => setSounds(sounds), [sounds]);
  useEffect(() => music.setVolume(musicVolume), [musicVolume]);
  useEffect(() => {
    if (!on) {
      music.stop();
      return undefined;
    }
    const begin = () => {
      music.start();
      music.play(track);
      stopWaiting();
    };
    const stopWaiting = () => {
      removeEventListener('pointerup', begin);
      removeEventListener('keydown', begin);
    };
    if (music.now() || navigator.userActivation?.hasBeenActive) begin();
    else {
      addEventListener('pointerup', begin);
      addEventListener('keydown', begin);
    }
    return stopWaiting;
  }, [on, track]);
  return null;
}

/** If a screen breaks, the saved game is safe and one tap gets back home. */
class Guard extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  override componentDidCatch(error: unknown) {
    console.error(error);
  }
  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="broken" role="alert">
        <h1>Something went wrong</h1>
        <p>Your designs are saved.</p>
        <Button
          onClick={() => {
            useGame.setState((s) => ({ stack: [{ name: s.company ? 'home' : 'welcome' }] }));
            this.setState({ broken: false });
          }}
        >
          Go back
        </Button>
      </div>
    );
  }
}
