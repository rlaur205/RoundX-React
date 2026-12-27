import { router, Stack } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FighterRow } from '@/components/fighters/FighterRow';
import { RafCredits, useRafFormatter } from '@/components/raf/RafUI';
import { editorialStyles, PageHeading } from '@/components/ui/Editorial';
import { LoadingSkeletonList, StateNotice } from '@/components/ui/StateView';
import { favoritesStore, useFavorites } from '@/hooks/useFavorites';
import { useSettings } from '@/hooks/useSettings';
import { favoriteLabels } from '@/i18n/favorites';
import { useI18n } from '@/i18n/I18nContext';
import { fighterCountry } from '@/i18n/regions';
import { favoriteKey } from '@/services/favoritesStore';
import { spacing } from '@/theme/tokens';
import type { FavoriteAthlete } from '@/types/favorites';

function openProfile(favorite: FavoriteAthlete) {
  if (favorite.organization === 'ufc') {
    router.push({ pathname: '/fighter/[id]', params: { id: favorite.fighter.id } });
    return;
  }
  const { profileId, ranking } = favorite;
  if (ranking) {
    router.push({ pathname: '/raf/athlete/[id]', params: {
      id: profileId ?? ranking.athleteKey, rankingBoard: ranking.boardId, rankingAthlete: ranking.athleteKey,
      ...(ranking.basic && { basic: '1', rankingProfileId: profileId }),
    } });
  } else if (profileId !== undefined) {
    router.push({ pathname: '/raf/athlete/[id]', params: { id: profileId } });
  }
}

export default function FavoritesScreen() {
  const { settings: { organization } } = useSettings();
  const { locale, t } = useI18n();
  const { weight } = useRafFormatter();
  const { bottom } = useSafeAreaInsets();
  const { status, entries, writeFailed } = useFavorites();
  const labels = favoriteLabels[locale];
  const favorites = entries.filter((entry) => entry.organization === organization);

  return (
    <>
      <Stack.Screen options={{ title: labels.title, headerBackButtonDisplayMode: 'minimal' }} />
      <FlatList data={favorites} keyExtractor={favoriteKey} contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[editorialStyles.page, { paddingBottom: bottom + spacing.xl }]}
        initialNumToRender={8} windowSize={5}
        ListHeaderComponent={(
          <View style={styles.header}>
            <PageHeading title={labels.title} meta={organization.toUpperCase()} />
            {status === 'readError' || writeFailed ? (
              <StateNotice icon="error" title={t.common.errorTitle} actionLabel={t.common.retry}
                onAction={status === 'readError' ? favoritesStore.load : favoritesStore.save} />
            ) : null}
          </View>
        )}
        ListEmptyComponent={status === 'loading' ? <LoadingSkeletonList count={3} />
          : status === 'ready' ? (
            <StateNotice icon="heart" title={labels.emptyTitle} description={labels.emptyDescription} />
          ) : undefined}
        renderItem={({ item, index }) => {
          const raf = item.organization === 'raf' ? item : undefined;
          return <FighterRow fighter={item.fighter} first={index === 0} last={index === favorites.length - 1}
            subtitle={raf && [fighterCountry(item.fighter, locale), weight(raf.divisionId ?? null, raf.division ?? null)].filter(Boolean).join(' · ')}
            showRecord={raf?.showRecord} credit={raf && <RafCredits photos={[raf.headshot]} />}
            onPress={() => openProfile(item)} />;
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md, paddingTop: 16, paddingBottom: 12 },
});
