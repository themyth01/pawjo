import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useRef, useState } from 'react';
import { Image, Platform, View, ViewInstance } from 'react-native';
import { Text } from './i18n';
import { captureRef } from 'react-native-view-shot';
import { supabase } from './supabase';
import { font } from './ui';

export const isVideo = (uri: string) => /\.(mp4|mov)$/i.test(uri.split('?')[0]);
export const MAX_BYTES = 20 * 1024 * 1024;
type Asset = ImagePicker.ImagePickerAsset;

const Mark = ({ size }: { size: number }) => (
  <Text style={{ color: '#ffffffcc', fontFamily: font.heading, fontSize: size, textShadowColor: '#000a', textShadowRadius: 4 }}>PawJo باوجو</Text>
);

export function Video({ uri, mark = true }: { uri: string; mark?: boolean }) {
  const player = useVideoPlayer(uri);
  return (
    <View>
      <VideoView player={player} nativeControls contentFit="contain" style={{ width: '100%', aspectRatio: 1.2, borderRadius: 24, backgroundColor: '#000' }} />
      {mark && <View pointerEvents="none" style={{ position: 'absolute', top: 12, alignSelf: 'center' }}><Mark size={18} /></View>}
    </View>
  );
}

/** يطبع العلامة المائية داخل ملف الصورة نفسه قبل رفعها. `stage` لازم ينعرض بالشاشة (مخفي خارجها) */
export function useWatermark() {
  const [job, setJob] = useState<{ asset: Asset; done: (uri: string) => void; fail: (e: unknown) => void }>();
  const view = useRef<ViewInstance>(null);
  const stamp = (asset: Asset) => new Promise<string>((done, fail) => {
    if (Platform.OS === 'web') return done(asset.uri); // الويب للمعاينة فقط
    const timer = setTimeout(() => fail(new Error('watermark_timeout')), 20000);
    setJob({ asset, done: (u) => { clearTimeout(timer); done(u); }, fail: (e) => { clearTimeout(timer); fail(e); } });
  });
  const ratio = job ? (job.asset.height || 1) / (job.asset.width || 1) : 1;
  const out = Math.min(job?.asset.width || 1280, 1280);
  const stage = job ? (
    <View key={job.asset.uri} ref={view} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: -5000, top: 0, width: 360, height: 360 * ratio }}>
      <Image source={{ uri: job.asset.uri }} fadeDuration={0} style={{ width: 360, height: 360 * ratio }} onError={() => job.fail(new Error('image'))}
        onLoad={() => setTimeout(() => captureRef(view, { format: 'jpg', quality: 0.8, result: 'tmpfile', width: out, height: Math.round(out * ratio) }).then(job.done, job.fail), 120)} />
      <View style={{ position: 'absolute', bottom: 10, left: 0, right: 0, alignItems: 'center' }}><Mark size={22} /></View>
    </View>
  ) : null;
  return { stamp, stage };
}

/** يرفع ملفاً لمجلد المستخدم ويرجّع مساره */
export async function upload(userId: string, uri: string, mime: string, i: number, bucket = 'pet-photos') {
  const body = await (await fetch(uri)).arrayBuffer();
  const ext = mime === 'video/quicktime' ? 'mov' : mime.split('/')[1];
  const path = `${userId}/${Date.now()}-${i}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: mime });
  if (error) throw error;
  return path;
}
