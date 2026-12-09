import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, PressableStateCallbackType, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { color, font } from './theme';
import { getNearbyPets, NearbyPage, NearbyPet } from './nearbyApi';
import { ApiError } from './api';
import { cleanText } from './cleanText';

type Loader = (zip: string, distance: number, species?: undefined, page?: number, size?: number) => Promise<NearbyPet[] | NearbyPage>;

// `hovered` and `focused` are only set on web and are missing from the native types.
type ButtonState = PressableStateCallbackType & { hovered?: boolean; focused?: boolean };
type SpeciesTab = 'ALL' | 'CAT' | 'DOG';

type NearbyScreenProps = {
  loadPets?: Loader;
  // Opens a pet's detail page (S6).
  onOpenPet?: (pet: NearbyPet) => void;
  // Opens the admin screens (S10). Only passed for admins, so the button shows only for them.
  onOpenAdmin?: () => void;
  // Opens the "My favorites" list (S8). The button only shows when this is passed in.
  onOpenFavorites?: () => void;
  // Clears the token and goes back to the login page (S1).
  onSignOut?: () => void;
  // Opens the staff's own shelter posts (S7). Only passed for shelter staff, so the button shows only for them.
  onOpenMyShelter?: () => void;
  // Deletes the account for good (S4). Asks first; the caller signs out when it resolves.
  onDeleteAccount?: () => Promise<void>;
};

