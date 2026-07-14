import { Animated, StyleSheet, View } from 'react-native';

/**
 * One eye, drawn entirely with Views.
 *
 * Anatomy:
 *   - wrapper:    un-clipped, so the blush can sit outside the eyeball
 *   - sclera:     tall soft-white rounded rect (overflow hidden), the eyeball
 *   - pupil:      oversized dark circle — big pupils read as "adorable"
 *   - catch-lights: one big + one small white sparkle, mirrored per side
 *   - happy mask: black circle parked below; sliding it up leaves an arch (^ ^)
 *   - sleepy lid: black slab parked above; sliding it down gives heavy lids
 *   - blush:      soft pink oval under the eye that glows brighter when happy
 *
 * Blinking squashes the eyeball on Y while bulging it slightly on X
 * (squash-and-stretch), which feels much more alive than a flat scale.
 *
 * Purely presentational: all Animated values are owned by <Eyes />.
 */
export default function Eye({ side, width, height, blink, pupil, happy, sleepy }) {
  const pupilSize = width * 0.62;
  const highlightSize = pupilSize * 0.38;

  // Squash-and-stretch: as the lid closes (scaleY -> 0), bulge X a touch.
  const squashX = blink.interpolate({
    inputRange: [0.06, 1],
    outputRange: [1.08, 1],
  });

  // A tiny excited "pop" of the whole eyeball when happy.
  const happyPop = happy.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });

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

  // Blush: always faintly there, blooming when happy, fading when sleepy.
  const blushOpacity = Animated.add(
    happy.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.85] }),
    sleepy.interpolate({ inputRange: [0, 1], outputRange: [0, -0.2] })
  );
  const blushWidth = width * 0.62;
  const blushHeight = height * 0.14;

  return (
    <View style={styles.wrapper}>
      <Animated.View
        style={[
          styles.eye,
          {
            width,
            height,
            borderRadius: width * 0.5,
            transform: [{ scaleY: blink }, { scaleX: squashX }, { scale: happyPop }],
          },
        ]}
      >
        {/* Oversized pupil with sparkly catch-lights, mirrored per side. */}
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
          {/* Softer inner iris ring so the pupil isn't a flat disc. */}
          <View
            style={[
              styles.iris,
              {
                width: pupilSize * 0.78,
                height: pupilSize * 0.78,
                borderRadius: pupilSize * 0.39,
              },
            ]}
          />
          {/* Big anime sparkle. */}
          <Animated.View
            style={[
              styles.highlight,
              {
                width: highlightSize,
                height: highlightSize,
                borderRadius: highlightSize / 2,
                top: pupilSize * 0.12,
                [side === 'left' ? 'left' : 'right']: pupilSize * 0.14,
              },
            ]}
          />
          {/* Little companion sparkle. */}
          <Animated.View
            style={[
              styles.highlight,
              {
                width: highlightSize * 0.4,
                height: highlightSize * 0.4,
                borderRadius: highlightSize * 0.2,
                bottom: pupilSize * 0.18,
                [side === 'left' ? 'right' : 'left']: pupilSize * 0.22,
                opacity: 0.85,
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

      {/* Blush cheek, nudged outward so the face reads left/right. */}
      <Animated.View
        style={[
          styles.blush,
          {
            width: blushWidth,
            height: blushHeight,
            borderRadius: blushHeight / 2,
            marginTop: height * 0.06,
            opacity: blushOpacity,
            alignSelf: side === 'left' ? 'flex-start' : 'flex-end',
            [side === 'left' ? 'marginLeft' : 'marginRight']: -width * 0.12,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  eye: {
    backgroundColor: '#EAF6FF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pupil: {
    backgroundColor: '#131F38',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iris: {
    position: 'absolute',
    backgroundColor: '#1D2E52',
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
