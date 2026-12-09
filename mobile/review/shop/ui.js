import {useLocalPhoto} from '../../local/photo';
import React,{createContext,useContext,useState} from 'react';
import {Image,Pressable,Text,View} from 'react-native';
import Svg,{Path,Polyline} from 'react-native-svg';
import {PhotoViewport} from './photoViewport';
import {Heart,ImageOff} from 'lucide-react-native';
export const ShopContext=createContext(null);
export const useShop=()=>useContext(ShopContext);
export const row={flexDirection:'row',alignItems:'center'};
export const spread={...row,justifyContent:'space-between'};
export const light={bg:'#fafaf8',panel:'#fff',ink:'#1a1d1b',muted:'#595f5a',line:'#d9ddd7',soft:'#efefeb',accent:'#3958a5',tint:'#e9eefb',down:'#226745',good:'#e2efe5',active:'#1d271f'};
export const dark={bg:'#171a19',panel:'#232725',ink:'#f7f8f2',muted:'#b5bcb6',line:'#3c433e',soft:'#2a302c',accent:'#b0c5ff',tint:'#2c3851',down:'#9bddac',good:'#244431',active:'#e6eee5'};
export function Label({children,size=15,weight='400',color,style,lines,...props}){
  const {p}=useShop();
  return <Text {...props} numberOfLines={lines} style={[{color:color||p.ink,fontSize:size,fontWeight:weight,letterSpacing:size>=20?-0.7:-0.15},style]}>{children}</Text>;
}
export function Tap({label,onPress,children,style,testID,selected}){
  return <Pressable accessibilityRole="button" accessibilityLabel={label} testID={testID} accessibilityState={selected===undefined?undefined:{selected}} onPress={onPress} style={({pressed})=>[{minHeight:44,minWidth:44,justifyContent:'center',opacity:pressed?0.7:1},style]}>{children}</Pressable>;
}
export function IconButton({icon:Icon,label,onPress,color,style,fill}){
  const {p}=useShop();
  return <Tap label={label} onPress={onPress} style={[{alignItems:'center'},style]}><Icon size={20} strokeWidth={1.75} color={color||p.ink} fill={fill||'none'}/></Tap>;
}
export function ImagePlate({product,index=0,height=150,style,near=true}){
  const {photoOffline,p}=useShop();
  const {visible}=useContext(PhotoViewport);
  const source=useLocalPhoto(product.photos[index],photoOffline,visible&&near);
  const [failed,setFailed]=useState(null);
  const sourceKey=source?.uri??source;
  return <View style={[{height,backgroundColor:'#fff',borderRadius:9,padding:8,justifyContent:'center'},style]}>
    {source&&failed!==sourceKey
      ? <Image source={source} accessibilityLabel={product.name} resizeMode="contain" onError={()=>setFailed(sourceKey)} style={{width:'100%',height:'100%'}}/>
      : <View style={{alignItems:'center'}}><ImageOff size={20} color={p.line} accessibilityElementsHidden /></View>}
  </View>;
}
export function Save({product,overlay=false}){
  const {saved,toggle,p,tr}=useShop(),selected=saved.includes(product.id);
  return <IconButton icon={Heart} label={tr(selected?'Remove':'Save',selected?'Премахни':'Запази')+' '+product.id} onPress={()=>toggle(product.id,product)} color={overlay?'#252a27':p.ink} fill={selected?(overlay?'#252a27':p.ink):undefined} style={overlay?{position:'absolute',right:1,top:0}:null}/>;
}
export function Money({amount,size=20}){const {money}=useShop();return <Label size={size} weight="700">{money(amount)}</Label>;}
export function Discount({value}){const {p}=useShop();return value>0?<Label size={12} weight="700" color={p.down} style={{backgroundColor:p.good,paddingHorizontal:5,paddingVertical:2,borderRadius:4}}>−{value}%</Label>:null;}
export function ProductCard({product,width,height=140,selected,gridTop}){
  const {open,tr,p,money}=useShop();
  const viewport=useContext(PhotoViewport);
  const [position,setPosition]=useState(null);
  const near=gridTop===undefined || (position&&gridTop!==null&&
    gridTop+position.y+position.height>=viewport.top-180&&gridTop+position.y<=viewport.top+viewport.height+250);
  return <View onLayout={gridTop===undefined?undefined:event=>{
    const {y,height}=event.nativeEvent.layout;
    setPosition(current=>current?.y===y&&current.height===height?current:{y,height});
  }} style={{width,gap:6}}>
    <View><Tap label={product.name} selected={selected} onPress={()=>open(product)}><ImagePlate product={product} near={near} height={height} style={{padding:13,paddingTop:25,borderWidth:selected?1:0,borderColor:p.accent}}/></Tap><Save product={product} overlay/></View>
    <Tap label={'#'+product.id} onPress={()=>open(product)} style={{justifyContent:'flex-start',gap:4}}>
      <Label size={12} color={p.muted}>{product.theme}</Label><Label size={16} weight="600" lines={2}>{product.name}</Label>
      <View style={{...row,gap:6,flexWrap:'wrap'}}>{product.price!==null?<Money amount={product.price} size={19}/>:<Label size={12} color={p.muted}>{product.lastKnownPrice!=null
        ? `${tr('Last known','Последна цена')} ${money(product.lastKnownPrice)}`
        : tr('No current price','Няма текуща цена')}</Label>}<Discount value={product.discount}/></View>
      {product.price===null&&product.lastChecked!=null&&<Label size={11} color={p.muted}>{
        new Intl.DateTimeFormat(tr('en-GB','bg-BG'),{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Sofia'}).format(product.lastChecked*1000)
      }</Label>}
    </Tap>
  </View>;
}
export function Spark({values,width=80,height=30,large=false}){
  const {p}=useShop(); if(values.length<2)return null;
  const max=Math.max(...values),min=Math.min(...values);
  const pts=values.map((v,i)=>[2+(width-4)*i/(values.length-1),3+(height-6)*(max-v)/(max-min||1)]);
  const points=pts.map(pt=>pt.join(',')).join(' ');
  return <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} accessibilityLabel="Price history">
    {large&&<Path d={`M2 ${height} L${pts.map(pt=>pt.join(' ')).join(' L')} L${width-2} ${height} Z`} fill={p.good}/>}
    <Polyline points={points} fill="none" stroke={p.down} strokeWidth={large?2.5:2} strokeLinejoin="round" strokeLinecap="round"/>
  </Svg>;
}
export function Heading({children,right}){return <View style={{...spread,gap:8,marginTop:16,marginBottom:10}}><Label size={22} weight="700" style={{flexShrink:1}}>{children}</Label>{right}</View>;}
