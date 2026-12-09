import React,{useEffect,useRef,useState} from 'react';
import {BackHandler,Platform,ScrollView,StatusBar,TextInput,View,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView,useSafeAreaInsets} from 'react-native-safe-area-context';
import {Bell,Box,Check,Grid2X2,Heart,House,ScanLine,Settings2,Tag,X} from 'lucide-react-native';
import {Browse,Deals,Details,Home,Wishlist} from './Screens';
import Scanner from './Scanner';
import {shopLayout} from './layout.mjs';
import {changeProduct,emptyScanner,scrollKey} from './session.mjs';
import {useShopSession} from './useShopSession';
import ShopPane from './ShopPane';
import {catalogue,initialSaved,initialTargets} from './fixtures';
import {catalogueView,liveProducts} from './liveData';
import {useWishlist} from './wishlistStore';
import {useLocalCatalogue} from '../../local/catalogueHook';
import {exportBackup,importBackup} from '../../local/backup';
import {getCatalogue} from '../../local/store';
import {changePush,listenForPush,pushSupported,testPush} from './devicePush';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {dark,IconButton,Label,light,row,ShopContext,spread,Tap} from './ui';

const review=process.env.EXPO_PUBLIC_DESIGN_REVIEW==='1';
const tabs=[['Home','Начало',House,Home],['Browse','Каталог',Grid2X2,Browse],['Scan','Сканирай',ScanLine,null],['Deals','Оферти',Tag,Deals],['Wishlist','Любими',Heart,Wishlist]];
function collectionDate(time,bg){
  const date=new Date(time*1000);
  return Number.isFinite(date.getTime())?new Intl.DateTimeFormat(bg?'bg-BG':'en-GB',{
    dateStyle:'short',timeStyle:'short',timeZone:'Europe/Sofia',
  }).format(date):'—';
}

