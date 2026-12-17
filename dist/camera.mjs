export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const INIT={yaw:Math.PI/4,pitch:.78,zoom:1};
export function orbit(c,dx,dy){return {...c,yaw:((c.yaw-dx*.014)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),pitch:clamp(c.pitch+dy*.009,.27,1.17)};}
export function zoomBy(c,ratio){return {...c,zoom:clamp(c.zoom*(Number.isFinite(ratio)&&ratio>0?ratio:1),.70,2.60)};}
export function pinchRatio(before,after){return before>2&&after>2?after/before:1;}
export function stick(dx,dy,max=42){const d=Math.hypot(dx,dy);if(d<4)return [0,0];const s=Math.min(1,(d-4)/(max-4));return [s*dx/d,s*dy/d];}
