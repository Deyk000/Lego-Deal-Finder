import AsyncStorage from '@react-native-async-storage/async-storage';
import {catalogueRepository} from './repository.mjs';
import {keyFor,mergeItem} from './model.mjs';

const key='brickwatch.catalogue.v1';
const read=async()=>JSON.parse(await AsyncStorage.getItem(key)) || {items:[],archive:[],prefs:{}};
const repository=catalogueRepository({
  items:async()=>(await read()).items,
  archive:async()=>(await read()).archive,
  preference:async key=>(await read()).prefs[key]??null,
  async write({rows=[],archive=[],prefs={},historical=false}){
    const previous=await read();
    const items=new Map(previous.items.map(row=>[keyFor(row),row]));
    for(const row of rows)items.set(keyFor(row),mergeItem(items.get(keyFor(row)),row,historical));
    const evidence=new Map(previous.archive.map(row=>[row.kind+'\0'+row.key,row]));
    for(const row of archive)if(!evidence.has(row.kind+'\0'+row.key))evidence.set(row.kind+'\0'+row.key,row);
    await AsyncStorage.setItem(key,JSON.stringify({items:[...items.values()],archive:[...evidence.values()],
      prefs:{...previous.prefs,...prefs}}));
  },
});

export async function getCatalogue(){return repository;}
