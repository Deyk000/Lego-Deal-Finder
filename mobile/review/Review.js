import React, { useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StatusBar, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ArrowLeft, ArrowUpRight, Bookmark, Box, Camera, Check, ChevronDown, ChevronRight, Grid2X2, House, Layers, ScanLine, Search, Tag, X } from 'lucide-react-native';
import { models } from './catalogue';

const directions = ['Folio', 'Lightbox', 'Index'];
const palettes = [
  { bg:'#f8f5ee', ink:'#252723', dim:'#655f57', rule:'#cec6b8', accent:'#9b4227', surface:'#e9e3d8' },
  { bg:'#15191b', ink:'#fffdf3', dim:'#b9bdbb', rule:'#3b4142', accent:'#d2ed86', surface:'#23292b' },
  { bg:'#f3f5ff', ink:'#182a50', dim:'#4c5976', rule:'#bcc8df', accent:'#214aba', surface:'#e2e8fa' },
];
const tabs = ['Home','Browse','Scan','Deals','Wishlist'];
const glyphs = [House,Grid2X2,ScanLine,Tag,Bookmark];
const row = {flexDirection:'row', alignItems:'center'};
const spread = {...row, justifyContent:'space-between'};
const family = (key) => Platform.select({ios:key==='serif'?'Georgia':'Menlo', android:key==='serif'?'serif':'monospace',default:key==='serif'?'Georgia':'monospace'});
function Review() {
  const [direction, select] = useState(0);
  const [menu, setMenu] = useState(false);
  const [tab, setTab] = useState('Home');
  const [detail, open] = useState(null);
  const [scan, setScan] = useState(false);
  const [manual, setManual] = useState('');
  const [permission, askPermission] = useCameraPermissions();
  const [query, search] = useState('');
  const [saved, save] = useState([]);
  const p = palettes[direction], folio = direction===0, lightbox = direction===1;
  const txt = (value, size=16, extra={}) => <Text style={{fontSize:size,color:p.ink,...extra}}>{value}</Text>;
  const meta = value => txt(value,11,{fontFamily:family('mono'),letterSpacing:1,color:p.dim});
  const title = (value, size=32) => txt(value,size,{fontFamily:folio?family('serif'):undefined,fontWeight:folio?'400':'700',letterSpacing:-0.8});
  const action = (label, fn, child, style={}) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={fn} style={({pressed})=>({minHeight:44,minWidth:44,justifyContent:'center',opacity:pressed?0.65:1,...style})}>{child}</Pressable>;
  const icon = (Icon,color=p.ink,size=20) => <Icon size={size} strokeWidth={1.7} color={color}/>;
  const picture = (m,h,w='100%') => <Image accessible accessibilityLabel={m.name} source={m.image} resizeMode="contain" style={{width:w,height:h,backgroundColor:'#100f0e'}}/>;
  const jump = name => {setMenu(false); if(name==='Scan'){setManual('');setScan(true);} else {open(null);setScan(false);setTab(name);}};
  const toggle = m => save(prev=>prev.includes(m.id)?prev.filter(id=>id!==m.id):[...prev,m.id]);
  const modelRow = m => action('Inspect '+m.name,()=>open(m),<View style={{...row,gap:14}}>{picture(m,80,74)}<View style={{flex:1,gap:5}}>{meta('LEGO  /  '+m.id)}{title(m.name,20)}{txt(m.pieces+' pieces',13,{color:p.dim})}</View>{icon(ChevronRight,p.accent,17)}</View>,{borderTopWidth:1,borderColor:p.rule,paddingVertical:10});
  const modelTile = (m,w) => action('Inspect '+m.name,()=>open(m),<View style={{gap:7}}>{picture(m,145)}{meta(m.id+'  /  '+m.year)}{title(m.name,19)}</View>,{width:w,justifyContent:'flex-start'});
  const section = (name,right) => <View style={{...spread,marginTop:18,marginBottom:10}}>{title(name,22)}{right}</View>;
  const feature = models[0];
  const home = () => <>
    <View style={{marginTop:15,gap:5}}>{meta('ARCHITECTURE   /   DESIGN SAMPLE')}{title(lightbox?'The viewing room':folio?'Suggested sets':'Set index',folio?37:33)}</View>
    {folio && <>{action('Inspect Fallingwater',()=>open(feature),<>{picture(feature,214)}<View style={{...spread,marginTop:8}}>{meta('21005   /   2009')}{icon(ArrowUpRight,p.accent,19)}</View>{title(feature.name,30)}</>,{marginTop:14})}{section('More to explore',icon(Layers,p.accent,18))}<View style={{...row,alignItems:'flex-start',gap:12}}>{models.slice(1).map(m=>modelTile(m,'48%'))}</View></>}
    {lightbox && <>{section('Suggested sets',meta('03 MODELS'))}<ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={276} decelerationRate="fast" contentContainerStyle={{gap:12}}>{models.map(m=>action('Inspect '+m.name,()=>open(m),<View>{picture(m,266,264)}<View style={{padding:14,gap:5}}>{meta(m.id+'   /   ARCHITECTURE')}{title(m.name,24)}</View></View>,{backgroundColor:p.surface,borderRadius:12,overflow:'hidden'}))}</ScrollView>{section('In focus',null)}{modelRow(models[1])}</>}
    {!folio&&!lightbox && <>{section('Suggested sets',meta('MODEL  /  YEAR'))}{models.map(m=>action('Inspect '+m.name,()=>open(m),<View style={{...row,gap:16}}><View style={{flex:1,gap:8}}>{txt(m.id,24,{fontFamily:family('mono'),color:p.accent})}{title(m.name,22)}{meta(m.year+'   ·   '+m.pieces+' PCS')}</View>{picture(m,111,104)}</View>,{borderTopWidth:1,borderColor:p.ink,paddingVertical:14}))}</>}
  </>;
  const browse = () => <>{section('Browse',icon(Grid2X2,p.accent))}{txt('Active catalogue',17,{fontWeight:'600'})}{txt('No verified sets available.',14,{color:p.dim,marginVertical:8})}
    {section('Reference archive',meta('03'))}<TextInput accessibilityLabel="Search reference sets" placeholder="Name or set number" placeholderTextColor={p.dim} value={query} onChangeText={search} style={{padding:12,borderColor:p.rule,borderWidth:1,color:p.ink,marginBottom:12}}/>
    {models.filter(m=>(m.name+m.id).toLowerCase().includes(query.toLowerCase())).map(modelRow)}</>;
  const details = m => <>{action('Back',()=>open(null),<View style={{...row,gap:8}}>{icon(ArrowLeft)}{txt(tab,14)}</View>)}{picture(m,230)}<View style={{gap:9,marginTop:16}}>{meta('ARCHITECTURE   /   '+m.id)}{title(m.name,32)}{txt(m.pieces+' pieces   ·   '+m.year,15,{color:p.dim})}</View>
    {section('Retailer offers',null)}{txt('No verified offer',16)}{action(saved.includes(m.id)?'Remove from wishlist':'Save to wishlist',()=>toggle(m),<View style={{...row,gap:10}}>{icon(saved.includes(m.id)?Check:Bookmark,p.bg)}{txt(saved.includes(m.id)?'Saved to wishlist':'Save to wishlist',16,{color:p.bg,fontWeight:'600'})}</View>,{alignSelf:'flex-start',backgroundColor:p.ink,paddingHorizontal:17,marginTop:16,borderRadius:6})}</>;
  return <SafeAreaView style={{flex:1,backgroundColor:p.bg}}><StatusBar barStyle={lightbox?'light-content':'dark-content'}/>
    <View style={{...spread,paddingHorizontal:18,borderBottomWidth:1,borderColor:p.rule}}>
      <View style={{...row,gap:8}}>{icon(Box,p.accent,22)}{txt('Brickwatch',21,{fontWeight:'700',letterSpacing:-1})}</View>
      {action('Choose direction',()=>setMenu(!menu),<View style={{...row,gap:6}}>{meta(directions[direction].toUpperCase())}{icon(ChevronDown,p.dim,15)}</View>)}
    </View>
    {menu && <View style={{...row,justifyContent:'space-around',backgroundColor:p.surface}}>{directions.map((d,i)=>action(d,()=>{select(i);setMenu(false);},txt(d,15,{fontWeight:'600'})))}</View>}
    {scan ? <ScrollView contentContainerStyle={{padding:18,gap:12}}>{action('Close camera',()=>setScan(false),icon(X))}{title('Scan a set')}
      {permission?.granted?<CameraView style={{height:270}} facing="back"/>:action('Enable camera',askPermission,<View style={{...row,gap:10}}>{icon(Camera,p.accent)}{txt('Enable camera')}</View>)}
      <TextInput value={manual} onChangeText={setManual} keyboardType="number-pad" placeholder="Enter set number" accessibilityLabel="Enter set number" placeholderTextColor={p.dim} style={{padding:14,color:p.ink,borderWidth:1,borderColor:p.rule}}/>
      {models.filter(m=>manual===m.id).map(m=>action('Confirm '+m.name,()=>{setScan(false);open(m);},txt(m.name+'  →')))}
      {!!manual&&!models.some(m=>m.id===manual)&&txt('No reference match',14,{color:p.dim})}
    </ScrollView>:<>
      <ScrollView key={detail?.id||tab} contentContainerStyle={{paddingHorizontal:18,paddingBottom:24}}>
        {detail?details(detail):tab==='Home'?home():tab==='Browse'?browse():tab==='Wishlist'?<>{section('Wishlist',icon(Bookmark,p.accent))}{saved.length?models.filter(m=>saved.includes(m.id)).map(modelRow):txt('Your saved sets will appear here.',16,{color:p.dim})}</>:<>{section('Deals',icon(Tag,p.accent))}{txt('No verified deals available.',16,{color:p.dim})}</>}
      </ScrollView>
      <View style={{...row,borderTopWidth:1,borderColor:p.rule,backgroundColor:lightbox?p.surface:p.bg,paddingVertical:4}}>{tabs.map((name,i)=>{
        const active=name===tab, center=name==='Scan', color=active||center?p.accent:p.dim;
        return action(name,()=>jump(name),<View style={{alignItems:'center',gap:3}}>
          <View style={{minWidth:34,height:30,borderRadius:lightbox?15:5,alignItems:'center',justifyContent:'center',backgroundColor:center?p.accent:'transparent'}}>{icon(glyphs[i],center?p.bg:color,19)}</View>
          {txt(name,11,{color,fontWeight:active?'700':'500'})}</View>,{alignItems:'center',flex:1,minHeight:52});
      })}</View>
    </>}
  </SafeAreaView>;
}
export default function ReviewRoot(){return <SafeAreaProvider><Review/></SafeAreaProvider>;}
