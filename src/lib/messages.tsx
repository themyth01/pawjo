import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { configured, supabase, useSession } from './supabase';

export type Msg = { id: string; pet_id: string; sender: string; recipient: string; sender_name: string; body: string; created_at: string; read_at: string | null };

const native = Platform.OS !== 'web';
let openChat = ''; // المحادثة المفتوحة: ما بنطلع إلها إشعار
export const setOpenChat = (key: string) => { openChat = key; };

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

/** إشعار بنغمة PawJo. بيرجّع false إذا الإذن مرفوض */
export async function notify(title: string, body: string, url = '') {
  if (!native) return false;
  // القناة لازم تنعمل قبل طلب الإذن على أندرويد 13+
  await Notifications.setNotificationChannelAsync('messages', { name: 'الرسائل', importance: Notifications.AndroidImportance.HIGH, sound: 'pawjo.wav' });
  let { granted } = await Notifications.getPermissionsAsync();
  if (!granted) ({ granted } = await Notifications.requestPermissionsAsync());
  if (!granted) return false;
  await Notifications.scheduleNotificationAsync({ content: { title, body, sound: 'pawjo.wav', data: { url } }, trigger: { channelId: 'messages' } });
  return true;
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
    setError(error ? 'ما قدرنا نحمّل الرسائل.' : '');
    if (data) setMessages((data as Msg[]).reverse());
  }, [me]);

  useEffect(() => {
    setMessages([]);
    if (!configured || !me) return;
    reload();
    // shortcut: الإشعار بيوصل والتطبيق شغّال فقط؛ وهو مسكّر بدها Firebase (FCM) ودالة سيرفر
    const channel = supabase.channel('inbox-' + me)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient=eq.${me}` }, ({ new: row }) => {
        const m = row as Msg;
        add(m);
        const key = `${m.pet_id}|${m.sender}`;
        if (openChat !== key) notify(m.sender_name || 'رسالة جديدة', m.body, `/chat/${m.pet_id}?with=${m.sender}`);
      })
      .subscribe();
    const state = AppState.addEventListener('change', (s) => { if (s === 'active') reload(); });
    return () => { supabase.removeChannel(channel); state.remove(); };
  }, [me, reload, add]);

  useEffect(() => {
    if (!native) return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/chat/')) router.push(url as never);
    });
    return () => sub.remove();
  }, []);

  const unread = messages.filter((m) => m.recipient === me && !m.read_at).length;
  return <Ctx.Provider value={{ messages, unread, me, error, add, reload }}>{children}</Ctx.Provider>;
}
