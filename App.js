import { useEffect } from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';

import Face from './components/Face';

/**
 * Robot face app entry point.
 *
 * Keeps the shell as thin as possible: hides all Android system UI for a
 * fully immersive display, then hands everything over to <Face />.
 */
export default function App() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    // Hide the navigation bar; a swipe from the edge reveals it briefly.
    NavigationBar.setVisibilityAsync('hidden').catch(() => {
      // Non-fatal: some devices/launchers refuse immersive mode.
    });
  }, []);

  return (
    <>
      <StatusBar hidden />
      <Face />
    </>
  );
}
