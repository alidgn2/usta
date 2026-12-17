import mark from '../assets/mark.png';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';

const duration = 1220;
const size = 108;
const unit = size / 48;
const stroke = 3.2 * unit;
const copper = '#efaf80';
const nameTop = size + 10;

// Same 48-unit coordinates as BrandMark on the web. Keep the moving tip
// aligned with the two strokes as they grow from the left eave.
const roof = [
  { x: 7, y: 21, dx: 16.8, dy: -14, start: 38, end: 212 },
  { x: 23.8, y: 7, dx: 17.2, dy: 14, start: 212, end: 376 },
];

export function LaunchIntro() {
  const time = useRef(new Animated.Value(0)).current;
  const [finished, setFinished] = useState(false);
  const [nameWidth, setNameWidth] = useState(0);

  // Never leave the app covered if layout or the OS accessibility check stalls.
  useEffect(() => {
    if (finished) return;
    const fallback = setTimeout(() => setFinished(true), duration + 1500);
    return () => clearTimeout(fallback);
  }, [finished]);

  const ready = nameWidth > 0 && !finished;
  useEffect(() => {
    if (!ready) return;
    let active = true;
    const animation = Animated.timing(time, {
      toValue: duration,
      duration,
      easing: Easing.linear,
      isInteraction: false,
      useNativeDriver: true,
    });
    const finish = () => {
      if (active) setFinished(true);
    };
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduced) => {
      if (reduced) finish();
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active) return;
      if (reduced) finish();
      else animation.start(finish);
    }, finish);
    return () => {
      active = false;
      motion.remove();
      animation.stop();
    };
  }, [ready, time]);

  if (finished) return null;
  const track = (inputRange: number[], outputRange: number[]) =>
    time.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const tipTiming = [38, 212, 376, 440, 504, 574, 648, 722, 786];
  const landing = nameTop + 30;
  const right = nameWidth / 2 - 4;
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.cover, { opacity: track([1010, duration], [1, 0]) }]}
    >
      <StatusBar barStyle="light-content" />
      <Pressable accessible={false} style={styles.center} onPress={() => setFinished(true)}>
        <View style={styles.stage}>
          <View style={styles.mark}>
            {roof.map(({ x, y, dx, dy, start, end }) => (
              <View
                key={x}
                style={{
                  position: 'absolute',
                  top: y * unit,
                  left: x * unit,
                  width: Math.hypot(dx, dy) * unit,
                  height: 0,
                  transformOrigin: 'left center',
                  transform: [{ rotate: Math.atan2(dy, dx) + 'rad' }],
                }}
              >
                <Animated.View
                  style={{
                    top: -stroke / 2,
                    height: stroke,
                    borderRadius: stroke / 2,
                    backgroundColor: 'white',
                    marginHorizontal: -stroke / 2,
                    transformOrigin: 'left center',
                    opacity: track([start, start + 15], [0, 1]),
                    transform: [{ scaleX: track([start, end], [0, 1]) }],
                  }}
                />
              </View>
            ))}
            <Animated.Image
              source={mark}
              fadeDuration={0}
              style={[
                StyleSheet.absoluteFill,
                { width: size, height: size, opacity: track([370, 540], [0, 1]) },
              ]}
            />
          </View>
          <Animated.View
            style={{
              position: 'absolute',
              top: nameTop,
              paddingRight: 12,
              opacity: track([400, 600], [0, 1]),
              transform: [{ translateY: track([400, 520, 600], [13, 2, 0]) }],
            }}
            onLayout={(e) => setNameWidth(e.nativeEvent.layout.width)}
          >
            <Text allowFontScaling={false} style={styles.word}>
              PRISKOČI
            </Text>
          </Animated.View>
          <Animated.View
            style={[
              styles.dot,
              {
                opacity: track([0, 45], [0, 1]),
                transform: [
                  {
                    translateX: track(tipTiming, [
                      -17 * unit,
                      -0.2 * unit,
                      17 * unit,
                      54,
                      66,
                      right - 3,
                      right,
                      right,
                      right,
                    ]),
                  },
                  {
                    translateY: track(tipTiming, [
                      21 * unit,
                      7 * unit,
                      21 * unit,
                      57,
                      78,
                      111,
                      landing,
                      landing - 5,
                      landing,
                    ]),
                  },
                  { scale: track([0, 55, 376, 648, 722, 786], [0.3, 1.08, 1, 1.18, 0.94, 1]) },
                ],
              },
            ]}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: '#264e41', zIndex: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stage: { width: '100%', height: nameTop + 44, alignItems: 'center', marginBottom: 28 },
  mark: { width: size, height: size },
  dot: {
    position: 'absolute',
    top: -4,
    left: '50%',
    marginLeft: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: copper,
  },
  word: {
    fontWeight: '900',
    fontSize: 34,
    letterSpacing: -1.25,
    lineHeight: 44,
    includeFontPadding: false,
    color: 'white',
  },
});
