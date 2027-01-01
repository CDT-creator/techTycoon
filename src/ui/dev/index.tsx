import { lazy, Suspense, useEffect } from 'react';
import { isTest, keepMark } from '../../state/dev';
import { useGame } from '../../state/store';
import './testCompany.css';

/**
 * Dev mode is for the maker of the game. Everything behind these two imports is left out of a build
 * for the shops: Vite writes the condition as `false` there, and what nobody asks for is not packed.
 * `check-shop.mjs` looks whether that worked. The condition has to stay here, beside the imports.
 *
 * It is there while developing, in tests, in the preview that `npm run build:preview` makes, and in the
 * Android app for the maker (`npm run android:test`).
 */
const HERE =
  import.meta.env.DEV || import.meta.env.MODE === 'single' || import.meta.env.MODE === 'app-test';
const Tools = HERE ? lazy(() => import('./Tools')) : null;
const Entry = HERE ? lazy(() => import('./Entry')) : null;

/** Put this once in the app. In a build for the shops it only says that a company is a test company. */
export function DevMode() {
  const test = useGame(isTest);
  useEffect(() => keepMark(useGame), []);
  if (Tools)
    return (
      <Suspense fallback={null}>
        <Tools />
      </Suspense>
    );
  return test ? <p className="test-company">Test company</p> : null;
}

/** The way in, for the settings. Nothing at all in a build for the shops. */
export const DevEntry = () =>
  Entry && (
    <Suspense fallback={null}>
      <Entry />
    </Suspense>
  );
