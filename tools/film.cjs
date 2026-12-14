// Run from the parent of F1_workshop after capturing the isolated project preview.
const fs=require('fs'),path=require('path'),{execFileSync:run}=require('child_process');
const ff=process.env.FFMPEG||'ffmpeg',cwd='work/movie';fs.mkdirSync(cwd,{recursive:true});
const scenes=[
 ['intro','序章','十盒 F1 收藏卡，究竟值不值得做？','十盒，F 一收藏卡，究竟值不值得做？'],
 ['capture/000224','从一张表开始','先把试算和真金白银分开，再写入核算规则。'],
 ['capture/000444','搭建工作台','接着把采购、订单和结算连起来，每一笔都能追溯。'],
 ['cover','经营总览','打开本地工作台，先看预算，别急着进货。'],
 ['plan','核算成本','每盒二百二十英镑，按实际汇率换算，再填扣费与运费。'],
 ['scene1','定价','十盒全部卖完，每盒约 ¥2,027 才能保本。','十盒全部卖完，每盒约两千零二十七元，才能保本。'],
 ['cash','现金回笼','按 ¥2,580 成交，第八盒结清才能收回投入。','按两千五百八十元成交，第八盒结清才能收回投入。'],
 ['market','查验行情','挂牌和已售分开看，盒封不同的价格也不能混用。'],
 ['receipt','采购入库','以演示账为例，按小票入库，附上购买凭证。'],
 ['orders','订单管理','未付款也会占库存。先看待发货，再追踪结款。'],
 ['bill','结算检查','填入实际到账。发现差额，核对后再确认利润。'],
 ['ads','广告归因','这里花了 150 元，获得两位新客，每位成本 75 元。','这里花了一百五十元，获得两位新客，每位成本七十五元。'],
 ['pnl','财务复盘','利润已经转正，现金却仍是负数，因为余货还占着钱。'],
 ['cards','单卡盈亏','收卡和拆盒分开记。大额卡即使成交，也要等净到账。'],
 ['backup','两人交接','换电脑前先备份，另一台恢复后再继续记账。'],
 ['scene3','开卖之前','先核实经营资格与真实买价，再决定是否投入。']
];
const encode=args=>run(ff,['-y','-hide_banner','-loglevel','error',...args],{stdio:'inherit'});
let total=0,srt='',list='',script='# CAMELOT 短片分镜\n\n镜头使用项目开发逐秒记录和工作台实拍画面。演示订单均为虚构。城堡演示模式不显示角色立绘。\n\n';
const timestamp=t=>new Date(t*1000).toISOString().slice(11,23).replace('.',',');
const assTime=t=>'0:'+String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0');
for(let i=0;i<scenes.length;i++){
 const [im,name,line,voice]=scenes[i],file=cwd+'/'+i,ii=String(i+1).padStart(2,'0');
 run('say',['-v','Tingting','-r','249','-o',file+'.aiff',voice||line]);
 let dur=+run('afinfo',[file+'.aiff']).toString().match(/estimated duration: ([\d.]+)/)[1];
 let frames=Math.ceil((dur+.68)*24),len=frames/24,stop=assTime(len-.04);
 srt+=ii+'\n'+timestamp(total+.2)+' --> '+timestamp(total+len-.15)+'\n'+line+'\n\n';
 script+='- '+timestamp(total).slice(3,8)+'　**'+name+'**　'+line+'\n';
 const tag=(i>=7&&i<=13)?'    /    虚构演示':i>2&&i<7?'    /    预算情景':'';
 fs.writeFileSync(file+'.ass',`[Script Info]
ScriptType: v4.00+
PlayResX: 1600
PlayResY: 900
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Body,Hiragino Sans GB,41,&H00FFFFFF,&H00FFFFFF,&H00150703,&H00150703,-1,0,0,0,100,100,1,0,1,1.2,0,2,20,20,36,1
Style: Head,Hiragino Sans GB,27,&H009FDCFF,&H009FDCFF,&H00150703,&H00150703,-1,0,0,0,100,100,2,0,1,0,0,7,20,20,20,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 1,0:00:00.00,${stop},Head,,0,0,0,,{\\move(-240,23,50,23,0,340)\\fad(160,180)}${ii}   /   ${name}${tag}
Dialogue: 1,0:00:00.10,${stop},Body,,0,0,0,,{\\move(800,890,800,861,100,390)\\fad(200,170)}${line}`);
 const input='work/'+(im.includes('/')?im:'shots/'+im)+'.jpg';
 let dir=i%2===0?'1.0+0.065*on/'+frames:'1.065-0.065*on/'+frames;
 let focus=['bill','receipt','plan','backup'].includes(im)?.94:.5;
 const v="scale=3200:1800,zoompan=z='"+dir+"':x='(iw-iw/zoom)*"+focus+"':y='(ih-ih/zoom)*0.47':d="+frames+":s=1600x900:fps=24,drawbox=x=0:y=0:w=iw:h=72:color=0x061327@.93:t=fill,drawbox=x=0:y=785:w=iw:h=115:color=0x031026@.94:t=fill,drawbox=x=0:y=783:w="+Math.round((i+1)*1600/scenes.length)+":h=3:color=0xf4d094:t=fill,ass="+file+".ass,fade=t=in:d=0.21,fade=t=out:st="+(len-.19)+":d=.18".replace('=.18','=0.18')+",format=yuv420p";
 encode(['-i',input,'-vf',v,'-an','-c:v','libx264','-preset','veryfast','-crf','18','-threads','5',file+'.mp4']);
 encode(['-i',file+'.aiff','-af','adelay=240,apad','-t',String(len),'-ar','44100','-ac','1',file+'.wav']);
 total+=len;list+="file '"+i+".mp4'\n";console.log(ii,name,len);
}
fs.writeFileSync(cwd+'/v.txt',list);fs.writeFileSync(cwd+'/a.txt',list.replaceAll('.mp4','.wav'));
encode(['-f','concat','-safe','0','-i',cwd+'/v.txt','-c','copy',cwd+'/master.mp4']);
encode(['-f','concat','-safe','0','-i',cwd+'/a.txt',cwd+'/voice.wav']);
const rate=22050,buf=Buffer.alloc(Math.ceil(rate*total)*2),notes=[[50,57,62,65,69],[46,53,58,62,65],[41,48,57,60,65],[48,55,60,64,67]];
for(let j=0;j<buf.length/2;j++){
 const t=j/rate,n=notes[Math.floor(t/4)%4],q=t%4;
 const wave=m=>Math.sin(6.283185*440*Math.pow(2,(m-69)/12)*t);
 let tone=(wave(n[0])+wave(n[1])+wave(n[2]))*.013*Math.sin(q*Math.PI/4);
 tone+=wave(n[[2,4,3,4,2,3,1,3][Math.floor(q*2)]]+12)*Math.exp(-7*(q%.5))*.027*Math.min(1,(q%.5)*100);
 buf.writeInt16LE(Math.round(32767*tone*Math.min(t,1,(total-t)/2)),2*j);
}
fs.writeFileSync(cwd+'/bed.pcm',buf);
encode(['-i',cwd+'/master.mp4','-i',cwd+'/voice.wav','-f','s16le','-ar',String(rate),'-ac','1','-i',cwd+'/bed.pcm','-filter_complex','[1:a]loudnorm=I=-16:TP=-1.8:LRA=9,aresample=44100[a];[2:a]volume=0.56[b];[a][b]amix=inputs=2:normalize=0,alimiter=limit=0.95[out]','-map','0:v','-map','[out]','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart','F1_workshop/docs/Camelot.mp4']);
fs.writeFileSync('F1_workshop/docs/Camelot.srt',srt);fs.writeFileSync('F1_workshop/docs/STORYBOARD.md',script);console.log(total);
