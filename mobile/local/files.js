import * as DocumentPicker from 'expo-document-picker';

export async function readBackup(){
  const result=await DocumentPicker.getDocumentAsync({type:['application/json','text/plain','application/octet-stream']});
  if(result.canceled)return null;
  const asset=result.assets[0];
  if(!asset.file||asset.file.size>48*1024*1024)throw Error('Invalid backup file');
  return asset.file.text();
}

export async function shareBackup(text){
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download='brickwatch-local-backup.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
