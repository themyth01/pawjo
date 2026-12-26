import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const configured = !!url && !!key;

export const supabase = createClient(url || 'http://localhost', key || 'missing', {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

export type Pet = {
  id: string; owner: string; name: string; type: string; age: string; sex: string;
  city: string; description: string; photo_path: string | null; status: string;
  age_months: number | null; healthy: boolean; vaccinated: boolean; neutered: boolean; extra_photos: string[];
  area?: string; health_conditions?: string[]; health_notes?: string; archived?: boolean;
};

export const photoUrl = (path: string | null) =>
  path ? supabase.storage.from('pet-photos').getPublicUrl(path).data.publicUrl : null;

export function useSession() {
  const [session, setSession] = useState<Session | null>();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session; // undefined = لسا بيحمّل
}
