import {Platform} from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import {watchDevice} from './wishlistStore';

export const pushSupported=true;

export function listenForPush(openSet){
  let seen;
  const receive=response=>{
    const notification=response?.notification;
    const number=notification?.request.content.data?.setNumber;
    const id=notification?.request.identifier;
    if(id!==seen && typeof number==='string' && /^\d{4,7}$/.test(number)){
      seen=id;
      openSet(number);
      Notifications.clearLastNotificationResponse();
    }
  };
  const subscription=Notifications.addNotificationResponseReceivedListener(receive);
  receive(Notifications.getLastNotificationResponse());
  return ()=>subscription.remove();
}

export async function changePush(enabled,restocks){
  const base=process.env.EXPO_PUBLIC_BRICKWATCH_API_URL;
  const projectId=process.env.EXPO_PUBLIC_EAS_PROJECT_ID || Constants.expoConfig?.extra?.eas?.projectId;
  if(!base || (enabled&&!projectId))throw Error('Push credentials or API are missing');
  let expo_token=null;
  if(enabled){
    if(Platform.OS==='android'){
      await Notifications.setNotificationChannelAsync('price-alerts',{
        name:'Price alerts',importance:Notifications.AndroidImportance.DEFAULT,
      });
    }
    const permission=await Notifications.getPermissionsAsync();
    if(!permission.granted && !(await Notifications.requestPermissionsAsync()).granted)throw Error('Permission not granted');
    expo_token=(await Notifications.getExpoPushTokenAsync({projectId})).data;
  }
  const token=await watchDevice(base);
  const response=await fetch(base+'/push/device',{method:'PUT',headers:{
    Authorization:'Bearer '+token,'Content-Type':'application/json',
  },body:JSON.stringify({expo_token,restocks})});
  if(!response.ok)throw Error('Could not update push registration');
}


export async function testPush(number){
  const base=process.env.EXPO_PUBLIC_BRICKWATCH_API_URL;
  const token=await watchDevice(base);
  const response=await fetch(base+'/push/test',{method:'PUT',headers:{
    Authorization:'Bearer '+token,'Content-Type':'application/json',
  },body:JSON.stringify({number})});
  if(!response.ok)throw Error('Test request unavailable or rate-limited');
}