function diagnosticLabel(reason,tr){
  const labels={connection:['Connection','Връзка'],timeout:['Timeout','Изтекло време'],http:['HTTP error','HTTP грешка'],
    rate_limit:['Rate limit','Лимит на заявките'],cooldown:['Cooldown','Изчакване'],access:['Access restricted','Ограничен достъп'],
    parsing:['Page format','Формат на страницата'],identity:['Identity','Идентичност'],lifecycle:['Lifecycle proof','Данни за жизнен цикъл'],
    online_delivery:['Online delivery unconfirmed','Непотвърдена онлайн доставка'],out_of_stock:['Out of stock','Изчерпан'],
    discontinued:['Removed listing','Премахната обява'],stale_response:['Stale response','Остарял отговор']};
  return tr(...(labels[reason]??['Withheld','Задържани']));
}
function Shop(){
  const {width,fontScale}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const layout=shopLayout(width-insets.left-insets.right,fontScale);
  const content={width:'100%',maxWidth:layout.contentWidth,alignSelf:'center',paddingHorizontal:layout.gutter};
  const [night,theme]=useState(false),[bg,language]=useState(false);
  const {session,ready,update,rememberScroll}=useShopSession(review);
  const {tab,scan,panel,value,detailId,targetId,offsets}=session;
  const opened=useRef(null);
  const setPanel=panel=>update({panel});
  const setValue=value=>update({value});
  const closeScan=()=>update({scan:false,scanner:emptyScanner});
  const [reviewSaved,setSaved]=useState(initialSaved),[reviewTargets,setTargets]=useState(initialTargets),[reviewAlerts,setAlerts]=useState(review?{'10311':true,'75375':true}:{});
  const [wishlist,updateWishlist,restoreWishlist,wishlistReady]=useWishlist(review);
  const saved=review?reviewSaved:Object.keys(wishlist);
  const targets=review?reviewTargets:Object.fromEntries(Object.entries(wishlist).map(([id,item])=>[id,item.target]));
  const alerts=review?reviewAlerts:Object.fromEntries(Object.entries(wishlist).map(([id,item])=>[id,item.alert]));
  const [error,setError]=useState(false);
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
    opened.current=product;
    update(previous=>changeProduct(previous,product?.id??null));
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
  const local=useLocalCatalogue(review,saved,wishlistReady);
  const issue=local.state==='offline';
  const reviewActive=review?catalogue.filter(m=>m.usStatus!=='Retired Product'&&m.price!==null):[];
  const {active,products,browsable}=review?{active:reviewActive,products:catalogue,browsable:reviewActive}:
    catalogueView(local.cached,local.live,local.clock);
  const byId=id=>products.find(m=>m.id===id) || (wishlist[id] ? {...wishlist[id].product,price:null,history:[],offers:[]} : null);
  const detail=detailId?(byId(detailId)||(opened.current?.id===detailId?opened.current:null)):null;
  const target=targetId?(byId(targetId)||(detail?.id===targetId?detail:null)):null;
  useEffect(()=>{
    if(Platform.OS!=='android')return;
    const back=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(panel){setPanel('');return true;}
      if(scan){closeScan();return true;}
      if(detailId){open(null);return true;}
      if(tab!=='Home'){update({tab:'Home'});return true;}
      return false;
    });
    return ()=>back.remove();
  },[panel,scan,detailId,tab]);
  async function recognize(numbers,barcodes,signal){
    const found=await local.recognize(numbers,barcodes,signal);
    const cached=liveProducts(found.rows,Date.now(),true,true);
    const current=liveProducts(found.live,Date.now());
    return [...new Map([...cached,...current].map(m=>[m.id,m])).values()];
  }
  const appearanceChanges=useRef(new Set());
  const [appearanceLoaded,setAppearanceLoaded]=useState(false),[backupResult,setBackupResult]=useState('');
  const changeTheme=()=>{appearanceChanges.current.add('night');theme(!night);};
  const changeLanguage=()=>{appearanceChanges.current.add('bg');language(!bg);};
  useEffect(()=>{
    if(review)return;
    getCatalogue().then(repo=>repo.get('appearance')).then(prefs=>{
      if(prefs&&!appearanceChanges.current.has('night'))theme(prefs.night===true);
      if(prefs&&!appearanceChanges.current.has('bg'))language(prefs.bg===true);
    }).catch(()=>{}).finally(()=>setAppearanceLoaded(true));
  },[]);
  useEffect(()=>{
    if(!review&&appearanceLoaded&&appearanceChanges.current.size)getCatalogue().then(repo=>repo.set('appearance',{night,bg})).catch(()=>{});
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
      if(match){update({scan:false,tab:'Browse'});open(match);}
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
  const splitBrowse=layout.browseSplit&&tab==='Browse'&&Boolean(detail);
  const browseLayout=splitBrowse?shopLayout(layout.browsePaneWidth,fontScale):layout;
  const currentDetail=detail&&(review?detail:byId(detail.id)||{...detail,price:null,offers:[]});
  const p=night?dark:light, tr=(en,bul)=>bg?bul:en;
  const money=n=>new Intl.NumberFormat(bg?'bg-BG':'en-IE',{style:'currency',currency:'EUR'}).format(n);
  const go=t=>{if(t==='Scan'){update({panel:'',scan:true,scanner:emptyScanner});return;}
    update(previous=>({...changeProduct(previous,null),tab:t,panel:''}));};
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
  const edit=m=>{update({targetId:m.id,value:targets[m.id]?.toString()||'',panel:'target'});setError(false);};
  const apply=()=>{if(!target)return;const normalized=value.trim().replace(',','.');
    if(!/^\d{1,6}(\.\d{1,2})?$/.test(normalized)||Number(normalized)<=0){setError(true);return;}
    if(review){setTargets(old=>({...old,[target.id]:Number(normalized)}));setSaved(old=>old.includes(target.id)?old:[...old,target.id]);}
    else updateWishlist(entries=>({...entries,[target.id]:{...entries[target.id],product:snapshot(target),target:Number(normalized)}}));
    setPanel('');};
  return <ShopContext.Provider value={{p,tr,money,go,session,updateSession:update,layout:splitBrowse?{...layout,detailSplit:false}:layout,browseLayout,open,saved,toggle,targets,alerts,toggleAlert,edit,active,byId,products,review,issue,recognize,interests,browsable,lastSync:local.lastSync,refresh:local.refresh,offline:local.state!=='online',photoOffline:!local.connected}}>
    <SafeAreaView style={{flex:1,backgroundColor:p.bg}}><StatusBar barStyle={night?'light-content':'dark-content'}/>
    {!scan&&<View style={{...content,...spread,paddingHorizontal:layout.medium?layout.gutter:14,minHeight:52}}>
      <View style={{...row,gap:7}}><View style={{backgroundColor:p.active,padding:5,borderRadius:6}}><Box size={18} strokeWidth={2} color={p.bg}/></View><Label size={21} weight="700">Brickwatch</Label></View>
      <View style={row}><IconButton icon={Bell} label="Notifications" onPress={()=>setPanel('notifications')}/><IconButton icon={Settings2} label="Settings" onPress={()=>setPanel('settings')}/></View>
    </View>}
    {review&&<View style={{paddingHorizontal:18,paddingVertical:4,backgroundColor:p.tint}}><Label color={p.accent} size={11} weight="600">{tr('Private preview · sample prices and stock','Личен преглед · примерни цени и наличности')}</Label></View>}
    <View testID="shop-workspace" style={{flex:1,flexDirection:'row',width:'100%',maxWidth:layout.contentWidth,alignSelf:'center',display:scan?'none':'flex'}}>
    {tabs.filter(t=>t[3]).map(([name,,,Screen])=>{
      const visible=tab===name&&(!detail||splitBrowse)&&!scan;
      return <ShopPane key={name} route={name} ready={ready} visible={visible} offset={offsets[name]??0} rememberScroll={rememberScroll}
        testID={'page-'+name} style={{flex:1,minWidth:0,display:visible?'flex':'none'}}
        contentContainerStyle={{...content,paddingHorizontal:name==='Browse'?browseLayout.gutter:layout.gutter,paddingTop:name==='Home'?12:0,paddingBottom:20}}><Screen/></ShopPane>;
    })}
    {detail&&<ShopPane testID="page-Detail" key={detail.id} route={scrollKey('Detail',detail.id)} ready={ready} visible={!scan}
      offset={offsets[scrollKey('Detail',detail.id)]??0} rememberScroll={rememberScroll}
      style={splitBrowse?{width:layout.contentWidth-layout.browsePaneWidth,flexGrow:0,flexShrink:0,borderLeftWidth:1,borderColor:p.line}:{flex:1}}
      contentContainerStyle={{...content,paddingHorizontal:splitBrowse?18:layout.gutter,paddingBottom:18}}><Details m={currentDetail} back={()=>open(null)}/></ShopPane>}
    </View>
    {scan?<Scanner close={closeScan}/>:<View style={{borderTopWidth:1,borderColor:p.line,paddingVertical:3,backgroundColor:p.panel}}><View style={{...row,width:'100%',maxWidth:layout.navigationWidth,alignSelf:'center'}}>{tabs.map(([name,bul,Icon])=>{
      const active=tab===name,central=name==='Scan',color=active?p.accent:p.muted;
      return <Tap key={name} label={'Tab '+name} onPress={()=>go(name)} style={{flex:1,alignItems:'center',minHeight:54,gap:2}}>
      <View style={{height:28,minWidth:34,alignItems:'center',justifyContent:'center',borderRadius:7,backgroundColor:central?p.active:'transparent'}}><Icon color={central?p.bg:color} size={20} strokeWidth={active?2.3:1.75}/></View><Label size={11} color={color} weight={active?'700':'500'} style={{textAlign:'center'}}>{tr(name,bul)}</Label></Tap>;})}</View></View>}
    {!!panel&&<View style={{position:'absolute',inset:0,left:0,right:0,bottom:0,top:0,justifyContent:layout.medium?'center':'flex-end',alignItems:'center',backgroundColor:'#0007',paddingHorizontal:layout.medium?24:0,paddingTop:insets.top,paddingBottom:insets.bottom}}>
      <View accessibilityViewIsModal testID="shop-panel" style={{width:'100%',maxWidth:layout.panelWidth,maxHeight:'100%',flexShrink:1,backgroundColor:p.panel,borderRadius:layout.medium?15:0,borderTopLeftRadius:15,borderTopRightRadius:15}}>
      <ScrollView keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={{padding:20,gap:8}}>
      <View style={spread}><Label size={20} weight="700">{panel==='settings'?tr('Settings','Настройки'):panel==='target'?tr('Target price','Целева цена'):tr('Notifications','Известия')}</Label><IconButton label="Close panel" icon={X} onPress={()=>setPanel('')}/></View>
      {panel==='settings'?<><Tap label="Theme" onPress={changeTheme}><Label>{tr('Appearance','Тема')}　{night?tr('Dark','Тъмна'):tr('Light','Светла')}</Label></Tap><Tap label="Language" onPress={changeLanguage}><Label>{tr('Language','Език')}　{bg?'Български':'English'}</Label></Tap>{!review&&<>
        <Tap label="Refresh catalogue" onPress={local.refresh}><Label>{tr('Refresh catalogue','Обнови каталога')}</Label></Tap>
        {local.directCollectionSupported&&<>
          <Tap label="Check Bulgarian stores" onPress={local.collect}><Label>{tr('Check Bulgarian stores','Провери българските магазини')}</Label></Tap>
          {local.collection?.state==='working'&&<View style={{...row,gap:12,flexWrap:'wrap'}}>
            <Tap label="Pause collection" onPress={()=>local.stopCollection('paused')}><Label>{tr('Pause','Пауза')}</Label></Tap>
            <Tap label="Stop collection" onPress={()=>local.stopCollection('cancelled')}><Label>{tr('Stop','Спри')}</Label></Tap>
          </View>}
          {local.collection&&<Label color={p.muted} accessibilityLiveRegion="polite">{[
            local.collection.state==='working'?[tr('Checking','Проверка'),local.collection.name].filter(Boolean).join(' · '):
              local.collection.state==='interrupted'?tr('Last check interrupted','Последната проверка е прекъсната'):
              local.collection.state==='paused'?(local.collection.reason==='budget'?tr('Batch limit reached','Достигнат е лимитът за проверка'):
                local.collection.reason==='wifi_required'?tr('Connect to Wi-Fi to continue','Свържи се с Wi-Fi за продължение'):tr('Paused','На пауза')):
              local.collection.state==='cancelled'?tr('Stopped','Спряно'):
              local.collection.state==='failed'?tr('Store check failed','Проверката е неуспешна'):null,
            ...[['qualified','verified','потвърдени'],['processed','processed','обработени'],
              ['failed','failed checks','неуспешни проверки'],['withheld','withheld','без потвърдена оферта'],
              ['pending','pending','чакащи'],['eligible','ready to check','готови за проверка']]
              .map(([key,en,bg])=>Number.isInteger(local.collection[key])?`${local.collection[key]} ${tr(en,bg)}`:null),
            local.collection.state==='interrupted'||(local.collection.state!=='working'&&local.collection.incomplete)
              ?tr('Check again to continue','Провери отново за продължение'):null,
          ].filter(Boolean).join(' · ')}</Label>}
          {local.collection?.sources?.map(source=>{
            const diagnostics=Object.entries(source.diagnostics).map(([reason,total])=>`${diagnosticLabel(reason,tr)} ${total}`);
            return diagnostics.length>0&&<Label key={source.name} size={12} color={p.muted}>{source.name} · {diagnostics.join(' · ')}</Label>;
          })}
          {local.lastVerified!=null&&<Label size={12} color={p.muted}>{tr('Last confirmed offer','Последна потвърдена оферта')} · {collectionDate(local.lastVerified,bg)}</Label>}
          {local.collectionPlan?.nextAt!=null&&local.collectionSettings?.automatic&&!local.collectionSettings.held&&
            <Label size={12} color={p.muted}>{tr('Next due when allowed','Следваща възможна проверка')} · {collectionDate(local.collectionPlan.nextAt,bg)}</Label>}
          {local.collectionSettings&&[
            ['automatic','Automatic refresh','Автоматично обновяване'],['wifiOnly','Catalogue on Wi-Fi','Каталог през Wi-Fi'],
            ['protectBattery','Protect low battery','Пази батерията'],['chargingOnly','Automatic only while charging','Автоматично само при зареждане'],
          ].map(([key,en,bul])=><Tap key={key} label={en} onPress={()=>local.setCollectionSettings({[key]:!local.collectionSettings[key],
            ...(key==='automatic'?{held:false}:null)})} style={{...spread,gap:12}}>
            <Label style={{flexShrink:1}}>{tr(en,bul)}</Label><Label color={p.muted}>{local.collectionSettings[key]?tr('On','Вкл.'):tr('Off','Изкл.')}</Label>
          </Tap>)}
        </>}
        <Tap label="Import catalogue backup" onPress={()=>changeBackup(true)}><Label>{tr('Import catalogue backup','Внеси архив на каталога')}</Label></Tap>
        <Tap label="Export private backup" onPress={()=>changeBackup(false)}><Label>{tr('Export private backup','Запази личен архив')}</Label></Tap>
        {!!backupResult&&<Label color={p.muted}>{backupResult}</Label>}</>}</>:
       panel==='target'?<><Label>{target?.name??('#'+targetId)}</Label><TextInput accessibilityLabel="Target amount" keyboardType="decimal-pad" value={value} onChangeText={setValue} style={{fontSize:20,color:p.ink,backgroundColor:p.soft,borderRadius:6,padding:12}}/>
       {error&&<Label>{tr('Enter a positive euro amount','Въведи положителна сума в евро')}</Label>}<Tap label="Save target" onPress={apply} style={{alignItems:'center',backgroundColor:p.active,borderRadius:7}}><Label weight="600" color={p.bg}>{tr('Save target','Запази целта')}</Label></Tap></>:
       (!review&&pushSupported?<><Tap label="Device alerts" onPress={()=>savePush({...pushPrefs,enabled:!pushPrefs.enabled})}><Label>{pushPrefs.enabled?tr('Disable device alerts','Изключи известията'):tr('Enable device alerts','Включи известията')}</Label></Tap>
       {pushPrefs.enabled&&<Tap label="Restock alerts" onPress={()=>savePush({...pushPrefs,restocks:!pushPrefs.restocks})}><Label>{pushPrefs.restocks?tr('Restock alerts on','Известия при зареждане вкл.'):tr('Restock alerts off','Известия при зареждане изкл.')}</Label></Tap>}
       {pushPrefs.enabled&&process.env.EXPO_PUBLIC_BRICKWATCH_PUSH_TEST==='1'&&active.length>0&&
         <Tap label="Send test notification" onPress={requestPushTest}><Label>{tr('Send test notification','Изпрати тестово известие')}</Label></Tap>}
       {testStatus==='queued'&&<Label color={p.muted}>{tr('Test queued','Тестът е в опашката')}</Label>}
       {testStatus==='error'&&<Label color={p.muted}>{tr('Test unavailable. Try later.','Тестът е недостъпен. Опитайте по-късно.')}</Label>}
       {pushError&&<Label color={p.muted}>{tr('Could not update push notifications','Известията не бяха обновени')}</Label>}</>:<Label color={p.muted}>{tr('No new alerts','Няма нови известия')}</Label>)}</ScrollView></View></View>}
    </SafeAreaView></ShopContext.Provider>;
}
export default function ShoppingReview(){return <SafeAreaProvider><Shop/></SafeAreaProvider>;}
