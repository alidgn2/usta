// Device registration is deliberately not invoked until the server dispatcher and
// platform credentials have been configured and tested on development builds.
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import type { Language } from './translations';

export async function registerPushDevice(language:Language):Promise<string> {
  if (!supabase || !Device.isDevice || Constants.appOwnership === 'expo') throw new Error('Push requires a device development build');
  const projectId=Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof projectId!=='string' || (Platform.OS!=='ios' && Platform.OS!=='android')) throw new Error('Push configuration unavailable');
  const Notifications=await import('expo-notifications');
  const current=await Notifications.getPermissionsAsync();
  const permission=current.granted?current:await Notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Notification permission not granted');
  if (Platform.OS==='android') await Notifications.setNotificationChannelAsync('default',{name:'PRISKOČI',importance:Notifications.AndroidImportance.DEFAULT});
  const token=(await Notifications.getExpoPushTokenAsync({projectId})).data;
  const {error}=await supabase.rpc('priskoci_register_push',{p_token:token,p_platform:Platform.OS,p_language:language});
  if(error)throw error;
  return token;
}

export async function unregisterPushDevice(token:string):Promise<void> {
  if(!supabase)return;
  const {error}=await supabase.rpc('priskoci_unregister_push',{p_token:token});
  if(error)throw error;
}
