/* Dữ liệu mẫu (bịa) cho tools/kiem-tra-man.mjs: nạp vào app đang mở, không ghi gì lên máy chủ. */
(async()=>{
window.queueSave=()=>{};try{queueSave=()=>{}}catch(e){}try{saveDoc=()=>{}}catch(e){}try{vvSave=()=>{}}catch(e){}try{postJobMsg=()=>Promise.resolve()}catch(e){}try{db=null}catch(e){}
document.getElementById("sj-login")?.remove();
window.SOJOB_ROLE="owner";window.SOJOB_EMAIL="chu@mau.vn";window.SOJOB_USER="Chủ sổ";
const D=n=>ymd(new Date(Date.now()+n*864e5)),now=Date.now();
const base={fwd:"FDI",contact:"",source:"Email",mode:"",pol:"",pod:"",incoterm:"",refs:"",deadline:"",summary:"",questions:"",vehicle:"",yard:"",cbm:"",truck:"",deposit:"",blocker:"",returnNote:"",tasks:[],quote:[],vat:8,quoteNote:"",quoteSentAt:"",debitAmount:0,debitCurrency:"VND",debitDate:"",paidDate:"",raw:"",images:[],updatedAt:now,history:[],shared:true,createdBy:"chu@mau.vn"};
const C=["MẪU AN","MẪU BÌNH","MẪU CƯỜNG","MẪU DŨNG","MẪU ĐÔNG"];
const L=[];STAGES.forEach((s,i)=>{for(let k=0;k<(i%3===0?2:1);k++)L.push(Object.assign({},base,{id:"m"+i+"_"+k,code:"FDI-M"+(100+i*2+k),
  title:`0${1+i%9}/12 - ${C[(i+k)%5]} ${["máy ép","linh kiện","thép cuộn","vải"][(i+k)%4]}`,company:"CÔNG TY TNHH "+C[(i+k)%5],mst:"0105107021",
  type:(i+k)%4===3?"Khai HQ xuất":"Khai HQ nhập",service:i%2?"HQ+VC":"HQ",status:s,tkNo:i>3?((i+k)%4===3?"30":"10")+"887227294"+k:"",tkDate:i>3?D(-3):"",
  lane:i>3?["Xanh","Vàng","Đỏ"][(i+k)%3]:"",bl:"HPH24"+i+k,cont:"1x40HC · TGHU1234567",lfd:i<6?D(i-1):"",demRate:i===2?"600000":"",
  createdAt:now-(i+2)*864e5,stageAt:now-(i%4)*864e5,priority:k?"Gấp":"Thường",
  bqAt:i===5?now-3*864e5:undefined,tkCheck:i===5?{ok:true,status:"Mang hàng về bảo quản",at:now-3*864e5}:undefined,
  paidDate:s===DONE?D(-1):"",debitAmount:s===DONE?3500000:0}))});
{const d=L.find(j=>j.status===DONE);if(d)Object.assign(d,{type:"Khai HQ nhập",tkDate:D(-340),noCO:1,thueBL:1,thueBLDone:now-20*864e5});const o=L.find(j=>j.tkNo&&isOpen(j.status)&&!j.bqAt);if(o)Object.assign(o,{thueBL:1,thueBLHan:D(2)})} // hạn còn treo
L.push(Object.assign({},base,{id:"mr1",code:"FDI-M900",title:"Việc riêng mẫu",company:"CÔNG TY MẪU RIÊNG",type:"Khai HQ nhập",service:"HQ",status:STAGES[1],shared:false,createdAt:now-864e5,stageAt:now}));
S.all=L.map(j=>JSON.parse(JSON.stringify(j)));S.vvAll=[];S.team=S.team||[];S.team.push({id:"t1",at:now-6e5,by:"nv@mau.vn",byName:"Nhân viên",text:"Tin nhắn mẫu",mn:[]});
await setSpace("team");S.loaded=true;S.view="board";renderAll(true);window.__mau=1})();
