/*
 * TEMP DEV: remove before release (see RELEASE-CHECKLIST.md).
 *
 * The redesign's building blocks in each of their states, side by side and
 * stacked, to check them on a phone (normal and large text, Reduce Motion,
 * screen readers). Reached from About > "Component gallery (development
 * only)". Only src/app/dev-gallery.tsx loads it, and only when __DEV__ is true.
 */
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Avatar } from '@/components/Avatar';
import { BackButton } from '@/components/BackButton';
import { GlowHero } from '@/components/GlowHero';
import { Icon, ICON_NAMES } from '@/components/Icon';
import { ImageSlot } from '@/components/ImageSlot';
import { InfoCard } from '@/components/InfoCard';
import { PageDots } from '@/components/PageDots';
import { PillButton } from '@/components/PillButton';
import { RoundArrowButton } from '@/components/RoundArrowButton';
import { SearchPill } from '@/components/SearchPill';
import { SectionHeader } from '@/components/SectionHeader';
import { COLORS, RADIUS, SPACE, TYPE_ROLES } from '@/constants/theme';
import { IMAGE_SLOT_NAMES, IMAGE_SLOTS } from '@/content/imageSlots';
import { greetingFor } from '@/content/profile';

const noop = () => {};

export function Gallery() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + SPACE.xxl }}
    >
      <View style={styles.pad}>
        <BackButton fallback="/about" />
        <Text style={styles.title} accessibilityRole="header">
          Component gallery
        </Text>
        <Text style={styles.note}>
          Development only. Every building block, in each of its states.
        </Text>
        <PillButton label="Open Prayer" onPress={() => router.push('/prayer')} />
      </View>

      <Group title="GlowHero, curve at the bottom (home-hero slot)" padded={false}>
        <GlowHero image="home-hero" />
      </Group>
      <Group title="GlowHero, curve on top (onboarding-2 slot)" padded={false}>
        <GlowHero edge="top" image="onboarding-2" />
      </Group>

      <Group title="SectionHeader">
        <State name="With a link">
          <SectionHeader title="This week" actionLabel="See all" onAction={noop} />
        </State>
        <State name="Link pressed">
          <SectionHeader title="This week" actionLabel="See all" onAction={noop} showPressed />
        </State>
        <State name="No link">
          <SectionHeader title="Your reading" />
        </State>
        <State name="Long heading (the link wraps below at large text)">
          <SectionHeader
            title="Continue where you left off in the Bible"
            actionLabel="See all"
            onAction={noop}
          />
        </State>
      </Group>

      <Group title="SearchPill">
        <State name="Default">
          <SearchPill label="Search the Bible" onPress={noop} />
        </State>
        <State name="Pressed">
          <SearchPill label="Search the Bible" onPress={noop} showPressed />
        </State>
      </Group>

      <Group title="InfoCard">
        <State name="Side by side">
          <View style={styles.row}>
            <InfoCard
              style={styles.flex}
              caption="Bible"
              title="John 3"
              line="Pick up where you left off"
              onPress={noop}
            />
            <InfoCard
              style={styles.flex}
              caption="Journal"
              title="Last entry"
              line="3 December"
              onPress={noop}
            />
          </View>
        </State>
        <State name="Stacked: default, pressed, disabled">
          <View style={styles.stack}>
            <InfoCard caption="Bible" title="John 3" line="Pick up where you left off" onPress={noop} />
            <InfoCard
              caption="Bible"
              title="John 3"
              line="Pick up where you left off"
              onPress={noop}
              showPressed
            />
            <InfoCard
              caption="Journal"
              title="Your journal"
              line="Available in the app"
              onPress={noop}
              disabled
            />
          </View>
        </State>
        <State name="With an image (stories-hero slot)">
          <InfoCard
            caption="Stories"
            title="Ruth and Naomi"
            line="New on Monday"
            image="stories-hero"
            onPress={noop}
          />
        </State>
      </Group>

      <Group title="PillButton">
        <State name="Side by side: secondary, primary">
          <View style={styles.row}>
            <PillButton style={styles.flex} variant="secondary" label="Cancel" onPress={noop} />
            <PillButton style={styles.flex} label="Done" onPress={noop} />
          </View>
        </State>
        <State name="Primary: default, pressed, disabled">
          <View style={styles.stack}>
            <PillButton label="Light your flame" onPress={noop} />
            <PillButton label="Light your flame" onPress={noop} showPressed />
            <PillButton label="Light your flame" onPress={noop} disabled />
          </View>
        </State>
        <State name="Secondary: default, pressed, disabled">
          <View style={styles.stack}>
            <PillButton variant="secondary" label="Go to Home" onPress={noop} />
            <PillButton variant="secondary" label="Go to Home" onPress={noop} showPressed />
            <PillButton variant="secondary" label="Go to Home" onPress={noop} disabled />
          </View>
        </State>
      </Group>

      <Group title="RoundArrowButton">
        <State name="Default, pressed, disabled">
          <View style={[styles.row, styles.wrap]}>
            <RoundArrowButton accessibilityLabel="Next" onPress={noop} />
            <RoundArrowButton accessibilityLabel="Next" onPress={noop} showPressed />
            <RoundArrowButton accessibilityLabel="Next" onPress={noop} disabled />
          </View>
        </State>
      </Group>

      <Group title="PageDots">
        {[0, 1, 2].map((i) => (
          <State key={i} name={`Page ${i + 1} of 3`}>
            <PageDots count={3} index={i} />
          </State>
        ))}
      </Group>

      <Group title="Avatar">
        <State name={`With a name: "${greetingFor('Grace Okafor')}"`}>
          <Avatar name="Grace Okafor" />
        </State>
        <State name={`No name yet (logo mark): "${greetingFor(null)}"`}>
          <Avatar />
        </State>
        <State name="Larger (72)">
          <View style={[styles.row, styles.wrap]}>
            <Avatar name="Grace" size={72} />
            <Avatar size={72} />
          </View>
        </State>
      </Group>

      <Group title="Icons">
        <View style={[styles.row, styles.wrap]}>
          {ICON_NAMES.map((name) => (
            <View key={name} style={styles.icon}>
              <Icon name={name} size={24} color={COLORS.text} />
              <Text style={styles.stateName}>{name}</Text>
            </View>
          ))}
        </View>
      </Group>

      <Group title="ImageSlot placeholders">
        {IMAGE_SLOT_NAMES.map((slot) => (
          <State key={slot} name={`${slot}: ${IMAGE_SLOTS[slot].file}, ${IMAGE_SLOTS[slot].width}x${IMAGE_SLOTS[slot].height}`}>
            <ImageSlot
              slot={slot}
              style={[
                styles.slot,
                { aspectRatio: IMAGE_SLOTS[slot].width / IMAGE_SLOTS[slot].height },
              ]}
            />
          </State>
        ))}
      </Group>
    </ScrollView>
  );
}

