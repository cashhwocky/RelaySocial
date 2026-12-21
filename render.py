"""Render the shipped app itself in Chromium, using isolated fictional HTTP fixtures.
Requires playwright and chromium. Does not contact the production backend."""
from pathlib import Path
from datetime import datetime, timedelta, timezone
import json, os
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
import io
from PIL import Image, ImageDraw, ImageFilter
def scene_png():
    w,h=720,1280;im=Image.new('RGB',(w,h));d=ImageDraw.Draw(im)
    for y in range(h):
        t=y/h;c=(int(255-120*t),int(190-150*t),int(110-40*t)) if t<.6 else (int(135-110*(t-.6)/.4),int(40-25*(t-.6)/.4),int(70-40*(t-.6)/.4))
        d.line([(0,y),(w,y)],fill=c)
    d.ellipse([430,260,590,420],fill=(255,236,190))
    d.polygon([(0,1280),(0,820),(160,700),(300,800),(470,640),(620,760),(720,720),(720,1280)],fill=(58,18,48))
    d.polygon([(0,1280),(0,980),(200,900),(380,960),(560,880),(720,940),(720,1280)],fill=(26,8,26))
    b=io.BytesIO();im.filter(ImageFilter.GaussianBlur(1)).save(b,'PNG');return b.getvalue()
SCENE=scene_png()
FAKE_CAMERA='''(()=>{const c=document.createElement("canvas");c.width=720;c.height=1280;const x=c.getContext("2d");let t=0;
function draw(){const g=x.createLinearGradient(0,0,0,1280);g.addColorStop(0,"#ffcf7a");g.addColorStop(.45,"#ff7a4a");g.addColorStop(.75,"#7a2d5a");g.addColorStop(1,"#1a0a1c");x.fillStyle=g;x.fillRect(0,0,720,1280);
x.fillStyle="#ffecbe";x.beginPath();x.arc(510+Math.sin(t/40)*4,340,80,0,7);x.fill();x.fillStyle="#3a1230";x.beginPath();x.moveTo(0,1280);x.lineTo(0,820);x.lineTo(160,700);x.lineTo(300,800);x.lineTo(470,640);x.lineTo(620,760);x.lineTo(720,720);x.lineTo(720,1280);x.fill();
x.fillStyle="#1a081a";x.beginPath();x.moveTo(0,1280);x.lineTo(0,980);x.lineTo(200,900);x.lineTo(380,960);x.lineTo(560,880);x.lineTo(720,940);x.lineTo(720,1280);x.fill();t++;}draw();setInterval(draw,33);
const stream=c.captureStream(30);navigator.mediaDevices.getUserMedia=async(o)=>{if(o&&o.video)return c.captureStream(30);return new MediaStream();};})();'''
ROOT=Path(__file__).resolve().parent
ASSETS=ROOT/'public'
OUT=ROOT/'screenshots'
OUT.mkdir(exist_ok=True)
def time(minutes): return (datetime.now(timezone.utc)-timedelta(minutes=minutes)).isoformat()
def uid(n): return f'00000000-0000-4000-8000-{n:012d}'
def person(n,name,username,skin,hair,shirt,bg,style,accessory='none'):
    return dict(id=uid(n),display_name=name,username=username,avatar=dict(skin=skin,hair=hair,shirt=shirt,background=bg,hairStyle=style,accessory=accessory,expression='smile'))
people=[
    person(1,'Jamie','jamie','#c68e6a','#332424','#a68df2','#594674','wave'),
    person(2,'Maya','maya','#a66847','#17151a','#ef9bbc','#875069','bun'),
    person(6,'Marcus','marcus_j','#70452e','#17151a','#3c8cff','#2d3d6b','afro'),
    person(3,'Jordan','jordan','#e5b28b','#704434','#6eadd7','#405d82','side','glasses'),
    person(4,'Riley','riley','#70452e','#17151a','#85cbb1','#427765','curls'),
    person(5,'Casey','casey','#f4d4b3','#d7b884','#f0c16f','#8c6944','crop'),
]
chats=[dict(id=uid(10+n),owner=uid(1),kind='group' if n==3 else 'direct',name='Friday crew' if n==3 else '',created_at=time(1440)) for n in range(1,5)]
members=[]
for c,ids in zip(chats,[[1,2],[1,3],[1,2,3,4],[1,5]]):
    for n in ids: members.append(dict(conversation_id=c['id'],user_id=uid(n),status='accepted',invited_by=uid(1),last_read_at=time(70)))
