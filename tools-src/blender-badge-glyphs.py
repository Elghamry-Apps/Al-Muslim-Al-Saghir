import uharfbuzz as hb, json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import BasePen
F='Amiri-1.000/Amiri-Bold.ttf'
data=open(F,'rb').read();face=hb.Face(data);font=hb.Font(face)
buf=hb.Buffer();buf.add_str('الله');buf.guess_segment_properties();hb.shape(font,buf,{})
tt=TTFont(F);gs=tt.getGlyphSet();order=tt.getGlyphOrder()
class Flat(BasePen):
  def __init__(s,gs,dx,dy):super().__init__(gs);s.c=[];s.cur=None;s.dx=dx;s.dy=dy
  def _moveTo(s,p):s.cur=[self_t(p,s)];s.c.append(s.cur)
  def _lineTo(s,p):s.cur.append(self_t(p,s))
  def _curveToOne(s,p1,p2,p3):
    p0=s._getCurrentPoint()
    for i in range(1,9):
      t=i/8;x=(1-t)**3*p0[0]+3*(1-t)**2*t*p1[0]+3*(1-t)*t*t*p2[0]+t**3*p3[0];y=(1-t)**3*p0[1]+3*(1-t)**2*t*p1[1]+3*(1-t)*t*t*p2[1]+t**3*p3[1]
      s.cur.append(self_t((x,y),s))
  def _qCurveToOne(s,p1,p2):
    p0=s._getCurrentPoint()
    for i in range(1,7):
      t=i/6;x=(1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0];y=(1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]
      s.cur.append(self_t((x,y),s))
  def _closePath(s):pass
def self_t(p,s):return (p[0]+s.dx,p[1]+s.dy)
contours=[];x=0
for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
  g=order[info.codepoint];pen=Flat(gs,x+pos.x_offset,pos.y_offset);gs[g].draw(pen);contours+=pen.c;x+=pos.x_advance
xs=[p[0] for c in contours for p in c];ys=[p[1] for c in contours for p in c]
cx=(min(xs)+max(xs))/2;cy=(min(ys)+max(ys))/2;sc=1/(max(xs)-min(xs))
contours=[[((px-cx)*sc,(py-cy)*sc) for px,py in c] for c in contours]
json.dump(contours,open('allah.json','w'));print(len(contours),max(xs)-min(xs),max(ys)-min(ys))