export function NearbyScreen({ loadPets = getNearbyPets, onOpenPet, onOpenAdmin, onOpenFavorites, onSignOut, onOpenMyShelter, onDeleteAccount }: NearbyScreenProps) {
  const [zip, setZip] = useState('93933');
  const [distance, setDistance] = useState('10');
  const [pets, setPets] = useState<NearbyPet[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [speciesTab, setSpeciesTab] = useState<SpeciesTab>('ALL');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const visiblePets = speciesTab === 'ALL' ? pets : pets.filter((pet) => pet.species === speciesTab);

  async function search(nextPage = 0) {
    setLoading(true);
    setError(null);
    try {
      const result = nextPage === 0
        ? await loadPets(zip, Number(distance))
        : await loadPets(zip, Number(distance), undefined, nextPage, 10);
      if (Array.isArray(result)) {
        setPets(result.slice(0, 10));
        setTotalPages(result.length > 10 ? Math.ceil(result.length / 10) : result.length ? 1 : 0);
        setTotalElements(result.length);
      } else {
        setPets(result.content);
        setTotalPages(result.totalPages);
        setTotalElements(result.totalElements);
      }
      setPage(nextPage);
      if (nextPage === 0) setSpeciesTab('ALL');
      setSearched(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't load nearby pets. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDeleteAccount?.();
    } catch {
      setDeleteError("We couldn't delete your account. Please try again.");
      setDeleting(false);
    }
  }

  return (
    <View role="main" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* The top buttons sit side by side on the right */}
        <View style={styles.topButtons}>
          {onOpenFavorites && (
            <Pressable role="button" onPress={onOpenFavorites} style={styles.favoritesButton}>
              <Text style={styles.favoritesButtonText}>♥ My favorites</Text>
            </Pressable>
          )}
          {onOpenMyShelter && (
            <Pressable role="button" onPress={onOpenMyShelter} style={styles.adminButton}>
              <Text style={styles.adminText}>My shelter</Text>
            </Pressable>
          )}
          {onOpenAdmin && (
            <Pressable role="button" onPress={onOpenAdmin} style={styles.adminButton}>
              <Text style={styles.adminText}>Admin</Text>
            </Pressable>
          )}
          {onSignOut && (
            <Pressable
              role="button"
              onPress={onSignOut}
              style={(state) => {
                const { pressed, hovered, focused } = state as ButtonState;
                return [
                  styles.signOutButton,
                  (pressed || hovered) && styles.signOutActive,
                  pressed && styles.signOutPressed,
                  focused && styles.signOutFocused,
                ];
              }}
            >
              <Text style={styles.signOutText}>Sign out</Text>
            </Pressable>
          )}
        </View>
        <Text role="heading" aria-level={1} style={styles.title}>Pets near you</Text>
        <Text style={styles.subtitle}>Find cats and dogs you can actually visit.</Text>
        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>ZIP code</Text>
            <TextInput accessibilityLabel="ZIP code" value={zip} onChangeText={setZip} keyboardType="number-pad" maxLength={5} style={styles.input} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Distance (miles)</Text>
            <TextInput accessibilityLabel="Distance in miles" value={distance} onChangeText={setDistance} keyboardType="number-pad" style={styles.input} />
          </View>
          <Pressable role="button" accessibilityLabel="Search nearby pets" onPress={() => void search()} disabled={loading} style={styles.button}>
            {loading ? <ActivityIndicator color={color.surface} /> : <Text style={styles.buttonText}>Search</Text>}
          </Pressable>
        </View>
        {error && <Text role="alert" style={styles.error}>{error}</Text>}
        {searched && (
          <View accessibilityRole="tablist" style={styles.tabs}>
            {([
              ['ALL', 'All pets'],
              ['CAT', 'Cats'],
              ['DOG', 'Dogs'],
            ] as const).map(([value, label]) => (
              <Pressable
                key={value}
                accessibilityRole="tab"
                accessibilityState={{ selected: speciesTab === value }}
                onPress={() => setSpeciesTab(value)}
                style={[styles.tab, speciesTab === value && styles.tabSelected]}
              >
                <Text style={[styles.tabText, speciesTab === value && styles.tabTextSelected]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {searched && !loading && visiblePets.length === 0 && <Text style={styles.empty}>No {speciesTab === 'CAT' ? 'cats' : speciesTab === 'DOG' ? 'dogs' : 'pets'} within {distance} miles.</Text>}
        <View accessibilityLabel="Nearby pet results" style={styles.results}>
          {visiblePets.map((pet) => (
            <Pressable
              key={pet.id}
              role="button"
              disabled={!onOpenPet}
              onPress={() => onOpenPet?.(pet)}
              style={styles.card}
            >
              {pet.photoUrl && <Image accessibilityLabel={`${pet.name} photo`} source={{ uri: pet.photoUrl }} style={styles.photo} />}
              <View style={styles.cardTop}>
                <Text style={styles.petName}>{pet.name}</Text>
                <Text style={styles.distance}>{pet.distanceMiles} mi</Text>
              </View>
              <Text style={styles.meta}>{pet.species === 'CAT' ? 'Cat' : 'Dog'} · {pet.shelter.name}</Text>
              {/* Only the start shows here. The full text is on the pet's page. */}
              {!!pet.description && <Text numberOfLines={3} style={styles.description}>{cleanText(pet.description)}</Text>}
            </Pressable>
          ))}
        </View>
        {searched && totalPages > 1 && (
          <View style={styles.pagination}>
            <Pressable accessibilityLabel="Previous page" onPress={() => void search(page - 1)} disabled={loading || page === 0} style={[styles.pageButton, page === 0 && styles.pageButtonDisabled]}>
              <Text style={styles.pageButtonText}>Previous</Text>
            </Pressable>
            <Text accessibilityLabel={`Page ${page + 1} of ${totalPages}`} style={styles.pageText}>Page {page + 1} of {totalPages} · {totalElements} pets</Text>
            <Pressable accessibilityLabel="Next page" onPress={() => void search(page + 1)} disabled={loading || page >= totalPages - 1} style={[styles.pageButton, page >= totalPages - 1 && styles.pageButtonDisabled]}>
              <Text style={styles.pageButtonText}>Next</Text>
            </Pressable>
          </View>
        )}
        {/* Kept at the bottom, away from everyday buttons, and asks before deleting. */}
        {onDeleteAccount && (!confirmDelete ? (
          <Pressable role="button" onPress={() => setConfirmDelete(true)} style={styles.deleteAccount}>
            <Text style={styles.deleteAccountText}>Delete account</Text>
          </Pressable>
        ) : (
          <View style={styles.confirm}>
            <Text style={styles.confirmText}>{"Delete your account? Your favorites and inquiries are deleted too. This can't be undone."}</Text>
            <View style={styles.confirmRow}>
              <Pressable role="button" disabled={deleting} onPress={() => setConfirmDelete(false)} style={styles.cancel}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable role="button" accessibilityLabel="Yes, delete my account" disabled={deleting} onPress={() => void deleteAccount()} style={styles.confirmDelete}>
                {deleting ? <ActivityIndicator color={color.surface} /> : <Text style={styles.confirmDeleteText}>Delete</Text>}
              </Pressable>
            </View>
            {!!deleteError && <Text role="alert" style={styles.deleteError}>{deleteError}</Text>}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.brand },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 24, gap: 16 },
  topButtons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
  adminButton: { alignSelf: 'flex-end', minHeight: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: color.surface, justifyContent: 'center' },
  adminText: { color: color.ink, fontFamily: font.semiBold, fontSize: 15 },
  favoritesButton: {
    alignSelf: 'flex-end',
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: color.surface,
    paddingHorizontal: 20,
  },
  favoritesButtonText: { color: color.ink, fontFamily: font.semiBold, fontSize: 16 },
  // Outlined, not filled: a way out, quieter than the actions next to it.
  signOutButton: { minHeight: 48, justifyContent: 'center', borderRadius: 24, borderWidth: 2, borderColor: color.ink, paddingHorizontal: 20 },
  signOutActive: { backgroundColor: color.surfaceActive },
  signOutPressed: { transform: [{ scale: 0.97 }] },
  signOutFocused: { outlineColor: color.ink, outlineStyle: 'solid', outlineWidth: 3, outlineOffset: 2 },
  signOutText: { color: color.ink, fontFamily: font.semiBold, fontSize: 16 },
  title: { color: color.ink, fontFamily: font.extraBold, fontSize: 40, lineHeight: 46 },
  subtitle: { color: color.ink, fontFamily: font.regular, fontSize: 18 },
  form: { backgroundColor: color.surface, borderRadius: 20, padding: 16, gap: 12 },
  field: { gap: 6 },
  label: { color: color.ink, fontFamily: font.semiBold, fontSize: 15 },
  input: { borderColor: color.ink, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 17, color: color.ink },
  button: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: color.ink },
  buttonText: { color: color.surface, fontFamily: font.semiBold, fontSize: 17 },
  error: { backgroundColor: color.ink, color: color.surface, borderRadius: 12, padding: 12 },
  tabs: { flexDirection: 'row', backgroundColor: color.surface, borderRadius: 24, padding: 4, gap: 4 },
  tab: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  tabSelected: { backgroundColor: color.ink },
  tabText: { color: color.ink, fontFamily: font.semiBold, fontSize: 15 },
  tabTextSelected: { color: color.surface },
  empty: { color: color.ink, fontFamily: font.semiBold, fontSize: 18, paddingVertical: 20 },
  results: { gap: 12 },
  card: { backgroundColor: color.surface, borderRadius: 18, padding: 18, gap: 8 },
  photo: { width: '100%', height: 180, borderRadius: 12, backgroundColor: color.surfaceActive },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  petName: { color: color.ink, fontFamily: font.extraBold, fontSize: 24 },
  distance: { color: color.ink, fontFamily: font.semiBold, fontSize: 16 },
  meta: { color: color.ink, fontFamily: font.semiBold, fontSize: 16 },
  description: { color: color.ink, fontFamily: font.regular, fontSize: 15, lineHeight: 21 },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pageButton: { backgroundColor: color.ink, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14 },
  pageButtonDisabled: { backgroundColor: color.surfaceDisabled },
  pageButtonText: { color: color.surface, fontFamily: font.semiBold },
  pageText: { color: color.ink, fontFamily: font.semiBold, textAlign: 'center', flex: 1 },
  deleteAccount: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, marginTop: 24 },
  deleteAccountText: { color: color.ink, fontFamily: font.semiBold, fontSize: 15, textDecorationLine: 'underline' },
  confirm: { backgroundColor: color.dangerSurface, borderRadius: 20, padding: 16, gap: 12, marginTop: 24 },
  confirmText: { color: color.ink, fontFamily: font.semiBold, fontSize: 15 },
  confirmRow: { flexDirection: 'row', gap: 10 },
  cancel: { flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: color.ink, fontFamily: font.semiBold, fontSize: 15 },
  confirmDelete: { flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: color.danger, alignItems: 'center', justifyContent: 'center' },
  confirmDeleteText: { color: color.surface, fontFamily: font.semiBold, fontSize: 15 },
  deleteError: { color: color.danger, fontFamily: font.semiBold, fontSize: 14 },
});
