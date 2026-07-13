import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions } from 'react-native';

import Eye from './Eye';

/**
 * The pair of eyes and the "brain" driving them.
 *
 * All idle behaviour lives here and runs forever:
 *   - automatic blinking every 3–6 s (sometimes a quick double blink)
 *   - pupils drifting in small random steps so they are never still
 *   - occasional deliberate glances left / right / up / down
 *   - a gentle whole-face bob, like breathing
 *
 * Both eyes share the same Animated values, so they blink and look around
 * in perfect sync — which reads as one creature, not two.
 *
 * Every timer is tracked and every recursive animation checks `alive`
 * before rescheduling, so unmounting leaks nothing.
 */
export default function Eyes({ expression, blinkSignal }) {
  const { width, height } = useWindowDimensions();

  // Size everything off the short screen edge so the face fills a landscape
  // phone nicely regardless of resolution.
  const eyeHeight = Math.min(height * 0.62, width * 0.34);
  const eyeWidth = eyeHeight * 0.8;
  const gap = eyeWidth * 0.42;

  // How far pupils may travel from center during a big glance.
  const travel = useMemo(
    () => ({ x: eyeWidth * 0.22, y: eyeHeight * 0.16 }),
    [eyeWidth, eyeHeight]
  );

  // --- Shared animated state -------------------------------------------
  const blink = useRef(new Animated.Value(1)).current; // eyelid openness (scaleY)
  const pupil = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const happy = useRef(new Animated.Value(0)).current; // 0 neutral -> 1 arched
  const sleepy = useRef(new Animated.Value(0)).current; // 0 awake  -> 1 drooping
  const bob = useRef(new Animated.Value(0)).current; // breathing offset

  // Liveness guard for everything scheduled recursively.
  const alive = useRef(true);
  const timers = useRef([]);

  /** setTimeout that is remembered so unmount can clear it. */
  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  };

  const rand = (min, max) => min + Math.random() * (max - min);

  // --- One blink (shared by the auto loop and tap-to-blink) -------------
  const playBlink = (thenDoubleChance = 0.25) => {
    Animated.sequence([
      Animated.timing(blink, {
        toValue: 0.06,
        duration: 90,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(blink, {
        toValue: 1,
        duration: 150,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      // Sometimes follow up with a quick second blink — very lifelike.
      if (finished && alive.current && Math.random() < thenDoubleChance) {
        later(() => playBlink(0), 140);
      }
    });
  };

  // --- Idle loops --------------------------------------------------------
  useEffect(() => {
    alive.current = true;

    // 1) Auto blink every 3–6 seconds.
    const scheduleBlink = () => {
      later(() => {
        if (!alive.current) return;
        playBlink();
        scheduleBlink();
      }, rand(3000, 6000));
    };

    // 2) Pupil movement: mostly tiny drifts, occasionally a real glance.
    const scheduleMove = () => {
      later(() => {
        if (!alive.current) return;

        if (Math.random() < 0.22) {
          // Deliberate glance toward one edge, hold it, then re-center.
          const dir = ['left', 'right', 'up', 'down'][Math.floor(Math.random() * 4)];
          const to = {
            left: { x: -travel.x, y: rand(-0.2, 0.2) * travel.y },
            right: { x: travel.x, y: rand(-0.2, 0.2) * travel.y },
            up: { x: rand(-0.3, 0.3) * travel.x, y: -travel.y },
            down: { x: rand(-0.3, 0.3) * travel.x, y: travel.y },
          }[dir];

          Animated.sequence([
            Animated.timing(pupil, {
              toValue: to,
              duration: 260,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.delay(rand(600, 1200)),
            Animated.timing(pupil, {
              toValue: { x: 0, y: 0 },
              duration: 380,
              easing: Easing.inOut(Easing.cubic),
              useNativeDriver: true,
            }),
          ]).start(() => alive.current && scheduleMove());
        } else {
          // Small wandering drift around center — keeps the face alive.
          Animated.timing(pupil, {
            toValue: {
              x: rand(-0.35, 0.35) * travel.x,
              y: rand(-0.35, 0.35) * travel.y,
            },
            duration: rand(500, 1100),
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }).start(() => alive.current && scheduleMove());
        }
      }, rand(700, 2400));
    };

    // 3) Slow breathing bob so the face is never frozen between moves.
    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    breathe.start();

    scheduleBlink();
    scheduleMove();

    return () => {
      alive.current = false;
      timers.current.forEach(clearTimeout);
      timers.current = [];
      breathe.stop();
      blink.stopAnimation();
      pupil.stopAnimation();
    };
    // Animated values are stable refs; travel changes only on rotation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travel]);

  // --- Reactions to the outside world ------------------------------------
  // Tap: blink right now (skip the initial render).
  useEffect(() => {
    if (blinkSignal > 0) playBlink(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blinkSignal]);

  // Mood changes: morph the eyelid shapes.
  useEffect(() => {
    Animated.parallel([
      Animated.timing(happy, {
        toValue: expression === 'happy' ? 1 : 0,
        duration: 220,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }),
      Animated.timing(sleepy, {
        toValue: expression === 'sleepy' ? 1 : 0,
        duration: expression === 'sleepy' ? 600 : 350,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expression]);

  const bobTranslate = bob.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -3],
  });

  return (
    <Animated.View style={[styles.row, { transform: [{ translateY: bobTranslate }] }]}>
      <Eye
        side="left"
        width={eyeWidth}
        height={eyeHeight}
        blink={blink}
        pupil={pupil}
        happy={happy}
        sleepy={sleepy}
      />
      <Animated.View style={{ width: gap }} />
      <Eye
        side="right"
        width={eyeWidth}
        height={eyeHeight}
        blink={blink}
        pupil={pupil}
        happy={happy}
        sleepy={sleepy}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
