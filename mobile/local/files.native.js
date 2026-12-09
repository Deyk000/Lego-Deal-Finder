import * as DocumentPicker from 'expo-document-picker';
import {File,Paths} from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function readBackup(){
  const result=await DocumentPicker.getDocumentAsync({type:['application/json','text/plain','application/octet-stream'],copyToCacheDirectory:true});
  if(result.canceled)return null;
  const asset=result.assets[0];
  const file=new File(asset.uri);
  if(file.size>48*1024*1024)throw Error('Backup exceeds the import limit');
  return file.text();
}

export async function shareBackup(text){
  if(!(await Sharing.isAvailableAsync()))throw Error('Sharing unavailable');
  const file=new File(Paths.cache,'brickwatch-local-backup.json');
  file.create({overwrite:true});
  file.write(text);
  await Sharing.shareAsync(file.uri,{mimeType:'application/json'});
}