function Group({
  title,
  padded = true,
  children,
}: {
  title: string;
  padded?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, styles.pad]} accessibilityRole="header">
        {title}
      </Text>
      <View style={[styles.groupBody, padded && styles.pad]}>{children}</View>
    </View>
  );
}

function State({ name, children }: { name: string; children: ReactNode }) {
  return (
    <View style={styles.state}>
      <Text style={styles.stateName}>{name}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  pad: {
    paddingHorizontal: SPACE.screen,
  },
  title: {
    ...TYPE_ROLES.h1,
    marginTop: SPACE.sm,
    color: COLORS.text,
  },
  note: {
    ...TYPE_ROLES.bodySmall,
    marginTop: SPACE.xs,
    marginBottom: SPACE.lg,
    color: COLORS.muted,
  },
  group: {
    marginTop: SPACE.xxl,
  },
  groupTitle: {
    ...TYPE_ROLES.h2,
    marginBottom: SPACE.md,
    color: COLORS.text,
  },
  groupBody: {
    gap: SPACE.xl,
  },
  state: {
    gap: SPACE.sm,
  },
  stateName: {
    ...TYPE_ROLES.caption,
    color: COLORS.muted,
  },
  row: {
    flexDirection: 'row',
    gap: SPACE.md,
  },
  wrap: {
    flexWrap: 'wrap',
  },
  flex: {
    flex: 1,
  },
  stack: {
    gap: SPACE.md,
  },
  // Grows with its label at large text, so names never overlap.
  icon: {
    minWidth: 76,
    alignItems: 'center',
    gap: SPACE.xs,
  },
  slot: {
    width: '100%',
    borderRadius: RADIUS.image,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});
