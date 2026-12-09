import React,{useEffect,useRef,useState} from 'react';
import {AppState,Image,Platform,ScrollView,TextInput,View,useWindowDimensions} from 'react-native';
import {CameraView,scanFromURLAsync,useCameraPermissions} from 'expo-camera';
import * as Picker from 'expo-image-picker';
import {extractTextFromImage,isSupported} from 'expo-text-extractor';
import {Camera,Flashlight,Image as Gallery,Keyboard,ScanLine,X} from 'lucide-react-native';
import {inspectPackaging,packageBarcodeTypes} from './packaging.mjs';
import barcodeMap from './barcodes.json';
import {IconButton,ImagePlate,Label,Money,Save,Tap,row,spread,useShop} from './ui';

export default function Scanner({close}){
  const {p,tr,open,byId,review,recognize,offline,layout,session,updateSession}=useShop(),cam=useRef(null),[permission,request]=useCameraPermissions();
  const [torch,setTorch]=useState(false),[foreground,setForeground]=useState(AppState.currentState==='active'||AppState.currentState===null);
  const {manual,number}=session.scanner;
  const updateScanner=fields=>updateSession(previous=>({...previous,scanner:{...previous.scanner,...fields}}));
  const [matches,setMatches]=useState([]),[note,setNote]=useState(''),[photo,setPhoto]=useState(null),[failed,fail]=useState(false);
  const {height}=useWindowDimensions();
  const sideBySide=layout.browseSplit&&height<=480;
  const scannerColumn=sideBySide?{flex:1,minWidth:0}:null;
  const availableHeight=Math.max(138,Math.min(layout.medium?460:560,height-270));
  const viewfinderHeight=sideBySide?Math.max(138,Math.min(290,height-140)):
    manual||matches.length?Math.min(260,availableHeight):availableHeight;
  const live=foreground&&permission?.granted&&!failed&&!photo;
  useEffect(()=>{
    const subscription=AppState.addEventListener('change',state=>setForeground(state==='active'));
    return ()=>subscription.remove();
  },[]);
  useEffect(()=>{if(Platform.OS!=='web'&&permission?.status==='undetermined')request().catch(()=>fail(true));},[permission?.status]);
  const lookupRequest=useRef(null),lastBarcode=useRef(null),photoEpoch=useRef(0);
  const [reading,setReading]=useState(false);
  useEffect(()=>()=>{photoEpoch.current++;lookupRequest.current?.abort();},[]);
  const lookup=async (numbers,barcodes=[])=>{
    lookupRequest.current?.abort();
    const controller=new AbortController();
    lookupRequest.current=controller;
    try{
      const items=review
        ? [...new Set([...numbers,...barcodes.map(code=>barcodeMap[code])])].map(byId).filter(Boolean)
        : await recognize(numbers,barcodes,controller.signal);
      if(controller.signal.aborted)return [];
      setMatches(items);setNote(items.length?'':offline&&!review?tr('No saved match. Connect to check the catalogue.','Няма запазено съвпадение. Свържи се за проверка.'):tr('No verified match','Няма потвърдено съвпадение'));
      return items;
    }catch{
      if(!controller.signal.aborted)setNote(tr('Catalogue unavailable. Try again.','Каталогът е недостъпен. Опитайте отново.'));
      return [];
    }
  };
  useEffect(()=>{
    if(!manual||!foreground)return;
    if(!/^\d{4,7}$/.test(number)){lookupRequest.current?.abort();return;}
    const timer=setTimeout(()=>lookup([number]),350);
    return ()=>{clearTimeout(timer);lookupRequest.current?.abort();};
  },[number,manual,foreground]);
  const inspect=async uri=>{
    const epoch=++photoEpoch.current;
    lookupRequest.current?.abort();
    setPhoto(uri);setMatches([]);setNote('');setReading(true);
    const {numbers,barcodes}=await inspectPackaging(uri,{
      readCodes:async image=>Platform.OS==='android'?scanFromURLAsync(image,packageBarcodeTypes):[],
      readText:async image=>isSupported?extractTextFromImage(image):[],
    });
    if(epoch!==photoEpoch.current)return;
    const matches=numbers.length||barcodes.length?await lookup(numbers,barcodes):[];
    if(epoch!==photoEpoch.current)return;
    setReading(false);
    if(!matches.length){
      updateScanner({manual:true});
      if(!numbers.length&&!barcodes.length)setNote(tr('No number or barcode read. Enter the printed set number.','Не е разчетен номер или баркод. Въведи отпечатания номер.'));
    }
  };
  const scanBarcode=({data})=>{
    if(!foreground||!/^\d{8,14}$/.test(data)||lastBarcode.current===data)return;
    lastBarcode.current=data;
    void lookup([],[data]);
  };
  const shoot=async()=>{
    try{
      if(live){const result=await cam.current?.takePictureAsync({quality:0.85});if(result)await inspect(result.uri);}
      else if(photo){photoEpoch.current++;lookupRequest.current?.abort();setReading(false);setPhoto(null);setMatches([]);setNote('');lastBarcode.current=null;}
      else{const result=await request();if(!result.granted)setNote(tr('Camera unavailable. Try a photo or set number.','Камерата е недостъпна. Избери снимка или номер.'));}
    }catch{fail(true);setNote(tr('Camera unavailable','Камерата е недостъпна'));}
  };
  const gallery=async()=>{try{const result=await Picker.launchImageLibraryAsync({mediaTypes:['images']});if(!result.canceled)await inspect(result.assets[0].uri);}catch{updateScanner({manual:true});}};
  return <ScrollView testID="page-Scan" keyboardShouldPersistTaps="handled" style={{flex:1,backgroundColor:'#171b1e'}} contentContainerStyle={{width:'100%',maxWidth:sideBySide?Math.min(layout.contentWidth,760):layout.scannerWidth,alignSelf:'center',padding:layout.gutter,gap:12,flexGrow:1}}>
    <View style={spread}><IconButton icon={X} color="white" label="Close scan" onPress={close}/><Label color="white" weight="600" size={18}>{tr('Scan a set','Сканирай комплект')}</Label><IconButton icon={Flashlight} color={torch?'#c3d6ff':'white'} label="Flashlight" onPress={()=>setTorch(!torch)}/></View>
    <Label color="#d7dddf" size={13} style={{textAlign:'center'}}>{live?tr('Aim at the barcode or set number','Насочи към баркода или номера'):photo?tr('Selected photograph','Избрана снимка'):(review?tr('Camera preview · sample box','Преглед на камерата · примерна кутия'):tr('Camera preview','Преглед на камерата'))}</Label>
    <View style={{flexDirection:sideBySide?'row':'column',alignItems:sideBySide?'flex-start':'stretch',gap:12}}>
    <View testID="viewfinder" style={{...scannerColumn,height:viewfinderHeight,backgroundColor:'#353b3d',justifyContent:'center',alignItems:'center',overflow:'hidden',borderRadius:10}}>
      {live?<CameraView ref={cam} style={{width:'100%',height:'100%'}} facing="back" enableTorch={torch} barcodeScannerSettings={{barcodeTypes:packageBarcodeTypes}} onMountError={()=>fail(true)} onBarcodeScanned={matches.length||manual?undefined:scanBarcode}/>:
      (photo||review)&&<Image source={photo?{uri:photo}:byId('10311')?.photos[1]} style={{width:'84%',height:'82%',backgroundColor:'white',borderRadius:4}} resizeMode="contain"/>}
      {[0,1,2,3].map(i=><View key={i} pointerEvents="none" style={{position:'absolute',width:26,height:26,borderColor:'#d1e4ff',[i<2?'top':'bottom']:13,[i%2?'right':'left']:12,[i<2?'borderTopWidth':'borderBottomWidth']:3,[i%2?'borderRightWidth':'borderLeftWidth']:3}}/>)}
    </View>
    <View style={{...scannerColumn,gap:12}}>
    <View style={{...spread,paddingHorizontal:12}}>
      <IconButton label="Gallery" icon={Gallery} color="white" onPress={gallery}/>
      <Tap label="Camera" onPress={shoot} style={{alignItems:'center',borderRadius:30,width:58,height:58,backgroundColor:'white',borderWidth:4,borderColor:'#a0abae'}}><Camera color="#242a2c" size={23}/></Tap>
      <IconButton label="Manual entry" icon={Keyboard} color="white" onPress={()=>updateScanner({manual:!manual})}/>
    </View>
    {review&&!live&&!photo&&!manual&&!matches.length&&<Tap label="Try sample" onPress={()=>lookup(['10311'])} style={{alignItems:'center'}}><Label color="#d3dfff">{tr('Try the sample box','Пробвай примерната кутия')}</Label></Tap>}
    {manual&&<TextInput accessibilityLabel="Set number" keyboardType="number-pad" placeholder={tr('Set number','Номер на комплект')} placeholderTextColor="#bdc1c2" value={number} onChangeText={v=>{updateScanner({number:v.replace(/\D/g,'').slice(0,7)});setMatches([]);}} style={{padding:13,color:'white',backgroundColor:'#353b3d',borderRadius:6}}/>}
    {reading&&<Label color="white">{tr('Reading packaging…','Разчитане на опаковката…')}</Label>}
    {!!note&&<Label color="white">{note}</Label>}
    {matches.map(m=><View key={m.id} style={{backgroundColor:p.panel,padding:12,borderRadius:8,gap:6}}>
      <Label size={13} color={p.muted}>{tr('Confirm match','Потвърди съвпадението')}</Label><View style={{...row,gap:10}}><ImagePlate product={m} height={72} style={{width:75}}/><View style={{flex:1}}><Label weight="600">{m.name}</Label><Label size={13}>#{m.id}</Label>{m.price!==null?<Money amount={m.price}/>:<Label size={13}>{m.status==='retired'?tr('Retired set','Спрян комплект'):tr('No verified offer','Няма потвърдена оферта')}</Label>}</View><Save product={m}/></View>
      <Tap label="Compare prices" onPress={()=>{close();open(m);}}><Label weight="600" color={p.accent}>{m.price!==null?tr('Compare prices','Сравни цените'):tr('View set','Виж комплекта')} →</Label></Tap></View>)}
    </View></View>
  </ScrollView>;
}
