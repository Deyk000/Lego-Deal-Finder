export const emptyBrowse = {query:'',theme:'All',filter:false,sort:false,cap:''};
export const emptyDetail = {image:0,delivered:false,week:false,observation:null};
export const emptyScanner = {manual:false,number:''};
export const emptySession = {
  tab:'Home', detailId:null, scan:false, panel:'', targetId:null, value:'',
  browse:emptyBrowse, detail:emptyDetail, scanner:emptyScanner, dealSort:0, offsets:{},
};

const setNumber = value => typeof value==='string' && /^\d{4,7}$/.test(value) ? value : null;
const text = (value, limit) => typeof value==='string' ? value.slice(0,limit) : '';
export const scrollKey = (name, id) => name==='Detail' ? `Detail:${id}` : name;

export function restoreShopSession(raw) {
  const value = raw && typeof raw==='object' ? raw : {};
  const {browse, detail, scanner} = value;
  const targetId = setNumber(value.targetId);
  const detailId = setNumber(value.detailId);
  const panel = ['settings','notifications'].includes(value.panel)||value.panel==='target'&&targetId?value.panel:'';
  const offsets = Object.fromEntries(Object.entries(value.offsets??{}).filter(([key,y])=>
    /^(?:Home|Browse|Deals|Wishlist|Detail:\d{4,7})$/.test(key) && Number.isFinite(y) && y>=0).slice(-32));
  return {
    tab:['Home','Browse','Deals','Wishlist'].includes(value.tab)?value.tab:'Home',
    detailId, scan:value.scan===true, panel, targetId, value:text(value.value,24),
    browse:{query:text(browse?.query,300),theme:text(browse?.theme,180)||'All',filter:browse?.filter===true,
      sort:browse?.sort===true,cap:text(browse?.cap,24)},
    detail:{image:Number.isInteger(detail?.image)&&detail.image>=0?detail.image:0,delivered:detail?.delivered===true,
      week:detail?.week===true,observation:Number.isInteger(detail?.observation)&&detail.observation>=0?detail.observation:null},
    scanner:{manual:scanner?.manual===true,number:text(scanner?.number,7).replace(/\D/g,'')},
    dealSort:[0,1,2,3].includes(value.dealSort)?value.dealSort:0, offsets,
  };
}

export function changeProduct(session, detailId) {
  return session.detailId===detailId ? session : {...session,detailId,detail:emptyDetail};
}
