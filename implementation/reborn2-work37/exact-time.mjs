// Strict Gregorian timestamp comparison; microseconds retained, no floating-point conversion.
export function epochMicros(s) {
  if (typeof s !== 'string') return null;
  const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/.exec(s);
  if (!m) return null;
  const [y,mo,d,h,mi,se]=m.slice(1,7).map(Number);
  if(y<1||mo<1||mo>12||d<1||h>23||mi>59||se>59)return null;
  const dt=new Date(0);dt.setUTCFullYear(y,mo-1,d);dt.setUTCHours(h,mi,se,0);
  if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return null;
  const z=m[8];let offset=0;if(z!=='Z'){const zh=Number(z.slice(1,3)),zm=Number(z.slice(4));if(zh>14||zm>59||(zh===14&&zm!==0)||z==='-00:00')return null;offset=(zh*60+zm)*(z[0]==='-'?-1:1);}
  return BigInt(dt.getTime())*1000n+BigInt((m[7]??'').padEnd(6,'0'))-BigInt(offset)*60000000n;
}
export function before(at,t){const a=epochMicros(at),c=epochMicros(t?.cutoff),p=epochMicros(t?.post);return a!==null&&c!==null&&p!==null&&a<=c&&c<p;}
export function compareTimes(a,b){const x=epochMicros(a),y=epochMicros(b);if(x===null||y===null)throw Error('INVALID_TIME');return x<y?-1:x>y?1:0;}
