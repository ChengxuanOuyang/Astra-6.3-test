from pathlib import Path
import subprocess,json,bisect
out=Path('../outputs/Astra/docs/process.mp4')
sample=list(sorted(Path('frames').glob('*.jpg')))
# Keep every development sample, then show the interaction take in real time.
with open('process.txt','w') as f:
 for p in sample:
  f.write(f"file '{p}'\nduration 0.60\n")
 take=json.load(open('takes.json'))['frames']
 for j,(t,*_) in enumerate(take):
  dt=(take[j+1][0]-t if j+1<len(take) else 100)
  f.write(f"file 'live/{j+1}.jpg'\nduration {dt/1000:.4f}\n")
subprocess.run(['./ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i','process.txt','-vf','fps=25,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','21','-movflags','+faststart',str(out)],check=True)
