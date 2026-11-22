import React, { useEffect, useRef } from 'react';
import { ScrollView, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

type Props = {
  children: React.ReactNode;
  width: number;
  itemWidth: number;
  itemCount: number;
  pixelsPerSecond: number;
  reduceMotion: boolean;
  testID: string;
  accessibilityLabel: string;
};

// Children contain three identical sets. Moving between matching sets is invisible.
export function AutoCarousel({ children, width, itemWidth, itemCount, pixelsPerSecond, reduceMotion, testID, accessibilityLabel }: Props) {
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const position = useRef(0);
  const recentWrites = useRef<number[]>([]);
  const dragging = useRef(false);
  const resumeAt = useRef(0);
  const ready = useRef(false);
  const cycleWidth = itemWidth * itemCount;

  const writePosition = (x: number) => {
    position.current = x;
    recentWrites.current = [...recentWrites.current.slice(-7), x];
    scrollRef.current?.scrollTo({ x, animated: false });
  };

  useEffect(() => {
    ready.current = false;
    dragging.current = false;
    resumeAt.current = 0;
    recentWrites.current = [];
    let frame: number;
    let previousTime: number | undefined;
    const tick = (time: number) => {
      const elapsed = previousTime === undefined ? 0 : Math.min(time - previousTime, 64);
      previousTime = time;
      if (ready.current && !dragging.current && time >= resumeAt.current && cycleWidth > 0) {
        const next = position.current + pixelsPerSecond * elapsed / 1000;
        const wrapped = cycleWidth + ((next % cycleWidth) + cycleWidth) % cycleWidth;
        writePosition(wrapped);
      }
      frame = requestAnimationFrame(tick);
    };
    // Wait for the native scroll view to mount before centering the repeated sets.
    frame = requestAnimationFrame(() => {
      writePosition(cycleWidth);
      ready.current = true;
      if (!reduceMotion && itemCount > 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [cycleWidth, pixelsPerSecond, reduceMotion, itemCount]);

  const beginInteraction = () => {
    dragging.current = true;
    recentWrites.current = [];
  };
  const endInteraction = () => {
    dragging.current = false;
    resumeAt.current = performance.now() + 450;
  };
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = event.nativeEvent.contentOffset.x;
    // Ignore delayed events from our own frames; wheel/swipe offsets remain authoritative.
    if (!dragging.current && recentWrites.current.some(value => Math.abs(value - x) <= 1)) return;
    position.current = x;
    resumeAt.current = performance.now() + 450;
  };

  return (
    <ScrollView
      ref={scrollRef}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      horizontal
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      scrollEventThrottle={16}
      bounces={false}
      overScrollMode="never"
      onScroll={onScroll}
      onScrollBeginDrag={beginInteraction}
      onScrollEndDrag={endInteraction}
      onTouchStart={beginInteraction}
      onTouchEnd={endInteraction}
      onTouchCancel={endInteraction}
      onContentSizeChange={() => { if (!ready.current) writePosition(cycleWidth); }}
      style={{ width, flexGrow: 0, overflow: 'hidden' }}
      contentContainerStyle={{ alignItems: 'stretch' }}
    >
      {children}
    </ScrollView>
  );
}
