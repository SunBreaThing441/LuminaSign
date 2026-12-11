import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks/useThemeContext';
import { Spacing } from '@/constants/theme';
import ThemedText from '@/components/ThemedText';
import BentoCard from '@/components/ui/BentoCard';
import BrandMark from '@/components/ui/BrandMark';

export default function NotFoundScreen() {
  const { colors } = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: 'LuminaSign • Not Found' }} />
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        <BentoCard variant="elevated" padding="xl" style={styles.card}>
          <BrandMark size="sm" />
          <ThemedText variant="h2" weight="bold">
            Page Not Found
          </ThemedText>
          <ThemedText variant="body" color="secondary">
            The requested route does not exist in LuminaSign.
          </ThemedText>
          <Link href="/" style={styles.link}>
            <ThemedText variant="body" weight="semibold" color="tint">
              Return to Civic Landing
            </ThemedText>
          </Link>
        </BentoCard>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    gap: Spacing.sm,
  },
  link: {
    marginTop: Spacing.xs,
  },
});
