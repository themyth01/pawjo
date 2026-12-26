import { useEffect } from 'react';
import { AppState } from 'react-native';
import { configured, supabase, useSession } from './supabase';

/** جهاز واحد لكل حساب: الدخول من جهاز جديد يُلغي الجلسات الأخرى، وهنا نكتشف ذلك ونخرج */
export function useSingleDevice() {
  const me = useSession()?.user.id;
  useEffect(() => {
    if (!configured || !me) return;
    const check = () => supabase.auth.getUser().then(({ error }) => {
      // انقطاع الإنترنت ليس سبباً للخروج: فقط رفض السيرفر للجلسة
      if (error && (error.status === 401 || error.status === 403 || error.name === 'AuthSessionMissingError')) supabase.auth.signOut({ scope: 'local' });
    });
    check();
    const timer = setInterval(check, 5 * 60000) // وعند كل رجوع للتطبيق؛ أقصر من هيك حمل على السيرفر;
    const state = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => { clearInterval(timer); state.remove(); };
  }, [me]);
}
