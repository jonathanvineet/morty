import { Animated, StyleSheet } from 'react-native';

/**
 * One eye, drawn entirely with Views.
 *
 * Anatomy (inside an overflow-hidden rounded container):
 *   - sclera:     the container itself, a tall soft-white rounded rect
 *   - pupil:      big dark circle with two light catch-lights (the "cute")
 *   - happy mask: a black circle parked below the eye; sliding it up hides
 *                 the lower half and leaves an upward arch (^ ^)
 *   - sleepy lid: a black slab parked above the eye; sliding it down gives
 *                 heavy, half-closed lids
 *
 * Blinking scales the whole container flat on Y, which naturally squashes
 * everything inside with it.
 *
 * Purely presentational: all Animated values are owned by <Eyes />.
 */
export default function Eye({ side, width, height, blink, pupil, happy, sleepy }) {
  const pupilSize = width * 0.55;
  const highlightSize = pupilSize * 0.3;

  // Happy: round black mask rises from below to carve the arch.
  const maskSize = width * 2;
  const happyRise = happy.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -height * 0.62],
  });

  // Sleepy: flat lid slides down over the top of the eye.
  const lidDrop = sleepy.interpolate({
    inputRange: [0, 1],
    outputRange: [0, height * 0.58],
  });

  // Pupils react to mood too: lift a little when happy, sag when sleepy.
  const pupilY = Animated.add(
    pupil.y,
    Animated.add(
      happy.interpolate({ inputRange: [0, 1], outputRange: [0, -height * 0.08] }),
      sleepy.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.1] })
    )
  );

  return (
    <Animated.View
      style={[
        styles.eye,
        {
          width,
          height,
          borderRadius: width * 0.48,
          transform: [{ scaleY: blink }],
        },
      ]}
    >
      {/* Pupil with catch-lights, mirrored per side so both eyes match. */}
      <Animated.View
        style={[
          styles.pupil,
          {
            width: pupilSize,
            height: pupilSize,
            borderRadius: pupilSize / 2,
            transform: [{ translateX: pupil.x }, { translateY: pupilY }],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.highlight,
            {
              width: highlightSize,
              height: highlightSize,
              borderRadius: highlightSize / 2,
              top: pupilSize * 0.16,
              [side === 'left' ? 'left' : 'right']: pupilSize * 0.18,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.highlight,
            {
              width: highlightSize * 0.45,
              height: highlightSize * 0.45,
              borderRadius: highlightSize * 0.25,
              bottom: pupilSize * 0.2,
              [side === 'left' ? 'right' : 'left']: pupilSize * 0.24,
              opacity: 0.7,
            },
          ]}
        />
      </Animated.View>

      {/* Happy arch mask (starts fully below the eye). */}
      <Animated.View
        style={[
          styles.mask,
          {
            width: maskSize,
            height: maskSize,
            borderRadius: maskSize / 2,
            left: (width - maskSize) / 2,
            top: height,
            transform: [{ translateY: happyRise }],
          },
        ]}
      />

      {/* Sleepy upper lid (starts fully above the eye). */}
      <Animated.View
        style={[
          styles.mask,
          {
            width: width * 1.4,
            height,
            left: -width * 0.2,
            top: -height,
            borderBottomLeftRadius: width * 0.7,
            borderBottomRightRadius: width * 0.7,
            transform: [{ translateY: lidDrop }],
          },
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  eye: {
    backgroundColor: '#EAF6FF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pupil: {
    backgroundColor: '#101828',
  },
  highlight: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  mask: {
    position: 'absolute',
    backgroundColor: '#000000',
  },
});
