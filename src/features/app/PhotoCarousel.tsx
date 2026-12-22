import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '../../components/icons/Icon';

const SWIPE_DISTANCE = 45;
const TAP_SLOP = 10;

/**
 * Fotos de um perfil, ocupando todo o espaço do pai.
 *
 * Tocar na metade direita avança e na esquerda volta. Com `swipeable`
 * também dá para deslizar; em Descobrir isso fica desligado, porque lá
 * deslizar é curtir ou passar.
 */
export function PhotoCarousel({
  photos,
  label,
  swipeable = false,
  barsTop = 8,
}: {
  photos: (number | ImageSource)[];
  /** De quem são as fotos, para leitores de tela. */
  label: string;
  swipeable?: boolean;
  barsTop?: number;
}) {
  const [selected, setSelected] = useState(0);
  const [width, setWidth] = useState(0);
  const pressX = useRef(0);
  const drag = useSharedValue(0);
  const offset = useSharedValue(0);

  // A lista pode encolher (foto removida) com a última selecionada.
  const last = photos.length - 1;
  const index = Math.min(selected, last);
  const many = photos.length > 1;

  useEffect(() => {
    const target = -index * width;
    offset.set(
      swipeable ? withTiming(target, { duration: 220 }) : target,
    );
  }, [index, width, swipeable, offset]);

  function move(step: number) {
    setSelected(Math.min(last, Math.max(0, index + step)));
  }

  /** Soltar o mouse depois de arrastar não conta como toque. */
  function tap(event: GestureResponderEvent, step: number) {
    if (Math.abs(event.nativeEvent.pageX - pressX.current) < TAP_SLOP) {
      move(step);
    }
  }

  const pan = Gesture.Pan()
    .enabled(swipeable && many)
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onUpdate((event) => {
      const atEdge =
        (index === 0 && event.translationX > 0) ||
        (index === last && event.translationX < 0);
      drag.set(event.translationX * (atEdge ? 0.25 : 1));
    })
    .onEnd((event) => {
      if (event.translationX < -SWIPE_DISTANCE) {
        runOnJS(move)(1);
      } else if (event.translationX > SWIPE_DISTANCE) {
        runOnJS(move)(-1);
      }
    })
    .onFinalize(() => {
      drag.set(withTiming(0, { duration: 220 }));
    });

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.get() + drag.get() }],
  }));

  const content = (
    <View
      style={styles.fill}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View style={[styles.fill, trackStyle]}>
        {photos.map((photo, position) => (
          <View
            key={position}
            style={[styles.slide, { left: `${position * 100}%` }]}
          >
            <Image
              source={photo}
              style={styles.fill}
              contentFit="cover"
              contentPosition="top"
              // Na web, arrastar move o card, e não a imagem.
              draggable={false}
              accessibilityLabel={`Foto ${position + 1} de ${photos.length} de ${label}`}
            />
          </View>
        ))}
      </Animated.View>

      {many && (
        <>
          {[-1, 1].map((step) => {
            const disabled = step < 0 ? index === 0 : index === last;
            return (
              <Pressable
                key={step}
                accessibilityRole="button"
                accessibilityLabel={
                  step < 0 ? 'Foto anterior' : 'Próxima foto'
                }
                accessibilityState={{ disabled }}
                onPressIn={(event) => {
                  pressX.current = event.nativeEvent.pageX;
                }}
                onPress={(event) => tap(event, step)}
                style={[
                  styles.zone,
                  step < 0 ? styles.zoneLeft : styles.zoneRight,
                ]}
              >
                {swipeable && !disabled && (
                  <View style={styles.arrow}>
                    <Icon
                      name={step < 0 ? 'back' : 'chevron'}
                      size={20}
                      strokeWidth={2.6}
                    />
                  </View>
                )}
              </Pressable>
            );
          })}

          <View
            pointerEvents="none"
            style={[styles.bars, { top: barsTop }]}
          >
            {photos.map((_, position) => (
              <View
                key={position}
                style={[styles.bar, position === index && styles.barActive]}
              />
            ))}
          </View>
        </>
      )}
    </View>
  );

  if (!swipeable) {
    return content;
  }
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      {content}
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  slide: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '100%',
  },
  zone: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    justifyContent: 'center',
    padding: 10,
  },
  zoneLeft: { left: 0, alignItems: 'flex-start' },
  zoneRight: { right: 0, alignItems: 'flex-end' },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(18,16,23,0.55)',
  },
  bars: {
    position: 'absolute',
    left: 10,
    right: 10,
    flexDirection: 'row',
    gap: 5,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(18,16,23,0.4)',
  },
  barActive: { backgroundColor: '#FFFFFF' },
});