def msg(n,chat,sender,body,mins,flick=False): return dict(id=uid(100+n),conversation_id=chats[chat]['id'],sender_id=uid(sender),body=body,kind='image' if flick else 'text',created_at=time(mins),media_path=('chat/x/y/'+str(n)+'.jpg') if flick else None,flick=flick)
messages=[
    msg(1,0,2,'Are we still meeting Friday?',34),msg(2,0,1,'Yeah! I have a new playlist for the ride.',27),
    msg(3,0,2,'Wait I need to hear this',18),msg(4,0,1,'I’ll send it later today',12),msg(5,0,2,'Okay bet! See you soon :)',3),msg(9,0,2,'',1,True),
    msg(6,1,3,'That was actually so funny',14),msg(7,2,4,'Everyone free this weekend?',4),msg(8,3,1,'Good luck at practice!',90),
]
posts=[dict(id=uid(201),author_id=uid(2),kind='moment',body='golden hour hits different',created_at=time(25),media_path='post/x/scene.png',media_kind='image'),
       dict(id=uid(202),author_id=uid(4),kind='post',body='Weekend plans? Let’s get everyone together.',created_at=time(40),media_path=None,media_kind=None),
       dict(id=uid(203),author_id=uid(3),kind='moment',body='Today was a good day.',created_at=time(55),media_path=None,media_kind=None)]
