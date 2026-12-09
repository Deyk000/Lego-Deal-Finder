export const collectionSettingsKey='collection.foreground.v1';

export function collectionSettings(value){
  return {automatic:value?.automatic!==false,wifiOnly:value?.wifiOnly!==false,
    protectBattery:value?.protectBattery!==false,chargingOnly:value?.chargingOnly===true,
    held:value?.held===true};
}

export function foregroundMode(context){
  const {active,ready,settings,resources}=context;
  if(!active||!ready||!settings?.automatic||settings.held||resources?.online!==true)return null;
  if(settings.chargingOnly&&resources.charging!==true)return null;
  if(settings.protectBattery && (resources.powerReady===false||resources.lowPower||
    (resources.charging!==true&&Number.isFinite(resources.level)&&resources.level>=0&&resources.level<=0.2)))return null;
  return settings.wifiOnly&&!resources.wifi?'wishlist':'all';
}

// A foreground visit can promote wishlist-only work to catalogue work when
// Wi-Fi arrives. Repeated dimension renders, duplicate active events and
// unrelated updates reuse the same eligibility check.
export function foregroundRefresh({inspect,start,stop,settled=()=>null,onPlan=()=>{}}){
  let context={}, mode=null, revision=0, completed=null, transition=Promise.resolve();
  function update(next){
    const nextMode=foregroundMode(next);
    context=next;
    if(!next.active || next.resources?.online===false)completed=null;
    if(nextMode===mode)return transition;
    const oldMode=mode;
    mode=nextMode;
    const ticket=++revision;
    if(oldMode&&(!mode||(oldMode==='all'&&mode==='wishlist'))){
      const reason=!next.active?'background':next.resources?.online===false?'network':'resource';
      transition=Promise.resolve(stop(reason));
      completed=null;
    }
    if(!mode||completed===mode)return transition;
    const target=mode;
    transition=transition.catch(()=>{}).then(async()=>{
      await settled();
      if(ticket!==revision)return;
      const options={includeCatalogue:target==='all'};
      const plan=await inspect(context.wishlist,options);
      if(ticket!==revision)return;
      completed=target;
      onPlan(plan);
      if(plan.eligible||plan.discovery)void start(context.wishlist,{...options,automatic:true});
    }).catch(()=>{});
    return transition;
  }
  return {update,dispose(){revision++;mode=null;}};
}
