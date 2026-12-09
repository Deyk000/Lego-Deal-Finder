import React,{useEffect,useState} from 'react';
import {Platform,ScrollView,StatusBar,TextInput,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {Bell,Box,Check,Grid2X2,Heart,House,ScanLine,Settings2,Tag,X} from 'lucide-react-native';
import {Browse,Deals,Details,Home,Wishlist} from './Screens';
import Scanner from './Scanner';
import {catalogue,initialSaved,initialTargets} from './fixtures';
import {liveProducts} from './liveData';
import {useWishlist} from './wishlistStore';
import {useLocalCatalogue} from '../../local/catalogueHook';
import {exportBackup,importBackup} from '../../local/backup';
import {getCatalogue} from '../../local/store';
import {changePush,listenForPush,pushSupported,testPush} from './devicePush';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {dark,IconButton,Label,light,row,ShopContext,spread,Tap} from './ui';

const review=process.env.EXPO_PUBLIC_DESIGN_REVIEW==='1';
const tabs=[['Home','Начало',House,Home],['Browse','Каталог',Grid2X2,Browse],['Scan','Сканирай',ScanLine,null],['Deals','Оферти',Tag,Deals],['Wishlist','Любими',Heart,Wishlist]];
function Shop(){
  const [night,theme]=useState(false),[bg,language]=useState(false),[tab,setTab]=useState('Home'),[detail,setDetail]=useState(null),[scan,setScan]=useState(false);
  const [panel,setPanel]=useState(''),[reviewSaved,setSaved]=useState(initialSaved),[reviewTargets,setTargets]=useState(initialTargets),[reviewAlerts,setAlerts]=useState(review?{'10311':true,'75375':true}:{});
  const [wishlist,updateWishlist,restoreWishlist]=useWishlist(review);
  const saved=review?reviewSaved:Object.keys(wishlist);
  const targets=review?reviewTargets:Object.fromEntries(Object.entries(wishlist).map(([id,item])=>[id,item.target]));
  const alerts=review?reviewAlerts:Object.fromEntries(Object.entries(wishlist).map(([id,item])=>[id,item.alert]));
  const [target,setTarget]=useState(null),[value,setValue]=useState(''),[error,setError]=useState(false);
  const [interests,setInterests]=useState([]),[interestsLoaded,setInterestsLoaded]=useState(false);
  useEffect(()=>{
    if(review)return;
    AsyncStorage.getItem('brickwatch.interests.v1').then(value=>{
      const stored=JSON.parse(value);
      if(Array.isArray(stored))setInterests(stored.slice(0,20));
    }).catch(()=>{}).finally(()=>setInterestsLoaded(true));
  },[]);
  useEffect(()=>{
    if(interestsLoaded)AsyncStorage.setItem('brickwatch.interests.v1',JSON.stringify(interests)).catch(()=>{});
  },[interests,interestsLoaded]);
  const open=product=>{
    setDetail(product);
    if(!review && interestsLoaded && product?.price!=null)
      setInterests(prior=>[{id:product.id,theme:product.theme},...prior.filter(item=>item.id!==product.id)].slice(0,20));
  };
  const [pushPrefs,setPushPrefs]=useState({enabled:false,restocks:false}),[pushError,setPushError]=useState(false);
  const [pushBusy,setPushBusy]=useState(false),[jump,setJump]=useState(null);
  useEffect(()=>{
    if(review||!pushSupported)return;
    AsyncStorage.getItem('brickwatch.push.v1').then(value=>{if(value)setPushPrefs(JSON.parse(value));}).catch(()=>{});
    return listenForPush(setJump);
  },[]);
  const local=useLocalCatalogue(review);
  const issue=local.state==='offline';
  const active=review?catalogue.filter(m=>m.usStatus!=='Retired Product'&&m.price!==null)
    :liveProducts(local.live,local.clock);
  const retained=review?[]:liveProducts(local.cached,local.clock,true,true);
  const products=review?catalogue:[...new Map([...retained,...active].map(m=>[m.id,m])).values()];
  const browsable=review?active:local.state==='online'&&active.length?active:products;
  const byId=id=>products.find(m=>m.id===id) || (wishlist[id] ? {...wishlist[id].product,price:null,history:[],offers:[]} : null);
  async function recognize(numbers,barcodes,signal){
    const found=await local.recognize(numbers,barcodes,signal);
    const cached=liveProducts(found.rows,Date.now(),true,true);
    const current=liveProducts(found.live,Date.now());
    return [...new Map([...cached,...current].map(m=>[m.id,m])).values()];
  }
  const [appearanceLoaded,setAppearanceLoaded]=useState(false),[backupResult,setBackupResult]=useState('');
  useEffect(()=>{
    if(review)return;
    getCatalogue().then(repo=>repo.get('appearance')).then(prefs=>{
      if(prefs){theme(prefs.night===true);language(prefs.bg===true);}
    }).catch(()=>{}).finally(()=>setAppearanceLoaded(true));
  },[]);
  useEffect(()=>{
    if(!review&&appearanceLoaded)getCatalogue().then(repo=>repo.set('appearance',{night,bg})).catch(()=>{});
  },[night,bg,appearanceLoaded]);
  async function changeBackup(importing){
    setBackupResult('');
    try{
      if(!importing){await exportBackup();return;}
      const result=await importBackup();
      if(!result)return;
      local.setCached(result.items);
      if(result.wishlist)restoreWishlist(result.wishlist);
      if(result.settings){theme(result.settings.night);language(result.settings.bg);}
      setBackupResult(tr('Backup imported','Архивът е внесен'));
    }catch{setBackupResult(tr('Could not read or save backup','Архивът не можа да се прочете или запише'));}
  }
  useEffect(()=>{
    if(!jump||local.state==='loading')return;
    const controller=new AbortController();
    recognize([jump],[],controller.signal).then(([match])=>{
      if(match){setScan(false);setTab('Browse');open(match);}
      setJump(null);
    }).catch(()=>{});
    return ()=>controller.abort();
  },[jump,local.state]);
  const [testStatus,setTestStatus]=useState(null);
  async function requestPushTest(){
    if(!active[0]||testStatus==='pending')return;
    setTestStatus('pending');
    try{await testPush(active[0].id);setTestStatus('queued');}
    catch{setTestStatus('error');}
  }
  async function savePush(prefs){
    if(pushBusy)return;
    setPushBusy(true);setPushError(false);
    try{
      await changePush(prefs.enabled,prefs.restocks);
      await AsyncStorage.setItem('brickwatch.push.v1',JSON.stringify(prefs));
      setPushPrefs(prefs);
    }catch{setPushError(true);}
    finally{setPushBusy(false);}
  }
  const currentDetail=detail&&(review?detail:byId(detail.id)||{...detail,price:null,offers:[]});
  const p=night?dark:light, tr=(en,bul)=>bg?bul:en;
  const money=n=>new Intl.NumberFormat(bg?'bg-BG':'en-IE',{style:'currency',currency:'EUR'}).format(n);
  const go=t=>{setPanel('');if(t==='Scan'){setScan(true);return;}setTab(t);open(null);};
  const snapshot=m=>({id:m.id,name:m.name,theme:m.theme,photos:m.photos,gtin:m.gtin,status:m.status});
  const toggle=(id,supplied)=>{
    if(review){setSaved(items=>items.includes(id)?items.filter(v=>v!==id):[...items,id]);return;}
    const product=byId(id)||supplied;
    if(!product)return;
    updateWishlist(entries=>{
      if(entries[id]){const next={...entries};delete next[id];return next;}
      return {...entries,[id]:{product:snapshot(product)}};
    });
  };
  const toggleAlert=id=>{
    if(review){setAlerts(old=>({...old,[id]:!old[id]}));return;}
    updateWishlist(entries=>entries[id]?{...entries,[id]:{...entries[id],alert:!entries[id].alert}}:entries);
  };
  const edit=m=>{setTarget(m);setValue(targets[m.id]?.toString()||'');setError(false);setPanel('target');};
  const apply=()=>{const normalized=value.trim().replace(',','.');
    if(!/^\d{1,6}(\.\d{1,2})?$/.test(normalized)||Number(normalized)<=0){setError(true);return;}
    if(review){setTargets(old=>({...old,[target.id]:Number(normalized)}));setSaved(old=>old.includes(target.id)?old:[...old,target.id]);}
    else updateWishlist(entries=>({...entries,[target.id]:{...entries[target.id],product:snapshot(target),target:Number(normalized)}}));
    setPanel('');};
  return <ShopContext.Provider value={{p,tr,money,go,open,saved,toggle,targets,alerts,toggleAlert,edit,active,byId,products,review,issue,recognize,interests,browsable,lastSync:local.lastSync,refresh:local.refresh,offline:local.state!=='online'}}>
    <SafeAreaView style={{flex:1,backgroundColor:p.bg}}><StatusBar barStyle={night?'light-content':'dark-content'}/>
    {!scan&&<View style={{...spread,paddingHorizontal:14,minHeight:52}}>
      <View style={{...row,gap:7}}><View style={{backgroundColor:p.active,padding:5,borderRadius:6}}><Box size={18} strokeWidth={2} color={p.bg}/></View><Label size={21} weight="700">Brickwatch</Label></View>
      <View style={row}><IconButton icon={Bell} label="Notifications" onPress={()=>setPanel('notifications')}/><IconButton icon={Settings2} label="Settings" onPress={()=>setPanel('settings')}/></View>
    </View>}
    {review&&<View style={{paddingHorizontal:18,paddingVertical:4,backgroundColor:p.tint}}><Label color={p.accent} size={11} weight="600">{tr('Private preview · sample prices and stock','Личен преглед · примерни цени и наличности')}</Label></View>}
    {tabs.filter(t=>t[3]).map(([name,,,Screen])=><ScrollView key={name} testID={'page-'+name} style={{flex:1,display:tab===name&&!detail&&!scan?'flex':'none'}} contentContainerStyle={{paddingHorizontal:18,paddingTop:name==='Home'?12:0,paddingBottom:20}} keyboardShouldPersistTaps="handled"><Screen/></ScrollView>)}
    {detail&&<ScrollView testID="page-Detail" key={detail.id} style={{flex:1,display:scan?'none':'flex'}} contentContainerStyle={{paddingHorizontal:18,paddingBottom:18}}><Details m={currentDetail} back={()=>open(null)}/></ScrollView>}
    {scan?<Scanner close={()=>setScan(false)}/>:<View style={{...row,borderTopWidth:1,borderColor:p.line,paddingVertical:3,backgroundColor:p.panel}}>{tabs.map(([name,bul,Icon])=>{
      const active=tab===name,central=name==='Scan',color=active?p.accent:p.muted;
      return <Tap key={name} label={'Tab '+name} onPress={()=>go(name)} style={{flex:1,alignItems:'center',minHeight:54,gap:2}}>
      <View style={{height:28,minWidth:34,alignItems:'center',justifyContent:'center',borderRadius:7,backgroundColor:central?p.active:'transparent'}}><Icon color={central?p.bg:color} size={20} strokeWidth={active?2.3:1.75}/></View><Label size={11} color={color} weight={active?'700':'500'}>{tr(name,bul)}</Label></Tap>;})}</View>}
    {!!panel&&<View style={{position:'absolute',inset:0,left:0,right:0,bottom:0,top:0,justifyContent:'flex-end',backgroundColor:'#0007'}}>
      <View style={{padding:20,gap:8,backgroundColor:p.panel,borderTopLeftRadius:15,borderTopRightRadius:15}}>
      <View style={spread}><Label size={20} weight="700">{panel==='settings'?tr('Settings','Настройки'):panel==='target'?tr('Target price','Целева цена'):tr('Notifications','Известия')}</Label><IconButton label="Close panel" icon={X} onPress={()=>setPanel('')}/></View>
      {panel==='settings'?<><Tap label="Theme" onPress={()=>theme(!night)}><Label>{tr('Appearance','Тема')}　{night?tr('Dark','Тъмна'):tr('Light','Светла')}</Label></Tap><Tap label="Language" onPress={()=>language(!bg)}><Label>{tr('Language','Език')}　{bg?'Български':'English'}</Label></Tap>{!review&&<>
        <Tap label="Refresh catalogue" onPress={local.refresh}><Label>{tr('Refresh catalogue','Обнови каталога')}</Label></Tap>
        {local.directCollectionSupported&&<>
          <Tap label="Check Bulgarian stores" onPress={()=>local.collect(saved)}><Label>{tr('Check Bulgarian stores','Провери българските магазини')}</Label></Tap>
          {local.collection&&<Label color={p.muted} accessibilityLiveRegion="polite">{local.collection.state==='working'
            ? [tr('Checking','Проверка'),local.collection.name].filter(Boolean).join(' · ')
            : local.collection.state==='failed' ? tr('Store check failed','Проверката е неуспешна')
            : `${local.collection.qualified} ${tr('verified','потвърдени')} · ${local.collection.issues} ${tr('failed checks','неуспешни проверки')}${local.collection.pending?tr(' · Check again to continue',' · Провери отново за продължение'):''}`}</Label>}
        </>}
        <Tap label="Import catalogue backup" onPress={()=>changeBackup(true)}><Label>{tr('Import catalogue backup','Внеси архив на каталога')}</Label></Tap>
        <Tap label="Export private backup" onPress={()=>changeBackup(false)}><Label>{tr('Export private backup','Запази личен архив')}</Label></Tap>
        {!!backupResult&&<Label color={p.muted}>{backupResult}</Label>}</>}</>:
       panel==='target'?<><Label>{target.name}</Label><TextInput accessibilityLabel="Target amount" keyboardType="decimal-pad" value={value} onChangeText={setValue} style={{fontSize:20,color:p.ink,backgroundColor:p.soft,borderRadius:6,padding:12}}/>
       {error&&<Label>{tr('Enter a positive euro amount','Въведи положителна сума в евро')}</Label>}<Tap label="Save target" onPress={apply} style={{alignItems:'center',backgroundColor:p.active,borderRadius:7}}><Label weight="600" color={p.bg}>{tr('Save target','Запази целта')}</Label></Tap></>:
       (!review&&pushSupported?<><Tap label="Device alerts" onPress={()=>savePush({...pushPrefs,enabled:!pushPrefs.enabled})}><Label>{pushPrefs.enabled?tr('Disable device alerts','Изключи известията'):tr('Enable device alerts','Включи известията')}</Label></Tap>
       {pushPrefs.enabled&&<Tap label="Restock alerts" onPress={()=>savePush({...pushPrefs,restocks:!pushPrefs.restocks})}><Label>{pushPrefs.restocks?tr('Restock alerts on','Известия при зареждане вкл.'):tr('Restock alerts off','Известия при зареждане изкл.')}</Label></Tap>}
       {pushPrefs.enabled&&process.env.EXPO_PUBLIC_BRICKWATCH_PUSH_TEST==='1'&&active.length>0&&
         <Tap label="Send test notification" onPress={requestPushTest}><Label>{tr('Send test notification','Изпрати тестово известие')}</Label></Tap>}
       {testStatus==='queued'&&<Label color={p.muted}>{tr('Test queued','Тестът е в опашката')}</Label>}
       {testStatus==='error'&&<Label color={p.muted}>{tr('Test unavailable. Try later.','Тестът е недостъпен. Опитайте по-късно.')}</Label>}
       {pushError&&<Label color={p.muted}>{tr('Could not update push notifications','Известията не бяха обновени')}</Label>}</>:<Label color={p.muted}>{tr('No new alerts','Няма нови известия')}</Label>)}</View></View>}
    </SafeAreaView></ShopContext.Provider>;
}
export default function ShoppingReview(){return <SafeAreaProvider><Shop/></SafeAreaProvider>;}
