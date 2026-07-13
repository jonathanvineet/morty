import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import Eyes from './Eyes';

/** Max gap between two taps to count as a double tap (ms). */
const DOUBLE_TAP_MS = 280;
/** How long the happy expression lasts (ms). */
const HAPPY_MS = 2000;
/** How long the sleepy expression lasts (ms). */
const SLEEPY_MS = 3000;

/**
 * The full-screen face.
 *
 * Owns the interaction layer and the current "mood":
 *   - single tap  -> immediate blink
 *   - double tap  -> happy (arched eyes) for 2 s
 *   - long press  -> sleepy (drooping lids) for 3 s
 *
 * The animation itself lives in <Eyes />; this component only tells it
 * what mood to be in and when to force a blink.
 */
export default function Face() {
  // 'neutral' | 'happy' | 'sleepy'
  const [expression, setExpression] = useState('neutral');
  // Monotonic counter; every increment asks Eyes for one immediate blink.
  const [blinkSignal, setBlinkSignal] = useState(0);

  const singleTapTimer = useRef(null);
  const expressionTimer = useRef(null);
  const lastTapAt = useRef(0);

  // Clear all pending timers on unmount so nothing fires on a dead component.
  useEffect(() => {
    return () => {
      clearTimeout(singleTapTimer.current);
      clearTimeout(expressionTimer.current);
    };
  }, []);

  /** Enter a mood and automatically fall back to neutral afterwards. */
  const setTimedExpression = useCallback((mood, durationMs) => {
    clearTimeout(expressionTimer.current);
    setExpression(mood);
    expressionTimer.current = setTimeout(() => setExpression('neutral'), durationMs);
  }, []);

  const handlePress = useCallback(() => {
    const now = Date.now();

    if (now - lastTapAt.current < DOUBLE_TAP_MS) {
      // Second tap of a double tap: cancel the pending blink, go happy.
      lastTapAt.current = 0;
      clearTimeout(singleTapTimer.current);
      setTimedExpression('happy', HAPPY_MS);
      return;
    }

    // Possible first tap of a double tap: wait briefly before blinking so a
    // quick second tap can upgrade the gesture to "happy".
    lastTapAt.current = now;
    singleTapTimer.current = setTimeout(() => {
      setBlinkSignal((n) => n + 1);
    }, DOUBLE_TAP_MS);
  }, [setTimedExpression]);

  const handleLongPress = useCallback(() => {
    clearTimeout(singleTapTimer.current);
    setTimedExpression('sleepy', SLEEPY_MS);
  }, [setTimedExpression]);

  return (
    <Pressable
      style={styles.face}
      onPress={handlePress}
      onLongPress={handleLongPress}
      delayLongPress={450}
      android_disableSound
    >
      <Eyes expression={expression} blinkSignal={blinkSignal} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
