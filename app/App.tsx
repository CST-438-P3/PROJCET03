import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { useCallback, useEffect, useState } from 'react';
import {
  BricolageGrotesque_400Regular,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_800ExtraBold,
} from '@expo-google-fonts/bricolage-grotesque';
import { View } from 'react-native';
import { api, onUnauthorized } from './src/api';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AdminScreen } from './src/AdminScreen';
import { FavoritesScreen } from './src/FavoritesScreen';
import { LoginScreen } from './src/LoginScreen';
import { MyShelterScreen } from './src/MyShelterScreen';
import { NearbyScreen } from './src/NearbyScreen';
import { getNearbyPets } from './src/nearbyApi';
import { PostDetailScreen } from './src/PostDetailScreen';
import { rolesFromToken } from './src/roles';
import { listMyShelters } from './src/staffApi';
import { tokenStore } from './src/tokenStore';
import { useSignIn } from './src/useSignIn';
import { Post } from './src/types';

// The pet whose detail page is open. Search results have a distance, favorites don't.
// A search result also keeps its listing, since search pets are not our posts.
type OpenPet = { id: number; distanceMiles?: number; listing?: Post };

export default function App() {
  const [signedIn, setSignedIn] = useState(false);
  // True until the stored token (if any) has been checked, so a reload doesn't flash the login page.
  const [restoring, setRestoring] = useState(true);
  const [openPet, setOpenPet] = useState<OpenPet | null>(null);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [myShelterOpen, setMyShelterOpen] = useState(false);

  const signIn = useSignIn();

  // Back to the login page with every screen closed: on sign out, and on any 401 (expired token).
  const signOut = useCallback(() => {
    setSignedIn(false);
    setIsAdmin(false);
    setOpenPet(null);
    setFavoritesOpen(false);
    setAdminOpen(false);
  }, []);

  useEffect(() => {
    onUnauthorized(signOut);
    // A 401 here clears the token through api(), so only a still-valid token signs you in.
    void (async () => {
      try {
        if (await tokenStore.get()) {
          await api('/users/me');
          setSignedIn(true);
        }
      } catch {
        // Expired or unreachable: show the login page.
      } finally {
        setRestoring(false);
      }
    })();
  }, [signOut]);

  // After sign-in, reads the token's roles to decide whether to show the Admin button.
  useEffect(() => {
    if (signedIn) void tokenStore.get().then((token) => setIsAdmin(rolesFromToken(token).includes('ADMIN')));
  }, [signedIn]);

  // After sign-in, shows the My shelter button only if the user is staff somewhere. If the check fails, it stays hidden.
  // On sign out, closes My shelter and hides the button, so the next user doesn't see it.
  useEffect(() => {
    setMyShelterOpen(false);
    setIsStaff(false);
    if (signedIn) void listMyShelters().then((shelters) => setIsStaff(shelters.length > 0), () => setIsStaff(false));
  }, [signedIn]);
  const [loaded, error] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_800ExtraBold,
  });
  // If the font fails to load, carry on with the system face rather than a blank screen.
  if ((!loaded && !error) || restoring) return null;

  return (
    <SafeAreaProvider>
      {!signedIn && (
        <LoginScreen
          onSignIn={async (provider) => { if (await signIn(provider)) setSignedIn(true); }}
        />
      )}
      {/* Search stays mounted under the other pages, so going back keeps the results. */}
      {signedIn && (
        <View style={{ flex: 1, display: openPet || adminOpen || favoritesOpen || myShelterOpen ? 'none' : 'flex' }}>
          <NearbyScreen
            loadPets={getNearbyPets}
            onOpenPet={(pet) => setOpenPet({ id: pet.id, listing: pet })}
            onOpenAdmin={isAdmin ? () => setAdminOpen(true) : undefined}
            onOpenFavorites={() => setFavoritesOpen(true)}
            onOpenMyShelter={isStaff ? () => setMyShelterOpen(true) : undefined}
            onSignOut={() => void tokenStore.clear().then(signOut)}
            onDeleteAccount={async () => {
              await api('/users/me', { method: 'DELETE' });
              await tokenStore.clear();
              signOut();
            }}
          />
        </View>
      )}
      {signedIn && adminOpen && <AdminScreen onBack={() => setAdminOpen(false)} />}

      {/* My shelter stays mounted under an open post, like search, so going back keeps the picked shelter and tab. */}
      {signedIn && myShelterOpen && (
        <View style={{ flex: 1, display: openPet ? 'none' : 'flex' }}>
          <MyShelterScreen onBack={() => setMyShelterOpen(false)} onOpenPost={(post) => setOpenPet({ id: post.id })} />
        </View>
      )}

      {/* Favorites closes while a pet is open, so it reloads when you come back and a removed heart is gone. */}
      {signedIn && favoritesOpen && !openPet && (
        <FavoritesScreen onBack={() => setFavoritesOpen(false)} onOpenPet={(post) => setOpenPet({ id: post.id })} />
      )}
      {signedIn && openPet && (
        <PostDetailScreen postId={openPet.id} distanceMiles={openPet.distanceMiles} listing={openPet.listing} onBack={() => setOpenPet(null)} />
      )}
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
