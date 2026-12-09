import React,{useState} from 'react';
import {Linking,ScrollView,TextInput,View} from 'react-native';
import {ArrowDownRight,ArrowUpRight,Bell,BellOff,ChevronLeft,ChevronRight,Heart,Search,SlidersHorizontal} from 'lucide-react-native';
import {Discount,Heading,IconButton,ImagePlate,Label,Money,ProductCard,Save,Spark,Tap,row,spread,useShop} from './ui';
import links from './listing-links.json';

function SearchField({value,onChange,onOpen}){
  const {p,tr}=useShop(),hint=tr('Search sets or set number','Търси по име или номер');
  const box={...row,gap:9,paddingHorizontal:13,minHeight:44,borderRadius:8,backgroundColor:p.soft};
  return onOpen?<Tap label={hint} onPress={onOpen} style={box}><Search size={18} color={p.muted}/><Label color={p.muted}>{hint}</Label></Tap>:
    <View style={box}><Search size={18} color={p.muted}/><TextInput accessibilityLabel={hint} placeholder={hint} placeholderTextColor={p.muted} style={{flex:1,minWidth:0,minHeight:44,color:p.ink,fontSize:15}} value={value} onChangeText={onChange}/></View>;
}
function More({to}){const {go,tr,p}=useShop();return <Tap label={to} onPress={()=>go(to)} style={row}><Label size={14} color={p.accent} weight="600">{tr('View all','Виж всички')}</Label><ChevronRight size={15} color={p.accent}/></Tap>;}
import {suggestSets} from './recommendations.mjs';

