// Original procedural prints, shared by the browser and the CLI. The scanline
// painter avoids fonts, image downloads and platform-specific canvas behavior.
import type { Point, Raster, Sample } from "./types.js";
type Color = [number, number, number];
const paper: Color = [255,249,233];
const deep: Color = [18,71,86];
const red: Color = [230,85,50];
const tau = 2 * Math.PI;
const mix = (a: Color, t: number, base: Color = paper): Color =>
  a.map((v,i) => Math.round(base[i] * (1 - t) + v * t)) as Color;
const polar = (x: number,y: number, angle: number,r: number):Point =>
  [x + Math.cos(angle) * r,y + Math.sin(angle) * r];

class Press {
  image: Raster;
  scale: number;
  private seed = 3317;
  constructor(width: number) {
    const height = Math.round(width * 1.5);
    this.scale = width / 600;
    this.image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
    for (let y=0;y<height;y++) this.span(y,0,width,paper);
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 2**32;
  }
  private span(y: number, left: number, right: number, color: Color) {
    const { width, data }=this.image;
    let index=4*(y*width+Math.max(0,Math.round(left)));
    const end=4*(width*y+Math.min(width,Math.round(right)));
    while(index<end) {
      data[index++]=color[0]; data[index++]=color[1];
      data[index++]=color[2]; data[index++]=255;
    }
  }
  polygon(points: Point[], color: Color) {
    const {scale:s}=this;
    let y0=this.image.height, y1=-1;
    for(const [,y] of points) {y0=Math.min(y0,Math.floor(y*s));y1=Math.max(y1,Math.ceil(y*s));}
    const xs: number[]=[];
    for(let row=Math.max(0,y0);row<Math.min(this.image.height,y1);row++) {
      const y=(row+.5)/s;
      let [a,b]=points.at(-1)!;
      xs.length=0;
      for(const [x2,y2] of points){
        if((y2>y)!==(b>y)) xs.push(s*(a+(x2-a)*(y-b)/(y2-b)));
        a=x2;b=y2;
      }
      xs.sort((a,b)=>a-b);
      for(let i=1;i<xs.length;i+=2) this.span(row,xs[i-1],xs[i],color);
    }
  }
  rect(x:number,y:number,w:number,h:number,c:Color) {
    this.polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c);
  }
  oval(x:number,y:number,w:number,h:number,c:Color) {
    const s=this.scale;
    for(let row=Math.max(0,Math.floor((y-h)*s));row<Math.min(this.image.height,Math.ceil((y+h)*s));row++) {
      const t=((row+.5)/s-y)/h;
      if(Math.abs(t)>1)continue;
      const d=w*Math.sqrt(1-t*t);
      this.span(row,(x-d)*s,(x+d)*s,c);
    }
  }
  disk(x:number,y:number,r:number,c:Color){this.oval(x,y,r,r,c);}
  line(points:Point[],width:number,c:Color) {
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i-1],[u,v]=points[i],a=Math.atan2(v-y,u-x)+Math.PI/2;
      const dx=Math.cos(a)*width/2,dy=Math.sin(a)*width/2;
      this.polygon([[x+dx,y+dy],[u+dx,v+dy],[u-dx,v-dy],[x-dx,y-dy]],c);
      this.disk(x,y,width/2,c);
    }
    this.disk(...points.at(-1)!,width/2,c);
  }
}

