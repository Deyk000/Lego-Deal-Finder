import React,{useState} from 'react';
import {Linking,ScrollView,TextInput,View,useWindowDimensions} from 'react-native';
import {ArrowDownRight,ArrowUpRight,Bell,BellOff,ChevronLeft,ChevronRight,Heart,Search,SlidersHorizontal} from 'lucide-react-native';
import {active,byId} from './fixtures';
import {Discount,Heading,IconButton,ImagePlate,Label,Money,ProductCard,Save,Spark,Tap,row,spread,useShop} from './ui';
import links from './listing-links.json';

function SearchField({value,onChange,onOpen}){
  const {p,tr}=useShop(),hint=tr('Search sets or set number','Търси име или номер на комплект');
  const box={...row,gap:9,paddingHorizontal:13,minHeight:44,borderRadius:8,backgroundColor:p.soft};
  return onOpen?<Tap label={hint} onPress={onOpen} style={box}><Search size={18} color={p.muted}/><Label color={p.muted}>{hint}</Label></Tap>:
    <View style={box}><Search size={18} color={p.muted}/><TextInput accessibilityLabel={hint} placeholder={hint} placeholderTextColor={p.muted} style={{flex:1,minHeight:44,color:p.ink,fontSize:15}} value={value} onChangeText={onChange}/></View>;
}
function More({to}){const {go,tr,p}=useShop();return <Tap label={to} onPress={()=>go(to)} style={row}><Label size={14} color={p.accent} weight="600">{tr('View all','Виж всички')}</Label><ChevronRight size={15} color={p.accent}/></Tap>;}
function DealRow({m}){
  const {p,open,tr,money}=useShop();
  return <Tap label={m.name} onPress={()=>open(m)} style={{...row,paddingVertical:9,gap:12,borderTopWidth:1,borderColor:p.line}}>
    <ImagePlate product={m} height={72} style={{width:86}}/><View style={{flex:1,gap:4}}>
    <Label weight="600" size={16}>{m.name}</Label><View style={{...row,gap:6,flexWrap:'wrap'}}><Money amount={m.price} size={17}/><Label size={13} color={p.muted} style={{textDecorationLine:'line-through'}}>{money(m.reference)}</Label></View>
    <Label size={12} color={p.down}>{tr('Save','Спестяваш')} {money(m.savings)}</Label></View><Discount value={m.discount}/>
  </Tap>;
}
export function Home(){
  const {tr,go}=useShop(),{width}=useWindowDimensions();
  return <><SearchField onOpen={()=>go('Browse')}/><Heading right={<More to="Browse"/>}>{tr('Suggested sets','Предложени комплекти')}</Heading>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12,paddingBottom:6}}>
    {['42172','10311','10316','75375'].map(id=><ProductCard key={id} product={byId(id)} width={Math.min(196,(width-47)/2)} height={150}/>)}</ScrollView>
    <Heading right={<More to="Deals"/>}>{tr('Price drops','Намалени цени')}</Heading>
    {['75375','77242','21349'].map(id=><DealRow key={id} m={byId(id)}/>)}</>;
}
export function Browse(){
  const {p,tr}=useShop(),{width}=useWindowDimensions();
  const [query,setQuery]=useState(''),[theme,setTheme]=useState('All'),[filter,showFilter]=useState(false),[sort,changeSort]=useState(false);
  const items=active.filter(m=>(theme==='All'||m.theme===theme)&&(m.name+' '+m.id).toLowerCase().includes(query.trim().toLowerCase()));
  if(sort)items.sort((a,b)=>a.price-b.price);
  return <><Heading>{tr('Browse','Каталог')}</Heading><SearchField value={query} onChange={setQuery}/>
    <View style={{...spread,marginVertical:6}}><Tap label="Filter" onPress={()=>showFilter(!filter)} style={{...row,gap:7}}><SlidersHorizontal color={p.ink} size={17}/><Label weight="600" size={14}>{theme==='All'?tr('All themes','Всички теми'):theme}</Label></Tap>
    <Tap label="Sort" onPress={()=>changeSort(!sort)}><Label size={14} color={p.accent}>{sort?tr('Lowest price ↑','Най-ниска цена ↑'):tr('Sort by price','Подреди по цена')}</Label></Tap></View>
    {filter&&<View style={{...row,flexWrap:'wrap',gap:6}}>{['All',...new Set(active.map(m=>m.theme))].map(t=><Tap key={t} label={t} onPress={()=>{setTheme(t);showFilter(false);}} style={{paddingHorizontal:10,backgroundColor:p.soft}}><Label>{t==='All'?tr('All','Всички'):t}</Label></Tap>)}</View>}
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:12,rowGap:22}}>{items.map(m=><ProductCard key={m.id} product={m} width={(width-49)/2} height={137}/>)}</View>
    {!items.length&&<Label>{tr('No matching sets','Няма съвпадения')}</Label>}</>;
}
export function Deals(){
  const {tr,p,open,money}=useShop();
  const ranked=[...active].sort((a,b)=>b.discount-a.discount);
  return <><Heading>{tr('Deals','Оферти')}</Heading><Label color={p.muted}>{tr('Ranked by savings against the reference price','Подредени по спестяване спрямо референтната цена')}</Label>
    {ranked.map(m=><Tap key={m.id} label={m.name} onPress={()=>open(m)} style={{borderBottomWidth:1,borderColor:p.line,paddingVertical:16,gap:9}}>
      <View style={{...row,gap:12}}><ImagePlate product={m} height={89} style={{width:98}}/><View style={{flex:1,gap:5}}>
      <Label weight="600" size={17}>{m.name}</Label><View style={{...row,flexWrap:'wrap',gap:8}}><Money amount={m.price}/><Discount value={m.discount}/></View>
      <Label size={13} color={p.muted}>{tr('Reference','Референтна')} {money(m.reference)}</Label></View></View>
      <View style={spread}><Label color={p.down} size={14} weight="600">{tr('Save','Спестяваш')} {money(m.savings)}</Label>{m.history.length>1&&<View style={{...row,gap:6}}><Label color={p.muted} size={12}>{tr('30 days','30 дни')}</Label><Spark values={m.history}/></View>}</View>
    </Tap>)}</>;
}
export function Wishlist(){
  const {tr,p,saved,targets,alerts,toggleAlert,edit,open,money,go}=useShop();
  return <><Heading right={<Label color={p.muted}>{saved.length}</Label>}>{tr('Wishlist','Любими')}</Heading>
    {saved.map(id=>{const m=byId(id),on=alerts[id];return <View key={id} style={{paddingVertical:12,borderTopWidth:1,borderColor:p.line,gap:8}}>
      <View style={{...row,gap:12}}><Tap label={m.name} onPress={()=>open(m)}><ImagePlate product={m} height={86} style={{width:88}}/></Tap>
      <View style={{flex:1,gap:4}}><Label size={12} color={p.muted}>{m.theme}</Label><Tap label={'#'+id} onPress={()=>open(m)} style={{minHeight:22}}><Label size={17} weight="600">{m.name}</Label></Tap>
      {m.price!==null?<View style={{...row,gap:8,flexWrap:'wrap'}}><Money amount={m.price} size={18}/><Label size={13} color={p.down}>↓ {money(m.savings)}</Label></View>:<Label color={p.muted}>{tr('Retired · no active offer','Спрян · няма активна оферта')}</Label>}</View><Save product={m}/></View>
      <View style={{...spread,backgroundColor:p.soft,borderRadius:6,paddingHorizontal:10}}><Tap label={'Target '+id} onPress={()=>edit(m)}><Label size={14}>{tr('Target','Целева цена')}  <Label size={14} weight="600">{targets[id]!=null?money(targets[id]):tr('Set price','Добави')}</Label></Label></Tap>
      <IconButton label={'Alert '+id} icon={on?Bell:BellOff} onPress={()=>toggleAlert(id)} color={on?p.accent:p.muted}/></View></View>;})}
    {!saved.length&&<View style={{gap:15,paddingVertical:24}}><Heart color={p.muted}/><Label weight="600">{tr('Save sets to track their prices','Запази комплекти, за да следиш цените')}</Label><Tap label="Browse" onPress={()=>go('Browse')}><Label color={p.accent}>{tr('Browse sets','Разгледай комплекти')}</Label></Tap></View>}</>;
}
export function Details({m,back}){
  const {p,tr,money,edit}=useShop(),[image,setImage]=useState(0),{width}=useWindowDimensions();
  return <><View style={spread}><IconButton icon={ChevronLeft} label="Back" onPress={back}/><Label color={p.muted} size={13}>{m.theme}  ·  #{m.id}</Label><Save product={m}/></View>
    <ImagePlate product={m} index={image} height={185}/><View style={{...row,justifyContent:'center',gap:6,marginVertical:4}}>{m.photos.map((_,i)=><Tap key={i} label={'Photo '+(i+1)} onPress={()=>setImage(i)} style={{borderWidth:1,borderRadius:5,borderColor:image===i?p.accent:p.line,overflow:'hidden'}}><ImagePlate product={m} index={i} height={40} style={{width:42,padding:2}}/></Tap>)}</View>
    <Label size={24} weight="700">{m.name}</Label>
    {m.price!==null?<><View style={{...row,gap:9,marginTop:4}}><Money amount={m.price} size={29}/><Discount value={m.discount}/></View>
    <View style={spread}><Label color={p.muted} size={13}>{tr('Lowest in-stock price','Най-ниска цена в наличност')}</Label><Tap label="Set target" onPress={()=>edit(m)}><Label size={14} weight="600" color={p.accent}>{tr('Set target','Целева цена')}</Label></Tap></View>
    <Heading right={<Label color={p.muted} size={12}>{tr('Item price ↑','Цена ↑')}</Label>}>{tr('Compare offers','Сравни офертите')}</Heading>
    {m.offers.map(o=><View key={o.store} style={{borderTopWidth:1,borderColor:p.line,paddingVertical:10,gap:4}}>
      <View style={spread}><Label size={16} weight="600">{o.store}</Label><Money amount={o.price} size={17}/></View>
      <View style={spread}><Label size={12} color={p.down}>{tr('In stock','В наличност')}</Label><Label color={p.muted} size={12}>{o.shipping===null?tr('Shipping unknown','Неизвестна доставка'):tr('Delivery','Доставка')+' '+money(o.shipping)+' · '+tr('total','общо')+' '+money(o.price+o.shipping)}</Label></View>
      {o.store==='Ozone.bg'&&links[m.id]&&<Tap label="Retailer page" onPress={()=>Linking.openURL(links[m.id])} style={{...row,alignSelf:'flex-start',gap:3}}><Label size={13} color={p.accent}>{tr('Open listing','Към магазина')}</Label><ArrowUpRight size={14} color={p.accent}/></Tap>}</View>)}
    <Label color={p.muted} size={12}>{tr('Sample verification · 07 Dec, 10:30','Примерна проверка · 7 дек., 10:30')}</Label>
    <Heading right={<Label size={13} color={p.muted}>{tr('30 days','30 дни')}</Label>}>{tr('Price history','История на цената')}</Heading>
    {m.history.length>1?<><View style={spread}><Label color={p.muted} size={12}>{money(m.history[0])}</Label><Label size={12} color={p.down}>{money(m.price)}</Label></View><Spark large values={m.history} width={width-40} height={64}/><View style={spread}><Label color={p.muted} size={12}>08.11</Label><Label size={12} color={p.muted}>07.12</Label></View></>:<Label>{tr('More observations needed','Нужни са още наблюдения')}</Label>}</>:<Label>{tr('Retired · no current offers','Спрян · няма текущи оферти')}</Label>}
    <Label size={11} color={p.muted} style={{marginTop:20}}>{tr('Product photography','Продуктови фотографии')} © the LEGO Group</Label></>;
}
