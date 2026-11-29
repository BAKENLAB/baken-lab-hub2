// Exact declaration extraction from Test18 final probe blob 39ae340ea23bb26bfba87dd4a335d3fe4704c039; no new racing operands.
const ctx={surfaceLiteral:'S',distanceM:1400,goingLiteral:'G',directionLiteral:'D',classLiteral:'C'};
const r=(horse,no,roles,status='ACTIVE')=>({horse,no,roles,status,refs:[horse+'-'+no]});
const field=[r('L',1,['FORWARD']),r('SUBJECT',2,['OTHER']),r('R',3,['FORWARD']),r('X',4,['OTHER'])],horse='SUBJECT',current={event:'CURRENT',venue:'V',context:ctx,refs:['current']};
const operand=(event,date,extra={})=>({event,date,venue:'V',context:ctx,count:8,starterBound:true,finish:4,refs:[event],gap:500,final:38000,role:'OTHER',...extra});
const A=operand('A','2'),B=operand('B','1');
const refs=(...x)=>[...new Set(x.flat(Infinity).filter(Boolean))].sort(),close=x=>refs(x);
const history=[{...A,finish:1,positions:[5,4],convention:'CORNER:3,4',profile:field},{...B,finish:1,positions:[5,4],convention:'CORNER:3,4',profile:field}];
const hist=history.map(z=>({...z,status:'FINISHED'}));
const symbols=field.map(x=>{const positions=x.horse===horse?[5,4]:x.horse==='L'?[1,2]:x.horse==='R'?[2,1]:[6,6];return {horse:x.horse,role:x.roles[0],positions,first:positions[0],last:positions.at(-1),finish:x.horse===horse?1:x.horse==='L'?2:x.horse==='R'?3:4,status:'FINISHED',refs:[x.horse]};});
const witnesses=hist.flatMap(z=>symbols.flatMap((a,i)=>symbols.slice(i+1).map(b=>({event:z.event,grid:z.convention,count:z.count,starterBound:true,horses:[a.horse,b.horse],runners:[a,b],refs:refs(a.refs,b.refs,z.refs)}))));
const clone=x=>JSON.parse(JSON.stringify(x));
const registry=hist.map(z=>({event:z.event,venue:z.venue,context:z.context,count:z.count,rankBound:true,starterBound:true,rows:clone(symbols).map(r=>({...r,grid:z.convention})),refs:[z.event]}));
const d={events:['A','B'],rival:'R',peer:'L',ownFinish:1,peerA:2,rivalFinish:3,peerB:2,order:'SUPPORT',refs:['A','B','SUBJECT','L','R']};
const mut=(f)=>{const r=clone(registry);f(r);return r};
const inconsistent=mut(r=>{r[0].rows.find(x=>x.horse===horse).finish=2;r[0].rows.find(x=>x.horse==='L').finish=4;r[0].rows.find(x=>x.horse==='X').finish=6;});
const dd={...d,ownFinish:2,peerA:4};
export {field,horse,current,hist,witnesses,registry,d,inconsistent,dd};
