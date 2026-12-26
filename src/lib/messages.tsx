import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { configured, supabase, useSession } from './supabase';

export type Msg = { id: string; pet_id: string; sender: string; recipient: string; sender_name: string; body: string; created_at: string; read_at: string | null; media?: string | null };

const native = Platform.OS !== 'web';
let openChat = ''; // المحادثة المفتوحة: ما بنطلع إلها إشعار
export const setOpenChat = (key: string) => { openChat = key; };

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

/** قناة أندرويد وإذن الإشعارات. القناة لازم تنعمل قبل طلب الإذن على أندرويد 13+ */
export async function setupNotifications() {
  if (!native) return false;
  await Notifications.setNotificationChannelAsync('meow', { name: 'الرسائل والعروض', importance: Notifications.AndroidImportance.HIGH, sound: 'meow.wav' });
  const { granted } = await Notifications.getPermissionsAsync();
  return granted || (await Notifications.requestPermissionsAsync()).granted;
}

async function notify(title: string, body: string, url = '') {
  // بدون طلب إذن هون: الطلب بشاشة الموافقة أو بزر «تفعيل»
  if (!native || !(await Notifications.getPermissionsAsync()).granted) return false;
  await Notifications.scheduleNotificationAsync({ content: { title, body, sound: 'meow.wav', data: { url } }, trigger: { channelId: 'meow' } });
  return true;
}

// العروض: بنفحص عند فتح التطبيق بس، عشان ما ناخد اتصال Realtime من كل زائر
async function checkPromo() {
  if (!configured || !native || (await AsyncStorage.getItem('promos')) === 'off') return;
  const { data } = await supabase.from('ads').select('id,title,subtitle,link').eq('notify', true).order('created_at', { ascending: false }).limit(1);
  const ad = data?.[0];
  if (!ad || (await AsyncStorage.getItem('lastPromo')) === ad.id) return;
  if (await notify(ad.title, ad.subtitle, ad.link)) await AsyncStorage.setItem('lastPromo', ad.id);
}

const Ctx = createContext<{ messages: Msg[]; unread: number; me?: string; error: string; add: (m: Msg) => void; reload: () => void }>({ messages: [], unread: 0, error: '', add: () => {}, reload: () => {} });
export const useMessages = () => useContext(Ctx);

export function MessagesProvider({ children }: { children: ReactNode }) {
  const me = useSession()?.user.id;
  const [messages, setMessages] = useState<Msg[]>([]);
  const [error, setError] = useState('');
  const add = useCallback((m: Msg) => setMessages((old) => [...old.filter((x) => x.id !== m.id), m].sort((a, b) => a.created_at.localeCompare(b.created_at))), []);
  const reload = useCallback(async () => {
    if (!configured || !me) return;
    // shortcut: آخر 500 رسالة بالذاكرة؛ لما يكثروا بدها صفحات لكل محادثة
    const { data, error } = await supabase.from('messages').select('*').order('created_at', { ascending: false }).limit(500);
    setError(error ? 'تعذر تحميل الرسائل.' : '');
    if (data) setMessages((data as Msg[]).reverse());
  }, [me]);

  useEffect(() => {
    checkPromo().catch(() => {});
    const state = AppState.addEventListener('change', (s) => { if (s === 'active') checkPromo().catch(() => {}); });
    return () => state.remove();
  }, []);

  useEffect(() => {
    setMessages([]);
    if (!configured || !me) return;
    reload();
    setupNotifications().catch(() => {});
    // shortcut: الإشعار بيوصل والتطبيق شغّال فقط؛ وهو مسكّر بدها Firebase (FCM) ودالة سيرفر
    const channel = supabase.channel('inbox-' + me)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient=eq.${me}` }, ({ new: row }) => {
        const m = row as Msg;
        add(m);
        const key = `${m.pet_id}|${m.sender}`;
        if (openChat !== key) notify(m.sender_name || 'رسالة جديدة', m.body || 'أرسل لك مرفقاً', `/chat/${m.pet_id}?with=${m.sender}`);
      })
      .subscribe();
    const state = AppState.addEventListener('change', (s) => { if (s === 'active') reload(); });
    return () => { supabase.removeChannel(channel); state.remove(); };
  }, [me, reload, add]);

  useEffect(() => {
    if (!native) return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (typeof url !== 'string') return;
      if (url.startsWith('/')) router.push(url as never);
      else if (url.startsWith('https://')) Linking.openURL(url).catch(() => {});
    });
    return () => sub.remove();
  }, []);

  const unread = messages.filter((m) => m.recipient === me && !m.read_at).length;
  return <Ctx.Provider value={{ messages, unread, me, error, add, reload }}>{children}</Ctx.Provider>;
}