function inlet(p: Press) {
  // Windward point. A late sun, low clouds, two headlands and a keeper's house.
  p.disk(405,230,132,red);
  for(const [x,y,w] of [[315,161,120],[367,177,158],[525,250,175],[494,262,99],[376,327,188]]){
    p.rect(x-w/2,y,w,4,paper);
  }
  for(const [x,y,s] of [[150,150,1],[100,172,.6],[220,122,.85],[236,173,.55]]){
    p.line([[x-22*s,y-5*s],[x-10*s,y-4*s],[x,y+4*s],[x+10*s,y-4*s],[x+23*s,y-9*s]],3.5*s,deep);
  }
  p.polygon([[0,345],[55,322],[140,373],[220,335],[254,351],[323,291],[372,341],[443,275],[479,297],[539,233],[600,263],[600,493],[0,493]],mix(deep,.25));
  p.polygon([[291,319],[323,291],[355,323],[333,314],[320,331],[315,311]],paper);
  p.polygon([[393,322],[443,275],[468,290],[448,286],[439,302],[432,298]],paper);
  p.polygon([[465,313],[539,233],[591,259],[544,247],[504,299],[514,278]],paper);
  p.polygon([[0,390],[108,359],[179,412],[233,399],[300,423],[377,395],[414,399],[486,348],[524,369],[600,293],[600,490],[0,490]],mix(deep,.51));
  p.polygon([[327,457],[444,437],[482,403],[508,412],[556,368],[600,361],[600,475],[328,473]],mix(deep,.81));
  p.rect(0,475,600,425,mix(deep,.14));
  for(let i=0;i<134;i++){
    const y=479+p.random()*415,x=p.random()*600;
    const glow=Math.abs(458-x)<(y-475)*.28+22;
    const width=15+p.random()*Math.min(103,(y-475)*.16+53);
    p.rect(x-width/2,y,width,2+p.random()*((y-480)/111+1.6),
      i%3===0 ? paper : glow?mix(red,.45+p.random()*.51):mix(deep,.22+p.random()*.38));
  }
  // The foot of the tower and the headland.
  p.polygon([[0,405],[43,404],[90,428],[156,416],[224,434],[271,477],[323,506],[339,534],[402,561],[411,582],[0,657]],deep);
  p.polygon([[0,441],[65,462],[124,447],[209,463],[246,503],[286,525],[222,516],[134,555],[72,534],[0,582]],mix(deep,.78));
  p.polygon([[0,473],[107,519],[36,581],[95,568],[169,623],[0,662]],mix(deep,.43));
  p.polygon([[302,539],[379,577],[296,574],[274,551]],mix(deep,.46));
  p.line([[112,463],[161,458],[241,488],[283,512]],6,mix(red,.75));
  // Beacon and lantern.
  p.polygon([[128,280],[186,280],[203,433],[108,433]],deep);
  p.polygon([[133,285],[178,285],[189,428],[115,428]],paper);
  p.polygon([[130,311],[180,302],[184,337],[125,347]],red);
  p.polygon([[121,378],[185,367],[188,400],[117,412]],red);
  for (const y of [304,361,407]) p.rect(150,y,9,15,deep);
  p.rect(114,266,85,15,deep);
  p.rect(128,221,58,47,deep);
  p.rect(136,230,41,30,paper);
  p.disk(157,245,12,red);
  p.rect(142,225,4,38,deep);p.rect(170,225,4,38,deep);
  p.polygon([[116,222],[157,187],[198,222]],deep);
  p.line([[157,190],[157,171]],5,deep);p.disk(157,170,5.5,red);
  p.line([[111,268],[111,250],[124,250]],3,deep);
  p.line([[188,250],[201,250],[201,268]],3,deep);
  // A low roof beside it.
  p.rect(208,404,70,43,paper);
  p.polygon([[198,405],[215,380],[265,380],[288,406]],red);
  p.rect(225,414,11,33,deep);p.rect(248,413,16,15,mix(deep,.75));
  const pine=(x:number,y:number,h:number,c:Color)=>{
    p.rect(x-h*.021,y-h*.8,h*.042,h*.8,c);
    for(let i=0;i<3;i++){
      const b=y-h*(.52-.218*i),w=h*(.125+.047*i);
      p.polygon([[x-w,b],[x,b-h*.49],[x+w,b],[x,b-h*.053]],c);
    }
  };
  for(const [x,y,h] of [[18,440,140],[65,448,104],[91,445,63],[294,503,83],[323,523,56]])pine(x,y,h,deep);
  // A single small sail gives scale to the water.
  p.polygon([[405,656],[545,656],[525,671],[427,671]],deep);
  p.line([[473,543],[473,658]],4,deep);
  p.polygon([[467,556],[419,647],[467,647]],red);
  p.polygon([[480,575],[480,647],[536,647]],paper);
  p.rect(444,677,78,5,deep);
  p.polygon([[0,686],[78,714],[104,754],[154,735],[197,788],[278,797],[344,861],[408,900],[0,900]],deep);
  p.polygon([[600,754],[548,780],[523,834],[463,849],[410,900],[600,900]],mix(deep,.84));
  pine(34,789,231,deep);pine(91,813,158,deep);pine(186,870,139,deep);pine(555,896,182,deep);
  p.polygon([[0,809],[103,842],[128,877],[235,900],[0,900]],mix(red,.88));
  p.polygon([[600,854],[528,900],[600,900]],red);
}

