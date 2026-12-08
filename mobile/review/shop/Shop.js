import React,{useState} from 'react';
import {ScrollView,StatusBar,TextInput,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {Bell,Box,Check,Grid2X2,Heart,House,ScanLine,Settings2,Tag,X} from 'lucide-react-native';
import {Browse,Deals,Details,Home,Wishlist} from './Screens';
import Scanner from './Scanner';
import {initialSaved,initialTargets} from './fixtures';
import {dark,IconButton,Label,light,row,ShopContext,spread,Tap} from './ui';

const tabs=[['Home','Начало',House,Home],['Browse','Каталог',Grid2X2,Browse],['Scan','Сканирай',ScanLine,null],['Deals','Оферти',Tag,Deals],['Wishlist','Любими',Heart,Wishlist]];
function Shop(){
  const [night,theme]=useState(false),[bg,language]=useState(false),[tab,setTab]=useState('Home'),[detail,open]=useState(null),[scan,setScan]=useState(false);
  const [panel,setPanel]=useState(''),[saved,setSaved]=useState(initialSaved),[targets,setTargets]=useState(initialTargets),[alerts,setAlerts]=useState({'10311':true,'75375':true});
  const [target,setTarget]=useState(null),[value,setValue]=useState(''),[error,setError]=useState(false);
  const p=night?dark:light, tr=(en,bul)=>bg?bul:en;
  const money=n=>new Intl.NumberFormat(bg?'bg-BG':'en-IE',{style:'currency',currency:'EUR'}).format(n);
  const go=t=>{setPanel('');if(t==='Scan'){setScan(true);return;}setTab(t);open(null);};
  const toggle=id=>setSaved(items=>items.includes(id)?items.filter(v=>v!==id):[...items,id]);
  const toggleAlert=id=>setAlerts(old=>({...old,[id]:!old[id]}));
  const edit=m=>{setTarget(m);setValue(targets[m.id]?.toString()||'');setError(false);setPanel('target');};
  const apply=()=>{const normalized=value.trim().replace(',','.');
    if(!/^\d{1,6}(\.\d{1,2})?$/.test(normalized)||Number(normalized)<=0){setError(true);return;}
    setTargets(old=>({...old,[target.id]:Number(normalized)}));setSaved(old=>old.includes(target.id)?old:[...old,target.id]);setPanel('');};
  return <ShopContext.Provider value={{p,tr,money,go,open,saved,toggle,targets,alerts,toggleAlert,edit}}>
    <SafeAreaView style={{flex:1,backgroundColor:p.bg}}><StatusBar barStyle={night?'light-content':'dark-content'}/>
    {!scan&&<View style={{...spread,paddingHorizontal:14,minHeight:52}}>
      <View style={{...row,gap:7}}><View style={{backgroundColor:p.active,padding:5,borderRadius:6}}><Box size={18} strokeWidth={2} color={p.bg}/></View><Label size={21} weight="700">Brickwatch</Label></View>
      <View style={row}><IconButton icon={Bell} label="Notifications" onPress={()=>setPanel('notifications')}/><IconButton icon={Settings2} label="Settings" onPress={()=>setPanel('settings')}/></View>
    </View>}
    <View style={{paddingHorizontal:18,paddingVertical:4,backgroundColor:p.tint}}><Label color={p.accent} size={11} weight="600">{tr('Private preview · sample prices and stock','Личен преглед · примерни цени и наличности')}</Label></View>
    {tabs.filter(t=>t[3]).map(([name,,,Screen])=><ScrollView key={name} testID={'page-'+name} style={{flex:1,display:tab===name&&!detail&&!scan?'flex':'none'}} contentContainerStyle={{paddingHorizontal:18,paddingTop:name==='Home'?12:0,paddingBottom:20}} keyboardShouldPersistTaps="handled"><Screen/></ScrollView>)}
    {detail&&<ScrollView testID="page-Detail" key={detail.id} style={{flex:1,display:scan?'none':'flex'}} contentContainerStyle={{paddingHorizontal:18,paddingBottom:18}}><Details m={detail} back={()=>open(null)}/></ScrollView>}
    {scan?<Scanner close={()=>setScan(false)}/>:<View style={{...row,borderTopWidth:1,borderColor:p.line,paddingVertical:3,backgroundColor:p.panel}}>{tabs.map(([name,bul,Icon])=>{
      const active=tab===name,central=name==='Scan',color=active?p.accent:p.muted;
      return <Tap key={name} label={'Tab '+name} onPress={()=>go(name)} style={{flex:1,alignItems:'center',minHeight:54,gap:2}}>
      <View style={{height:28,minWidth:34,alignItems:'center',justifyContent:'center',borderRadius:7,backgroundColor:central?p.active:'transparent'}}><Icon color={central?p.bg:color} size={20} strokeWidth={active?2.3:1.75}/></View><Label size={11} color={color} weight={active?'700':'500'}>{tr(name,bul)}</Label></Tap>;})}</View>}
    {!!panel&&<View style={{position:'absolute',inset:0,left:0,right:0,bottom:0,top:0,justifyContent:'flex-end',backgroundColor:'#0007'}}>
      <View style={{padding:20,gap:8,backgroundColor:p.panel,borderTopLeftRadius:15,borderTopRightRadius:15}}>
      <View style={spread}><Label size={20} weight="700">{panel==='settings'?tr('Settings','Настройки'):panel==='target'?tr('Target price','Целева цена'):tr('Notifications','Известия')}</Label><IconButton label="Close panel" icon={X} onPress={()=>setPanel('')}/></View>
      {panel==='settings'?<><Tap label="Theme" onPress={()=>theme(!night)}><Label>{tr('Appearance','Тема')}　{night?tr('Dark','Тъмна'):tr('Light','Светла')}</Label></Tap><Tap label="Language" onPress={()=>language(!bg)}><Label>{tr('Language','Език')}　{bg?'Български':'English'}</Label></Tap></>:
       panel==='target'?<><Label>{target.name}</Label><TextInput accessibilityLabel="Target amount" keyboardType="decimal-pad" value={value} onChangeText={setValue} style={{fontSize:20,color:p.ink,backgroundColor:p.soft,borderRadius:6,padding:12}}/>
       {error&&<Label>{tr('Enter a positive euro amount','Въведи положителна сума в евро')}</Label>}<Tap label="Save target" onPress={apply} style={{alignItems:'center',backgroundColor:p.active,borderRadius:7}}><Label weight="600" color={p.bg}>{tr('Save target','Запази целта')}</Label></Tap></>:
       <Label color={p.muted}>{tr('No new alerts','Няма нови известия')}</Label>}</View></View>}
    </SafeAreaView></ShopContext.Provider>;
}
export default function ShoppingReview(){return <SafeAreaProvider><Shop/></SafeAreaProvider>;}
