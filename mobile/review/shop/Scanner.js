import React,{useEffect,useRef,useState} from 'react';
import {Image,Platform,ScrollView,TextInput,View,useWindowDimensions} from 'react-native';
import {CameraView,useCameraPermissions} from 'expo-camera';
import * as Picker from 'expo-image-picker';
import {requireOptionalNativeModule} from 'expo-modules-core';
import {Camera,Flashlight,Image as Gallery,Keyboard,ScanLine,X} from 'lucide-react-native';
import barcodeMap from './barcodes.json';
import {IconButton,ImagePlate,Label,Money,Save,Tap,row,spread,useShop} from './ui';

export default function Scanner({close}){
  const {p,tr,open,byId,products,review}=useShop(),cam=useRef(null),[permission,request]=useCameraPermissions();
  const [torch,setTorch]=useState(false),[manual,setManual]=useState(false),[number,enter]=useState('');
  const [matches,setMatches]=useState([]),[note,setNote]=useState(''),[photo,setPhoto]=useState(null),[failed,fail]=useState(false);
  const {height}=useWindowDimensions();
  const viewfinderHeight=manual||matches.length?260:Math.max(260, Math.min(560, height-315));
  const live=permission?.granted&&!failed&&!photo;
  useEffect(()=>{if(Platform.OS!=='web'&&permission?.status==='undetermined')request().catch(()=>fail(true));},[permission?.status]);
  const inspect=async uri=>{
    setPhoto(uri);setMatches([]);
    const ocr=requireOptionalNativeModule('ExpoTextExtractor');
    if(ocr?.isSupported){
      try{
        const tokens=(await ocr.extractTextFromImage(uri.replace('file://',''))).join(' ').match(/\b\d{5}\b/g)||[];
        const ids=products.filter(m=>tokens.includes(m.id));
        if(ids.length){setMatches(ids);return;}
      }catch{ /* Keep the captured image visible for manual confirmation. */ }
    }
    setManual(true);setNote(tr('Enter the printed set number.','Въведи отпечатания номер.'));
  };
  const lookup=value=>{
    const m=products.find(set=>set.gtin===value)||byId((review&&barcodeMap[value])||value);
    setMatches(m?[m]:[]);setNote(m?'':tr('No match. Check the printed number.','Няма съвпадение. Провери номера.'));
  };
  const shoot=async()=>{
    try{
      if(live){const result=await cam.current?.takePictureAsync({quality:0.85});if(result)await inspect(result.uri);}
      else if(photo){setPhoto(null);setMatches([]);setNote('');}
      else{const result=await request();if(!result.granted)setNote(tr('Camera unavailable. Try a photo or set number.','Камерата е недостъпна. Избери снимка или номер.'));}
    }catch{fail(true);setNote(tr('Camera unavailable','Камерата е недостъпна'));}
  };
  const gallery=async()=>{try{const result=await Picker.launchImageLibraryAsync({mediaTypes:['images']});if(!result.canceled)await inspect(result.assets[0].uri);}catch{setManual(true);}};
  return <ScrollView style={{flex:1,backgroundColor:'#171b1e'}} contentContainerStyle={{padding:18,gap:12,flexGrow:1}}>
    <View style={spread}><IconButton icon={X} color="white" label="Close scan" onPress={close}/><Label color="white" weight="600" size={18}>{tr('Scan a set','Сканирай комплект')}</Label><IconButton icon={Flashlight} color={torch?'#c3d6ff':'white'} label="Flashlight" onPress={()=>setTorch(!torch)}/></View>
    <Label color="#d7dddf" size={13} style={{textAlign:'center'}}>{live?tr('Aim at the barcode or set number','Насочи към баркода или номера'):photo?tr('Selected photograph','Избрана снимка'):(review?tr('Camera preview · sample box','Преглед на камерата · примерна кутия'):tr('Camera preview','Преглед на камерата'))}</Label>
    <View style={{height:viewfinderHeight,backgroundColor:'#353b3d',justifyContent:'center',alignItems:'center',overflow:'hidden',borderRadius:10}}>
      {live?<CameraView ref={cam} style={{width:'100%',height:'100%'}} facing="back" enableTorch={torch} barcodeScannerSettings={{barcodeTypes:['ean13','ean8','upc_a','upc_e']}} onMountError={()=>fail(true)} onBarcodeScanned={matches.length?undefined:({data})=>lookup(data)}/>:
      (photo||review)&&<Image source={photo?{uri:photo}:byId('10311')?.photos[1]} style={{width:'84%',height:'82%',backgroundColor:'white',borderRadius:4}} resizeMode="contain"/>}
      {[0,1,2,3].map(i=><View key={i} pointerEvents="none" style={{position:'absolute',width:26,height:26,borderColor:'#d1e4ff',[i<2?'top':'bottom']:13,[i%2?'right':'left']:12,[i<2?'borderTopWidth':'borderBottomWidth']:3,[i%2?'borderRightWidth':'borderLeftWidth']:3}}/>)}
    </View>
    <View style={{...spread,paddingHorizontal:12}}>
      <IconButton label="Gallery" icon={Gallery} color="white" onPress={gallery}/>
      <Tap label="Camera" onPress={shoot} style={{alignItems:'center',borderRadius:30,width:58,height:58,backgroundColor:'white',borderWidth:4,borderColor:'#a0abae'}}><Camera color="#242a2c" size={23}/></Tap>
      <IconButton label="Manual entry" icon={Keyboard} color="white" onPress={()=>setManual(!manual)}/>
    </View>
    {review&&!live&&!photo&&!manual&&!matches.length&&<Tap label="Try sample" onPress={()=>lookup('10311')} style={{alignItems:'center'}}><Label color="#d3dfff">{tr('Try the sample box','Пробвай примерната кутия')}</Label></Tap>}
    {manual&&<TextInput accessibilityLabel="Set number" keyboardType="number-pad" placeholder={tr('Set number','Номер на комплект')} placeholderTextColor="#bdc1c2" value={number} onChangeText={v=>{enter(v);if(v.length>=5)lookup(v);else setMatches([]);}} style={{padding:13,color:'white',backgroundColor:'#353b3d',borderRadius:6}}/>}
    {!!note&&<Label color="white">{note}</Label>}
    {matches.map(m=><View key={m.id} style={{backgroundColor:p.panel,padding:12,borderRadius:8,gap:6}}>
      <Label size={13} color={p.muted}>{tr('Confirm match','Потвърди съвпадението')}</Label><View style={{...row,gap:10}}><ImagePlate product={m} height={72} style={{width:75}}/><View style={{flex:1}}><Label weight="600">{m.name}</Label><Label size={13}>#{m.id}</Label>{m.price!==null&&<Money amount={m.price}/>}</View><Save product={m}/></View>
      <Tap label="Compare prices" onPress={()=>{close();open(m);}}><Label weight="600" color={p.accent}>{tr('Compare prices','Сравни цените')} →</Label></Tap></View>)}
  </ScrollView>;
}
