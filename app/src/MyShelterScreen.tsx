import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { adminStyles } from './adminStyles';
import { PostFormSheet } from './PostFormSheet';
import { formatAge } from './PostDetailScreen';
import { StaffApi, staffApi } from './staffApi';
import { useBackButton } from './useBackButton';
import { color, font } from './theme';
import { Post, PostStatus, Shelter } from './types';

const LOAD_SHELTERS_ERROR = "We couldn't load your shelters. Please try again.";
const LOAD_POSTS_ERROR = "We couldn't load the posts. Please try again.";
const ADOPTED_ERROR = "We couldn't mark this pet adopted. Please try again.";

type MyShelterScreenProps = {
  onBack: () => void;
  // Opens a post's detail page (S6).
  onOpenPost: (post: Post) => void;
  // Tests pass a fake here. The real app uses the API.
  api?: StaffApi;
};

/** For shelter staff: their shelter's posts, split into available and adopted, and a button to add one (S7). */
export function MyShelterScreen({ onBack, onOpenPost, api = staffApi }: MyShelterScreenProps) {
  const [shelters, setShelters] = useState<Shelter[] | null>(null);
  const [shelter, setShelter] = useState<Shelter | null>(null);
  const [status, setStatus] = useState<PostStatus>('AVAILABLE');
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  // Counts post requests, so an older, slower answer can't replace the list after the user switched tabs.
  const latestRequest = useRef(0);

  useBackButton(onBack);

  const loadShelters = useCallback(async () => {
    setError(null);
    try {
      const mine = await api.listMyShelters();
      setShelters(mine);
      setShelter(mine[0] ?? null);
    } catch {
      setError(LOAD_SHELTERS_ERROR);
    }
  }, [api]);

  const loadPosts = useCallback(async () => {
    if (!shelter) return;
    const request = ++latestRequest.current;
    setError(null);
    setPosts(null);
    try {
      const found = await api.listShelterPosts(shelter.id, status);
      if (request === latestRequest.current) setPosts(found);
    } catch {
      if (request === latestRequest.current) setError(LOAD_POSTS_ERROR);
    }
  }, [api, shelter, status]);

  useEffect(() => {
    void loadShelters();
  }, [loadShelters]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  async function markAdopted(post: Post) {
    try {
      await api.changePostStatus(post.id, 'ADOPTED');
      // It moves to the Adopted tab, so it leaves this list.
      setPosts((current) => (current ?? []).filter((p) => p.id !== post.id));
    } catch {
      setError(ADOPTED_ERROR);
    }
  }

  const loading = !error && (shelters === null || (shelter !== null && posts === null));

  return (
    <SafeAreaView edges={['top']} role="main" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Pressable role="button" accessibilityLabel="Back to search" onPress={onBack} style={styles.back}>
            <Text style={styles.backArrow}>←</Text>
          </Pressable>
          <Text role="heading" aria-level={1} style={styles.title}>{shelter?.name ?? 'My shelter'}</Text>
          <Text style={styles.lead}>The pets your shelter has posted.</Text>
          {shelters && shelters.length > 1 && (
            <View role="tablist" accessibilityLabel="Your shelters" style={styles.tabs}>
              {shelters.map((s) => (
                <Pressable key={s.id} role="tab" aria-selected={shelter?.id === s.id} onPress={() => setShelter(s)}
                  style={[styles.tab, shelter?.id === s.id && styles.tabPicked]}>
                  <Text style={[styles.tabText, shelter?.id === s.id && styles.tabTextPicked]}>{s.name}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {shelter && (
            <View role="tablist" accessibilityLabel="Post status" style={styles.tabs}>
              {(['AVAILABLE', 'ADOPTED'] as PostStatus[]).map((s) => (
                <Pressable key={s} role="tab" aria-selected={status === s} onPress={() => setStatus(s)}
                  style={[styles.tab, status === s && styles.tabPicked]}>
                  <Text style={[styles.tabText, status === s && styles.tabTextPicked]}>
                    {s === 'AVAILABLE' ? 'Available' : 'Adopted'}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={styles.body}>
          {error && (
            <View style={styles.center}>
              <Text role="alert" style={styles.error}>{error}</Text>
              <Pressable role="button" onPress={() => void (shelters ? loadPosts() : loadShelters())} style={styles.retry}>
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          )}
          {loading && <ActivityIndicator accessibilityLabel="Loading posts" color={color.ink} style={styles.center} />}
          {shelters && shelters.length === 0 && (
            <Text style={styles.empty}>You aren't staff for any shelter yet. Ask an admin to add you.</Text>
          )}
          {!error && posts && posts.length === 0 && (
            <Text style={styles.empty}>
              {status === 'AVAILABLE' ? 'No pets up for adoption. Add the first one.' : 'No adopted pets yet.'}
            </Text>
          )}
          {!error && posts && posts.map((post) => (
            <View key={post.id} style={[adminStyles.card, styles.card]}>
              <Pressable role="button" accessibilityLabel={`Open ${post.name}`} onPress={() => onOpenPost(post)} style={styles.grow}>
                <Text style={styles.name}>{post.name}</Text>
                <Text style={styles.meta}>
                  {[post.species === 'CAT' ? 'Cat' : 'Dog', post.breed, post.ageMonths != null ? formatAge(post.ageMonths) : null]
                    .filter(Boolean).join(' · ')}
                </Text>
              </Pressable>
              {post.status === 'AVAILABLE' && (
                <Pressable role="button" accessibilityLabel={`Mark ${post.name} adopted`} onPress={() => void markAdopted(post)}
                  style={styles.adopted}>
                  <Text style={styles.adoptedText}>Mark adopted</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      </ScrollView>

      {shelter && (
        <Pressable role="button" accessibilityLabel="New post" onPress={() => setCreating(true)} style={styles.fab}>
          <Text style={styles.fabPlus}>+</Text>
          <Text style={styles.fabText}>New post</Text>
        </Pressable>
      )}

      {creating && shelter && (
        <PostFormSheet
          shelterId={shelter.id}
          onClose={() => setCreating(false)}
          onSubmit={async (input) => {
            await api.createPost(input);
            setCreating(false);
            // A new post is available, so show that tab with it at the top.
            if (status === 'AVAILABLE') await loadPosts();
            else setStatus('AVAILABLE');
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingBottom: 110 },
  hero: {
    backgroundColor: color.brand,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: 12,
  },
  back: { width: 44, height: 44, justifyContent: 'center', marginLeft: -4 },
  backArrow: { color: color.ink, fontSize: 26, lineHeight: 30 },
  title: { color: color.ink, fontFamily: font.extraBold, fontSize: 34, lineHeight: 38 },
  lead: { color: color.onSurfaceDisabled, fontFamily: font.regular, fontSize: 15 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { minHeight: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: 'rgba(255, 255, 255, 0.6)', justifyContent: 'center' },
  tabPicked: { backgroundColor: color.ink },
  tabText: { color: color.ink, fontFamily: font.semiBold, fontSize: 15 },
  tabTextPicked: { color: color.surface },
  body: { padding: 18, gap: 12 },
  empty: { color: color.ink, fontFamily: font.regular, fontSize: 16, paddingVertical: 12 },
  card: { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1, minHeight: 44, justifyContent: 'center' },
  name: { color: color.ink, fontFamily: font.semiBold, fontSize: 17 },
  meta: { color: color.muted, fontFamily: font.regular, fontSize: 13, marginTop: 2 },
  adopted: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: color.background, justifyContent: 'center' },
  adoptedText: { color: color.ink, fontFamily: font.semiBold, fontSize: 14 },
  center: { alignItems: 'center', gap: 12, paddingVertical: 24 },
  error: { color: color.ink, fontFamily: font.semiBold, fontSize: 16, textAlign: 'center' },
  retry: { minHeight: 44, paddingHorizontal: 22, borderRadius: 22, backgroundColor: color.ink, justifyContent: 'center' },
  retryText: { color: color.surface, fontFamily: font.semiBold, fontSize: 15 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    height: 54,
    paddingHorizontal: 22,
    borderRadius: 27,
    backgroundColor: color.ink,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: color.ink,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  fabPlus: { color: color.surface, fontSize: 22, lineHeight: 24 },
  fabText: { color: color.surface, fontFamily: font.semiBold, fontSize: 16 },
});