function fern(p: Press) {
  p.disk(330,335,233,mix(red,.25));
  p.disk(439,180,81,mix(red,.9));
  function leaf(a:Point,b:Point,w:number,c:Color) {
    const dx=b[0]-a[0],dy=b[1]-a[1], length=Math.hypot(dx,dy);
    const edge=(t:number,side:number):Point=>{
      const bend=Math.sin(t*Math.PI)*(side+.27)*w;
      return [a[0]+t*dx+bend*dy/length,a[1]+t*dy-bend*dx/length];
    };
    const sides:Point[]=[];
    for(let j=0;j<=13;j++)sides.push(edge(j/13,1));
    for(let j=12;j>0;j--)sides.push(edge(j/13,-1));
    p.polygon(sides,c);p.line([a,edge(.44,0),edge(.8,0)],Math.max(1.6,w/10),mix(paper,.82,c));
  }
  function stalk(base:Point,theta:number,length:number,turn:number,wide:number){
    const at=(t:number):Point=>polar(...base,theta+turn*t,length*t);
    p.line(Array.from({length:45},(_,i)=>at(i/44)),5,deep);
    for(let j=0;j<11;j++) {
      const t=.19+j*.069;
      for(const side of [-1,1]){
        const root=at(t+side*.011);
        const d=wide*(.33+.76*Math.sin(Math.PI*t));
        const end=polar(...root,theta+2*turn*t+side*(1.11-.52*t),d);
        leaf(root,end,d*(.15+.035*p.random()),mix(deep,.58+.42*p.random()));
      }
    }
    leaf(at(.92),polar(...at(1),theta+turn*2,62),17,deep);
  }
  stalk([268,846],-2.25,476,.23,99);
  stalk([239,836],-1.385,687,-.205,134);
  stalk([216,866],-1.063,540,.085,114);
  p.line([[134,845],[253,799],[307,746],[365,716],[439,724],[492,774]],6,red);
  for(let j=0;j<9;j++){
    const x=316+j*21,y=728+Math.pow(.29*j-1.03,2)*24;
    p.line([[x,y],[x+5,y+29]],4,deep);
    p.disk(x+6,y+38,14+p.random()*5,mix(red,.75+p.random()*.25));
  }
}

function orbit(p: Press) {
  const ring=(x:number,y:number,r:number,h:number,a:number,color:Color,width:number,from=0,to=tau)=>{
    const points:Point[]=[];
    for(let j=0;j<=180;j++){
      const t=from+(to-from)*j/180;
      const u=Math.cos(t)*r,v=Math.sin(t)*h;
      points.push([x+u*Math.cos(a)-v*Math.sin(a),y+v*Math.cos(a)+u*Math.sin(a)]);
    }
    p.line(points,width,color);
  };
  for(let i=0;i<13;i++)ring(276,420,242-i*8,318-i*9,.27,mix(deep,.23+i*.04),3,.12,4.5);
  p.disk(305,438,147,deep);p.disk(344,406,98,paper);
  p.disk(344,406,74,red);p.disk(323,377,41,mix(red,.43));
  for(let i=0;i<6;i++)ring(299,447,278-i*7,92-i*6,-.55,i%2?red:mix(red,.45),4,0,Math.PI*1.13);
  p.disk(155,170,56,red);p.disk(460,677,63,mix(deep,.78));p.disk(474,662,31,paper);
  for(let i=0;i<140;i++){
    const x=30+p.random()*540,y=35+p.random()*830;
    if(Math.hypot(x-305,y-438)<160)continue;
    if(i%9===0){p.rect(x-8,y-1,16,2,deep);p.rect(x-1,y-8,2,16,deep);}
    else p.disk(x,y,1.7+p.random()*3,i%3?deep:red);
  }
  for(let i=0;i<12;i++)p.rect(34+i*14,806,6,23+(i%3)*8,i%4?deep:red);
}

export function sampleImage(sample: Sample, width = 720): Raster {
  if (!Number.isInteger(width) || width < 96 || width > 1600)
    throw new Error("Use a sample width of 96–1600 pixels.");
  const canvas = new Press(width);
  switch (sample) {
    case "inlet": inlet(canvas); break;
    case "fern": fern(canvas); break;
    case "orbit": orbit(canvas); break;
    default: throw new Error("Unknown sample.");
  }
  return canvas.image;
}