friends=[dict(id=uid(30+n),requester=uid(1),recipient=uid(n),status='accepted',created_at=time(1000)) for n in range(2,6)]
data={'profiles':people,'friendships':friends,'blocks':[],'conversations':chats,'conversation_members':members,'posts':posts,'reactions':[dict(post_id=uid(201),user_id=uid(3))],'calls':[],'call_members':[],'comments':[]}
session=dict(access_token='fixture-token',refresh_token='fixture-refresh',expires_in=3600,expires_at=int(datetime.now().timestamp())+3600,user={'id':uid(1)})
def intercept(route):
    req=route.request
    parsed=urlparse(req.url)
    if parsed.hostname=='relay-screenshot.test':
        f=ASSETS/(parsed.path.lstrip('/') or 'index.html')
        if f.is_file(): route.fulfill(path=str(f))
        else: route.fulfill(status=404)
        return
    if parsed.hostname=='czvuyxdbbzradtpfhojr.supabase.co' and parsed.path.startswith('/storage/v1/object'):
        route.fulfill(status=200,headers={'access-control-allow-origin':'*'},content_type='image/png',body=SCENE);return
    if parsed.hostname!='czvuyxdbbzradtpfhojr.supabase.co':
        route.abort();return
    headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS','access-control-allow-headers':'*'}
    if req.method=='OPTIONS': route.fulfill(status=204,headers=headers);return
    p=parsed.path; q=parse_qs(parsed.query)
    if p=='/auth/v1/user': value=session['user']
    elif p.startswith('/auth/v1/token'): value=session
    elif p=='/rest/v1/rpc/search_profiles':
        qq=json.loads(req.post_data or '{}').get('p_query','').lower(); value=[x for x in people[1:] if qq in x['username'] or qq in x['display_name'].lower()]
    elif p=='/rest/v1/rpc/get_profile':
        uidq=json.loads(req.post_data or '{}').get('p_user'); x=next((x for x in people if x['id']==uidq),None)
        value=dict(x,bio='matcha addict 🍵 · film photos · DM for playlists',friends=128,photos=[dict(id=uid(400+i),media_path=f'profile/x/{i}.png',created_at=time(60*i)) for i in range(1,7)]) if x else None
    elif p=='/rest/v1/rpc/my_sparks': value=[dict(conversation_id=chats[0]['id'],days=87,ends_soon=False),dict(conversation_id=chats[3]['id'],days=3,ends_soon=True)]
    elif p.startswith('/rest/v1/rpc/'): value=None
    elif p.endswith('/messages'):
        rows=messages
        if q.get('conversation_id',[''])[0].startswith('eq.'): rows=[m for m in rows if m['conversation_id']==q['conversation_id'][0][3:]]
        value=sorted(rows,key=lambda m:m['created_at'],reverse=True)
    else:
        value=data.get(p.rsplit('/',1)[-1],[])
        if p.endswith('/profiles') and 'id' in q: value=[x for x in value if x['id']==q['id'][0][3:]]
    route.fulfill(status=200,headers=headers,content_type='application/json',body=json.dumps(value))

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None, headless=True,args=['--no-sandbox'])
    iphone=dict(p.devices['iPhone 13']);iphone.pop('default_browser_type',None)
    # All network calls are intercepted against public app assets and fictional data.
    safari=browser.new_context(**iphone,service_workers='block')
    page=safari.new_page();page.route('**/*',intercept)
    page.on('pageerror',lambda exc:print("PAGE ERROR:",exc))
    page.goto('https://relay-screenshot.test/')
    page.wait_for_selector('#relay-ios-gate',state='visible')
    assert page.locator('#app').get_attribute('aria-hidden')=='true'
    page.screenshot(path=str(OUT/'01-install.png'),animations='disabled')
    safari.close()
    installed=browser.new_context(**iphone,service_workers='block')
    installed.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})")
    page=installed.new_page();page.route('**/*',intercept)
    page.on('pageerror',lambda exc:print("PAGE ERROR:",exc))
    page.goto('https://relay-screenshot.test/')
    page.wait_for_selector('.auth2')
    assert page.locator('#relay-ios-gate').count()==0
    page.screenshot(path=str(OUT/'02-welcome.png'),animations='disabled')
    page.locator('[data-action=auth-go][data-id=login]').click()
    page.locator('[name=username]').fill('jamie')
    page.locator('[name=password]').fill('fictional-password')
    page.locator('#auth-form button[type=submit]').click()
    page.wait_for_selector('.screen.home')
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT/'03-chats.png'),animations='disabled')
    page.locator('.hot').first.click()
    page.wait_for_selector('#message-list .flick-tile')
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT/'04-chat.png'),animations='disabled')
    import base64
    previews=[('Open in Safari','01-install.png'),('After adding to Home Screen','02-welcome.png'),('Chats','03-chats.png'),('Conversation','04-chat.png')]
    cards=[]
    for label,file in previews:
        image=base64.b64encode((OUT/file).read_bytes()).decode()
        cards.append(f'<section><h2>{label}</h2><div class="phone"><img src="data:image/png;base64,{image}" alt="{label}"></div></section>')
    sheet=browser.new_page(viewport={'width':1760,'height':1050},device_scale_factor=1)
    sheet.set_content('<!doctype html><html><style>*{box-sizing:border-box}body{margin:0;background:#161020;color:#f5ecfb;font:18px system-ui,sans-serif;padding:32px}header{font-weight:800;font-size:34px;margin-bottom:24px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}h2{font-size:18px;font-weight:650;margin:0 0 14px}.phone{border:2px solid #6b5d7d;border-radius:28px;overflow:hidden;background:#0f0818;box-shadow:0 12px 25px #0006}.phone img{width:100%;display:block}p{color:#bfb4cb;font-size:15px;margin-top:18px}</style><header>Relay Social on iPhone</header><main>'+''.join(cards)+'</main><p>Actual Relay web client · iPhone viewport emulation · fictional test accounts</p></html>')
    sheet.screenshot(path=str(OUT/'Relay-iPhone-preview.png'),full_page=True,animations='disabled')
    browser.close()
print('Rendered iPhone screens:',', '.join(x.name for x in sorted(OUT.glob('*.png'))))
