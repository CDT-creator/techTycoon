import { Component, type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { music, setSounds, withSounds } from '../audio';
import { type Screen, useGame } from '../state/store';
import { clearToast, toast, ToastHost, wearAccent } from '../ui/kit';
import { focusIfLost } from '../ui/kit/shared';
import { DevMode } from '../ui/dev';
import { Backroom } from '../ui/lab/Backroom';
import { ClaimsScreen, DoubtScreen, HandsScreen } from '../ui/hands/screens';
import { NewsScreen } from '../ui/home/news/NewsScreen';
import { BoxScreen } from '../ui/screens/BoxScreen';
import { CompareScreen } from '../ui/screens/CompareScreen';
import { DeviceScreen } from '../ui/screens/DeviceScreen';
import { HomeScreen } from '../ui/screens/HomeScreen';
import { LabScreen } from '../ui/screens/LabScreen';
import { LaunchScreen } from '../ui/screens/LaunchScreen';
import { ProductScreen } from '../ui/screens/ProductScreen';
import { ProjectScreen } from '../ui/screens/ProjectScreen';
import { SettingsScreen } from '../ui/screens/SettingsScreen';
import { UnboxScreen } from '../ui/screens/UnboxScreen';
import { WelcomeScreen } from '../ui/screens/WelcomeScreen';
import { SaveNotices } from '../ui/saves';
import { useBackButton } from './back';
import { Broken } from './Broken';
import { buzzWith, setBuzzing } from './buzz';
import { stopWhenLeaving } from './clock';
import { Frame } from './Frame';
import { NoPicture } from './NoPicture';
import { StudioProvider, useStudio } from './studio';

export function App() {
  return (
    <Guard>
      <Frame>
        <StudioProvider behind={<Backroom />}>
          <Look />
          <Sound />
          <Current />
          <NoPicture />
          <ToastHost />
          <SaveNotices />
          <DevMode />
        </StudioProvider>
      </Frame>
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
      return <LabScreen id={screen.id} />;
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
    case 'prototype':
    case 'lab':
    case 'sample':
    case 'price':
    case 'plan':
      return <ProjectScreen stop={screen.name} />;
    case 'launch':
      return <LaunchScreen id={screen.id} />;
    case 'product':
      return <ProductScreen id={screen.id} />;
    case 'news':
      return <NewsScreen year={screen.year} />;
    case 'hands':
      return <HandsScreen id={screen.id} />;
    case 'claims':
      return <ClaimsScreen id={screen.id} />;
    case 'doubt':
      return <DoubtScreen id={screen.id} />;
    default:
      return screen satisfies never;
  }
}

const { back } = useGame.getState();

function Current() {
  const screen = useGame((s) => s.stack.at(-1)!);
  const deep = useGame((s) => s.stack.length > 1);
  useBackButton(deep ? back : null);
  const key = 'id' in screen ? `${screen.name}:${screen.id}` : screen.name;
  const main = useRef<HTMLElement>(null);
  const last = useRef(key);
  useEffect(() => {
    // The button that led here is gone, and the focus with it. The first screen follows nothing.
    const heading = key !== last.current && main.current!.querySelector<HTMLElement>('h1, h2');
    last.current = key;
    if (heading) focusIfLost(heading);
  }, [key]);
  useEffect(stopWhenLeaving, []);
  // At once, so a message about the change itself, said right after it, stays.
  useEffect(
    () =>
      useGame.subscribe((now, was) => void (now.stack.at(-1) !== was.stack.at(-1) && clearToast())),
    [],
  );
  return (
    <main ref={main} className="screen" key={key}>
      {show(screen)}
    </main>
  );
}

/** The look of the place and the company colour, on the root element where the kit expects them. */
function Look() {
  // Only the opening keeps the bright photo set. Everything after it is deep.
  const bright = useGame((s) => s.stack.at(-1)?.name === 'welcome');
  const accent = useGame((s) => s.company?.colour);
  const quality = useGame((s) => s.settings.quality);
  const saveFailed = useGame((s) => s.saveFailed);
  const { studio } = useStudio();
  useLayoutEffect(() => {
    document.documentElement.dataset.look = bright ? 'bright' : 'deep';
  }, [bright]);
  useEffect(() => {
    if (accent) wearAccent(accent);
  }, [accent]);
  useEffect(() => studio?.setQuality(quality), [studio, quality]);
  useEffect(() => {
    if (saveFailed)
      toast({
        text: 'Nothing can be stored here, so the game will be lost when you close it.',
      });
  }, [saveFailed]);
  return null;
}

/** Browsers only allow sound after a tap, so music waits for the first one. */
function Sound() {
  const { music: on, musicVolume, track, sounds, buzzes } = useGame((s) => s.settings);
  useEffect(() => setSounds(sounds), [sounds]);
  useEffect(() => setBuzzing(buzzes), [buzzes]);
  useEffect(() => withSounds(buzzWith), []);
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
class Guard extends Component<{ children: ReactNode }, { broken: boolean; times: number }> {
  override state = { broken: false, times: 0 };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  override componentDidCatch(error: unknown) {
    console.error(error);
    this.setState((s) => ({ times: s.times + 1 }));
  }
  override render() {
    if (!this.state.broken) return this.props.children;
    return <Broken times={this.state.times} onRetry={() => this.setState({ broken: false })} />;
  }
}