const dealBasis=(m,tr)=>({
  historical_median:tr('30-day tracked median','Медиана за 30 дни'),
  lego_list_price_de:tr('LEGO Germany list price','Каталожна цена на LEGO Германия'),
  lego_list_price_ie:tr('LEGO Ireland list price','Каталожна цена на LEGO Ирландия'),
  retailer_comparison:m.deal?.comparison==='delivered'?tr('Other retailer · delivered','Друг магазин · с доставка'):tr('Other retailer · item price','Друг магазин · цена на артикула'),
}[m.deal?.basis] || tr('Reference','Референтна'));
const dealAmount=m=>m.deal ? m.deal.price_eur_cents/100 : m.price;
function DealRow({m}){
  const {p,open,tr,money,layout}=useShop();
  return <Tap label={m.name} onPress={()=>open(m)} style={{...row,paddingVertical:9,gap:12,borderTopWidth:1,borderColor:p.line}}>
    <ImagePlate product={m} height={72} style={{width:Math.min(86,layout.thumbnailWidth)}}/><View style={{flex:1,gap:4}}>
    <Label weight="600" size={16}>{m.name}</Label><View style={{...row,gap:6,flexWrap:'wrap'}}><Money amount={dealAmount(m)} size={17}/><Label size={13} color={p.muted} style={{textDecorationLine:'line-through'}}>{money(m.reference)}</Label></View>
    <Label size={12} color={p.down}>{tr('Save','Спестяваш')} {money(m.savings)}{m.deal?' · '+dealBasis(m,tr):''}</Label></View><Discount value={m.discount}/>
  </Tap>;
}
export function Home(){
  const {tr,go,saved,active,byId,review,issue,interests,layout}=useShop();
  const themes=saved.map(id=>byId(id)?.theme);
  const preferred=active.filter(m=>!saved.includes(m.id)&&themes.filter(t=>t===m.theme).length>=2);
  const suggestions=review
    ? [...new Set([...preferred,...['42172','10311','10316','75375'].map(byId)])].filter(m=>active.includes(m)).slice(0,4)
    : suggestSets(active,saved.map(byId).filter(Boolean),interests);
  const highlighted=review?['75375','77242','21349'].map(byId)
    :active.filter(m=>m.savings>0).sort((a,b)=>b.discount-a.discount).slice(0,4);
  const suggestedWidth=layout.medium&&suggestions.length?Math.min(232,Math.floor((layout.innerWidth-12*(suggestions.length-1))/suggestions.length)):Math.min(196,layout.cardWidth);
  return <><SearchField onOpen={()=>go('Browse')}/><Heading right={<More to="Browse"/>}>{tr('Suggested sets','Предложени комплекти')}</Heading>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12,paddingBottom:6}}>
    {suggestions.map(m=><ProductCard key={m.id} product={m} width={suggestedWidth} height={150}/>)}</ScrollView>
    {highlighted.length>0&&<Heading right={<More to="Deals"/>}>{review?tr('Price drops','Намалени цени'):tr('Verified deals','Потвърдени оферти')}</Heading>}
    <View style={layout.listWidth?{flexDirection:'row',flexWrap:'wrap',columnGap:layout.gap}:null}>
      {highlighted.map(m=><View key={m.id} style={{width:layout.listWidth??'100%'}}><DealRow m={m}/></View>)}
    </View>
    {!review&&!active.length&&<Label>{issue?tr('Catalogue unavailable','Каталогът е недостъпен'):tr('No verified offers available','Няма потвърдени оферти')}</Label>}</>;
}
function OfflineNotice(){
  const {p,tr,offline,lastSync,review}=useShop();
  if(review||!offline)return null;
  const cached=lastSync?new Intl.DateTimeFormat(tr('en-GB','bg-BG'),{dateStyle:'medium',timeStyle:'short'}).format(lastSync):null;
  return <Label size={12} color={p.muted} style={{marginBottom:8}}>
    {tr('Saved catalogue · live prices unavailable','Запазен каталог · няма текущи цени')}
    {cached?' · '+tr('Last sync','Последно обновяване')+' '+cached:''}
  </Label>;
}
export function Browse(){
  const {p,tr,browsable,browseLayout:layout,session,updateSession}=useShop();
  const {query,theme,filter,sort,cap}=session.browse;
  const updateBrowse=fields=>updateSession(previous=>({...previous,browse:{...previous.browse,...fields}}));
  const items=browsable.filter(m=>!cap||m.price!==null&&m.price<=Number(cap.replace(',','.'))).filter(m=>(theme==='All'||m.theme===theme)&&(m.name+' '+m.id).toLowerCase().includes(query.trim().toLowerCase()));
  if(sort)items.sort((a,b)=>(a.price??Infinity)-(b.price??Infinity));
  return <><Heading>{tr('Browse','Каталог')}</Heading><OfflineNotice/><SearchField value={query} onChange={query=>updateBrowse({query})}/>
    <View style={{...spread,marginVertical:6}}><Tap label="Filter" onPress={()=>updateBrowse({filter:!filter})} style={{...row,gap:7,flexShrink:1}}><SlidersHorizontal color={p.ink} size={17}/><Label weight="600" size={14} style={{flexShrink:1}}>{theme==='All'?tr('All themes','Всички теми'):theme}</Label></Tap>
    <Tap label="Sort" onPress={()=>updateBrowse({sort:!sort})}><Label size={14} color={p.accent}>{sort?tr('Lowest price ↑','Най-ниска цена ↑'):tr('Sort by price','Подреди по цена')}</Label></Tap></View>
    {filter&&<TextInput accessibilityLabel="Maximum price" placeholder={tr('Maximum price (€)','Максимална цена (€)')} placeholderTextColor={p.muted} keyboardType="decimal-pad" value={cap} onChangeText={v=>{if(/^\d*(?:[.,]\d{0,2})?$/.test(v))updateBrowse({cap:v});}} style={{padding:12,color:p.ink,backgroundColor:p.soft}}/>}
    {filter&&<View style={{...row,flexWrap:'wrap',gap:6}}>{['All',...new Set(browsable.map(m=>m.theme))].map(t=><Tap key={t} label={t} onPress={()=>updateBrowse({theme:t,filter:false})} style={{paddingHorizontal:10,backgroundColor:p.soft}}><Label>{t==='All'?tr('All','Всички'):t}</Label></Tap>)}</View>}
    <View testID="browse-grid" style={{flexDirection:'row',flexWrap:'wrap',gap:layout.gap,rowGap:22}}>{items.map(m=><ProductCard key={m.id} product={m} selected={session.detailId?session.detailId===m.id:undefined} width={layout.cardWidth} height={layout.medium?158:137}/>)}</View>
    {!items.length&&<Label>{tr('No matching sets','Няма съвпадения')}</Label>}</>;
}
export function Deals(){
  const {tr,p,open,money,active,session,updateSession,layout}=useShop();
  const sort=session.dealSort;
  const [options,setOptions]=useState(false);
  const labels=[tr('Discount (%)','Отстъпка (%)'),tr('Savings (€)','Спестяване (€)'),tr('Lowest price','Най-ниска цена'),tr('Deal quality','Качество на офертата')];
  const quality=m=>m.discount*Math.min(1,m.history.length/10)*Math.min(1,m.offers.length/3);
  const compare=[(a,b)=>b.discount-a.discount,(a,b)=>b.savings-a.savings,(a,b)=>a.price-b.price,(a,b)=>quality(b)-quality(a)];
  const ranked=[...active].filter(m=>m.savings>0).sort(compare[sort]);
  return <><Heading>{tr('Deals','Оферти')}</Heading><OfflineNotice/><Tap label="Deal sort" onPress={()=>setOptions(!options)}><Label color={p.accent}>{tr('Sort','Подреди')} · {labels[sort]} ▾</Label></Tap>
    {options&&labels.map((label,i)=><Tap key={label} label={label} onPress={()=>{updateSession({dealSort:i});setOptions(false);}}><Label>{label}</Label></Tap>)}
    <View style={layout.listWidth?{flexDirection:'row',flexWrap:'wrap',columnGap:layout.gap}:null}>
    {ranked.map(m=><Tap key={m.id} label={m.name} onPress={()=>open(m)} style={{width:layout.listWidth??'100%',borderBottomWidth:1,borderColor:p.line,paddingVertical:16,gap:9}}>
      <View style={{...row,gap:12}}><ImagePlate product={m} height={89} style={{width:layout.thumbnailWidth}}/><View style={{flex:1,gap:5}}>
      <Label weight="600" size={17}>{m.name}</Label><View style={{...row,flexWrap:'wrap',gap:8}}><Money amount={dealAmount(m)}/><Discount value={m.discount}/></View>
      <Label size={13} color={p.muted}>{dealBasis(m,tr)} {money(m.reference)}</Label></View></View>
      <View style={spread}><Label color={p.down} size={14} weight="600">{tr('Save','Спестяваш')} {money(m.savings)}</Label>{m.history.length>1&&<View style={{...row,gap:6}}><Label color={p.muted} size={12}>{tr('30 days','30 дни')}</Label><Spark values={m.history}/></View>}</View>
    </Tap>)}</View></>;
}
function Movement({product,review}){
  const {p,tr,money}=useShop();
  const day=new Date().toISOString().slice(0,10);
  const prior=review?(product.history.length>1?product.history[0]:null)
    :product.observationDays?.flatMap((date,index)=>date<day?[product.history[index]]:[]).at(-1);
  if(prior==null || product.price==null)return null;
  const change=product.price-prior;
  if(change===0)return null;
  return <Label size={12} color={change<0?p.down:p.muted}>{change<0?'↓':'↑'} {money(Math.abs(change))} · {review?tr('30 days','30 дни'):tr('vs previous tracked day','спрямо последния следен ден')}</Label>;
}
export function Wishlist(){
  const {tr,p,saved,targets,alerts,toggleAlert,edit,open,money,go,byId,review,layout}=useShop();
  return <><Heading right={<Label color={p.muted}>{saved.length}</Label>}>{tr('Wishlist','Любими')}</Heading>
    <View style={layout.listWidth?{flexDirection:'row',flexWrap:'wrap',columnGap:layout.gap}:null}>
    {saved.map(id=>{const m=byId(id)||{id,name:'#'+id,theme:'LEGO',photos:[],price:null,history:[],offers:[]},on=alerts[id];return <View key={id} style={{width:layout.listWidth??'100%',paddingVertical:12,borderTopWidth:1,borderColor:p.line,gap:8}}>
      <View style={{...row,gap:12}}><Tap label={m.name} onPress={()=>open(m)}><ImagePlate product={m} height={86} style={{width:layout.thumbnailWidth}}/></Tap>
      <View style={{flex:1,gap:4}}><Label size={12} color={p.muted}>{m.theme}</Label><Tap label={'#'+id} onPress={()=>open(m)} style={{minHeight:44}}><Label size={17} weight="600">{m.name}</Label></Tap>
      {m.price!==null?<View style={{...row,gap:8,flexWrap:'wrap'}}><Money amount={m.price} size={18}/><Movement product={m} review={review}/></View>:<Label color={p.muted}>{review||m.status==='retired'?tr('Retired · no active offer','Спрян · няма активна оферта'):tr('No verified offer','Няма потвърдена оферта')}</Label>}</View><Save product={m}/></View>
      <View style={{...spread,backgroundColor:p.soft,borderRadius:6,paddingHorizontal:10}}><Tap label={'Target '+id} onPress={()=>edit(m)}><Label size={14}>{tr('Target','Целева цена')}  <Label size={14} weight="600">{targets[id]!=null?money(targets[id]):tr('Set price','Добави')}</Label></Label></Tap>
      <IconButton label={(on?'Disable alert ':'Enable alert ')+id} icon={on?Bell:BellOff} onPress={()=>toggleAlert(id)} color={on?p.accent:p.muted}/></View><Label size={13} color={p.muted}>{m.price!==null&&targets[id]!=null?(m.price<=targets[id]?tr('Target reached','Целта е достигната'):money(m.price-targets[id])+' '+tr('above target','над целта'))+' · ':''}{on?tr('Alerts on','Известия вкл.'):tr('Alerts off','Известия изкл.')}</Label></View>;})}
    </View>
    {!saved.length&&<View style={{gap:15,paddingVertical:24}}><Heart color={p.muted}/><Label weight="600">{tr('Save sets to track their prices','Запази комплекти, за да следиш цените')}</Label><Tap label="Browse" onPress={()=>go('Browse')}><Label color={p.accent}>{tr('Browse sets','Разгледай комплекти')}</Label></Tap></View>}</>;
}
export function Details({m,back}){
  const {p,tr,money,edit,review,layout,session,updateSession}=useShop();
  const {image,delivered,week,observation}=session.detail;
  const updateDetail=fields=>updateSession(previous=>({...previous,detail:{...previous.detail,...fields}}));
  const [chartWidth,setChartWidth]=useState(0);
  const cost=o=>delivered?(o.shipping===null?Infinity:o.price+o.shipping):o.price;
  const offers=[...m.offers].sort((a,b)=>cost(a)-cost(b));
  const days=m.observationDays || [];
  const weekStart=new Date(Date.now()-6*86400000).toISOString().slice(0,10);
  const recent=review?3:days.filter(day=>day>=weekStart).length;
  const history=week?(recent?m.history.slice(-recent):[]):m.history;
  const chartDays=days.slice(days.length-history.length);
  const column=layout.detailSplit?{flex:1,minWidth:0}:null;
  return <><View style={{...spread,gap:6}}><IconButton icon={ChevronLeft} label="Back" onPress={back}/><Label color={p.muted} size={13} style={{flexShrink:1,textAlign:'center'}}>{m.theme}  ·  #{m.id}</Label><Save product={m}/></View>
    <View testID="detail-layout" style={{flexDirection:layout.detailSplit?'row':'column',alignItems:layout.detailSplit?'flex-start':'stretch',gap:layout.detailSplit?24:0}}>
      <View testID="detail-product" style={column}>
    <ImagePlate product={m} index={Math.min(image,Math.max(0,m.photos.length-1))} height={layout.detailSplit?245:185}/><View style={{...row,justifyContent:'center',flexWrap:'wrap',gap:6,marginVertical:4}}>{m.photos.map((_,i)=><Tap key={i} label={'Photo '+(i+1)} onPress={()=>updateDetail({image:i})} style={{borderWidth:1,borderRadius:5,borderColor:image===i?p.accent:p.line,overflow:'hidden'}}><ImagePlate product={m} index={i} height={40} style={{width:42,padding:2}}/></Tap>)}</View>
    <Label size={24} weight="700">{m.name}</Label>
    {m.price!==null?<><View style={{...row,gap:9,marginTop:4,flexWrap:'wrap'}}><Money amount={m.price} size={29}/><Discount value={m.discount}/></View>
    <View style={{...spread,gap:8,flexWrap:'wrap'}}><Label color={p.muted} size={13}>{tr('Lowest in-stock price','Най-ниска цена в наличност')}</Label><Tap label="Set target" onPress={()=>edit(m)}><Label size={14} weight="600" color={p.accent}>{tr('Set target','Целева цена')}</Label></Tap></View>
    </>:null}</View>
    <View testID="detail-offers" style={column} onLayout={event=>setChartWidth(event.nativeEvent.layout.width)}>
    {m.price!==null?<>
    <Heading right={<Tap label="Comparison basis" onPress={()=>updateDetail({delivered:!delivered})}><Label color={p.accent} size={13}>{delivered?tr('Delivered ↑','С доставка ↑'):tr('Item price ↑','Цена ↑')}</Label></Tap>}>{tr('Compare offers','Сравни офертите')}</Heading>
    {offers.map((o,i)=><View key={o.url??o.store} style={{borderTopWidth:1,borderColor:p.line,paddingVertical:10,gap:4}}>
      <View style={spread}><Label size={16} weight="600">{o.store}</Label><Money amount={o.price} size={17}/></View>
      <View style={{...spread,gap:6,flexWrap:'wrap'}}><Label size={12} color={p.down}>{tr('In stock','В наличност')}{i===0&&Number.isFinite(cost(o))?' · '+tr('Best','Най-добра'):''}</Label><Label color={p.muted} size={12}>{o.shipping===null?tr('Shipping unknown','Неизвестна доставка'):tr('Delivery','Доставка')+' '+money(o.shipping)+' · '+tr('total','общо')+' '+money(o.price+o.shipping)}</Label></View>
      <Label size={12} color={p.muted}>{review?tr('Sample verification · 07 Dec, 10:30','Примерна проверка · 7 дек., 10:30'):new Intl.DateTimeFormat(tr('en-GB','bg-BG'),{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Sofia'}).format(o.checked*1000)}</Label>
      {(o.url || (review&&o.store==='Ozone.bg'&&links[m.id]))&&<Tap label="Retailer page" onPress={()=>Linking.openURL(o.url||links[m.id])} style={{...row,alignSelf:'flex-start',gap:3}}><Label size={13} color={p.accent}>{tr('Open listing','Към магазина')}</Label><ArrowUpRight size={14} color={p.accent}/></Tap>}</View>)}

    <Heading right={<Tap label="History range" onPress={()=>updateDetail({week:!week,observation:null})}><Label size={13} color={p.accent}>{week?tr('7 days','7 дни'):tr('30 days','30 дни')} ▾</Label></Tap>}>{tr('Price history','История на цената')}</Heading>
    {history.length>1?<><View style={spread}><Label color={p.muted} size={12}>{money(history[0])}</Label><Label size={12} color={p.down}>{money(m.price)}</Label></View><Tap label="Inspect observations" onPress={e=>{const x=e.nativeEvent.locationX;updateDetail({observation:Number.isFinite(x)?Math.max(0,Math.min(history.length-1,Math.round(x/Math.max(1,chartWidth)*(history.length-1)))):((observation??-1)+1)%history.length});}}><Spark large values={history} width={Math.max(1,chartWidth)} height={layout.medium?96:64}/></Tap>{observation!==null&&observation<history.length&&<Label size={13}>{review?new Date(Date.UTC(2026,11,7)-(history.length-1-observation)*3*86400000).toISOString().slice(0,10):chartDays[observation]} · {money(history[observation])}</Label>}<View style={spread}><Label color={p.muted} size={12}>{review?(week?'01.12':'07.11'):chartDays[0]}</Label><Label size={12} color={p.muted}>{review?'07.12':chartDays.at(-1)}</Label></View></>:<Label>{tr('More observations needed','Нужни са още наблюдения')}</Label>}</>:<>
      <Label>{review||m.status==='retired'?tr('Retired · no current offers','Спрян · няма текущи оферти'):tr('No verified offer','Няма потвърдена оферта')}</Label>
      {m.lastKnownPrice!=null&&<Label color={p.muted} size={13}>{tr('Last known price','Последна известна цена')} {money(m.lastKnownPrice)} · {new Intl.DateTimeFormat(tr('en-GB','bg-BG'),{dateStyle:'medium',timeStyle:'short'}).format(m.lastChecked*1000)}</Label>}
      {history.length>0&&<><Heading>{tr('Price history','История на цената')}</Heading>
        <Spark large values={history} width={Math.max(1,chartWidth)} height={layout.medium?96:64}/>
        {history.slice(-7).map((price,i)=><Label key={chartDays.slice(-7)[i]} size={13}>{chartDays.slice(-7)[i]} · {money(price)}</Label>)}
      </>}
      <Tap label="Set target" onPress={()=>edit(m)}><Label size={14} color={p.accent}>{tr('Set target','Целева цена')}</Label></Tap>
    </>}
    </View></View>
    <Label size={11} color={p.muted} style={{marginTop:20}}>{tr('Product photography','Продуктови фотографии')} © the LEGO Group</Label></>;
}
