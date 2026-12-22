"""Render the shipped app itself in Chromium, using isolated fictional HTTP fixtures.
Requires playwright and chromium. Does not contact the production backend."""
from pathlib import Path
from datetime import datetime, timedelta, timezone
import json, os
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect
import io, subprocess, shutil, base64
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
# Fictional, code-rendered sample video for the actual Clips UI, never from a user.
SAMPLE_CLIP=subprocess.run(['ffmpeg','-loglevel','error','-loop','1','-i','pipe:0','-vf','scale=360:640','-t','2','-c:v','libvpx','-pix_fmt','yuv420p','-an','-f','webm','pipe:1'],input=SCENE,stdout=subprocess.PIPE,check=True).stdout if shutil.which('ffmpeg') else bytes()
FAKE_CAMERA='''(()=>{const c=document.createElement("canvas");c.width=1280;c.height=960;const x=c.getContext("2d");x.scale(1280/720,960/1280);let t=0;
function draw(){const g=x.createLinearGradient(0,0,0,1280);g.addColorStop(0,"#ffcf7a");g.addColorStop(.45,"#ff7a4a");g.addColorStop(.75,"#7a2d5a");g.addColorStop(1,"#1a0a1c");x.fillStyle=g;x.fillRect(0,0,720,1280);
x.fillStyle="#ffecbe";x.beginPath();x.arc(510+Math.sin(t/40)*4,340,80,0,7);x.fill();x.fillStyle="#3a1230";x.beginPath();x.moveTo(0,1280);x.lineTo(0,820);x.lineTo(160,700);x.lineTo(300,800);x.lineTo(470,640);x.lineTo(620,760);x.lineTo(720,720);x.lineTo(720,1280);x.fill();
x.fillStyle="#1a081a";x.beginPath();x.moveTo(0,1280);x.lineTo(0,980);x.lineTo(200,900);x.lineTo(380,960);x.lineTo(560,880);x.lineTo(720,940);x.lineTo(720,1280);x.fill();t++;}draw();setInterval(draw,33);
const stream=c.captureStream(30);navigator.mediaDevices.getUserMedia=async(o)=>{if(o&&o.video){await new Promise(r=>setTimeout(r,800));const media=c.captureStream(30),track=media.getVideoTracks()[0];let applied={};track.getCapabilities=()=>({focusMode:["single-shot","continuous"],pointsOfInterest:true});track.getSettings=()=>({focusMode:applied.focusMode?.exact,pointsOfInterest:applied.pointsOfInterest});track.applyConstraints=async constraints=>{applied=constraints;window.fixtureFocus=applied;};return media;}return new MediaStream();};})();'''
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'app/src/main/assets'
OUT=ROOT/'screenshots'
OUT.mkdir(exist_ok=True)
def time(minutes): return (datetime.now(timezone.utc)-timedelta(minutes=minutes)).isoformat()
def uid(n): return f'00000000-0000-4000-8000-{n:012d}'
def person(n,name,username,skin,hair,shirt,bg,style,accessory='none'):
    pets={1:('cat','#ffb547'),2:('bunny','#e9e4dc'),6:('dino','#5ee0a8')}
    pet,pc=pets.get(n,('none','#ffb547'))
    return dict(id=uid(n),display_name=name,username=username,avatar=dict(skin=skin,hair=hair,shirt=shirt,background=bg,hairStyle=style,accessory=accessory,expression='smile',pet=pet,petColor=pc))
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
    for n in ids: members.append(dict(conversation_id=c['id'],user_id=uid(n),status='accepted',invited_by=uid(1),last_read_at=time(5)))
def msg(n,chat,sender,body,mins,flick=False): return dict(id=uid(100+n),conversation_id=chats[chat]['id'],sender_id=uid(sender),body=body,kind='image' if flick else 'text',created_at=time(mins),media_path=('chat/x/y/'+str(n)+'.jpg') if flick else None,flick=flick)
messages=[
    msg(1,0,2,'Are we still meeting Friday?',34),msg(2,0,1,'Yeah! I have a new playlist for the ride.',27),
    msg(3,0,2,'Wait I need to hear this',18),msg(4,0,1,'I’ll send it later today',12),msg(5,0,2,'Okay bet! See you soon :)',3),msg(9,0,2,'',1,True),
    msg(6,1,3,'That was actually so funny',14),msg(7,2,4,'Everyone free this weekend?',4),msg(8,3,1,'Good luck at practice!',90),
]
posts=[dict(id=uid(201),author_id=uid(2),kind='moment',body='golden hour hits different',created_at=time(25),media_path='post/x/scene.png',media_kind='image'),
       dict(id=uid(202),author_id=uid(4),kind='post',body='Weekend plans? Let’s get everyone together.',created_at=time(40),media_path=None,media_kind=None),
       dict(id=uid(203),author_id=uid(3),kind='moment',body='Today was a good day.',created_at=time(55),media_path=None,media_kind=None),
       dict(id=uid(204),author_id=uid(2),kind='clip',body='Golden skies on the way home',created_at=time(3),media_path='post/x/sample.webm',media_kind='video'),
       dict(id=uid(205),author_id=uid(1),kind='clip',body='Weekend views',created_at=time(15),media_path='post/x/sample.webm',media_kind='video')]
friends=[dict(id=uid(30+n),requester=uid(1),recipient=uid(n),status='accepted',created_at=time(1000)) for n in range(2,6)]
data={'profiles':people,'friendships':friends,'blocks':[],'conversations':chats,'conversation_members':members,'posts':posts,'reactions':[dict(post_id=uid(201),user_id=uid(3)),dict(post_id=uid(204),user_id=uid(3)),dict(post_id=uid(205),user_id=uid(2))],'calls':[],'call_members':[],'comments':[dict(id=uid(501),post_id=uid(204),author_id=uid(3),body='This looks unreal!',created_at=time(2)),dict(id=uid(502),post_id=uid(205),author_id=uid(2),body='Love these colors',created_at=time(1))]}
walls={}
security_enabled=False
devices={}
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
        if parsed.path.endswith('.webm') and SAMPLE_CLIP:
            route.fulfill(status=200,headers={'access-control-allow-origin':'*'},content_type='video/webm',body=SAMPLE_CLIP);return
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
    elif p=='/rest/v1/rpc/register_text_device':
        b=json.loads(req.post_data or '{}')
        devices[b['p_id']]=dict(id=b['p_id'],user_id=uid(1),public_key=b['p_public_key'],label=b['p_label'],revoked_at=None)
        value=None
    elif p.endswith('/relay_text_policy'): value=[dict(required=True,cutover_at=time(0))] if security_enabled else []
    elif p.endswith('/relay_text_devices'):
        value=list(devices.values())
        if 'user_id' in q and q['user_id'][0].startswith('in.('):
            ids=q['user_id'][0][4:-1].split(',');value=[d for d in value if d['user_id'] in ids]
    elif p=='/rest/v1/rpc/set_chat_background':
        b=json.loads(req.post_data); cid=b['p_conversation']
        walls[cid]=dict(conversation_id=cid,background=b['p_background'],media_path=b.get('p_media_path'),updated_by=uid(1))
        value=[walls[cid]]
    elif p.endswith('/chat_backgrounds'):
        cid=q.get('conversation_id',['eq.'])[0][3:]
        value=[walls[cid]] if cid in walls else []
    elif p=='/rest/v1/rpc/relay_moderators': value=[uid(1),uid(2)]
    elif p=='/rest/v1/rpc/relay_is_moderator': value=True
    elif p=='/rest/v1/rpc/relay_is_owner': value=True
    elif p=='/rest/v1/rpc/relay_owner_id': value=uid(1)
    elif p=='/rest/v1/rpc/mod_find': value=[dict(people[3],moderator=False,banned=False)]
    elif p=='/rest/v1/rpc/mod_set_moderator': value=None
    elif p=='/rest/v1/rpc/mod_reports': value=[dict(id=uid(900),created_at=time(30),reason='Sending spam links in chats',target_kind='message',target_id=uid(901),reporter=uid(2),reporter_username='maya',target_user=uid(6),target_username='spambot99',target_banned=False)]
    elif p=='/rest/v1/rpc/mod_bans': value=[]
    elif p.startswith('/rest/v1/rpc/'): value=None
    elif p.endswith('/messages'):
        if req.method=='POST':
            row=json.loads(req.post_data or '{}')
            row['created_at']=time(0)
            messages.append(row)
            route.fulfill(status=201,headers=headers,content_type='application/json',body=json.dumps([row]));return
        rows=messages
        if q.get('conversation_id',[''])[0].startswith('eq.'): rows=[m for m in rows if m['conversation_id']==q['conversation_id'][0][3:]]
        value=sorted(rows,key=lambda m:m['created_at'],reverse=True)
    elif p.endswith('/chat_typing'):
        value=[dict(conversation_id=chats[3]['id'],user_id=uid(5))]
        cq=q.get('conversation_id',[''])[0]
        if cq.startswith('eq.'): value=[dict(conversation_id=chats[0]['id'],user_id=uid(2))] if cq[3:]==chats[0]['id'] else [x for x in value if x['conversation_id']==cq[3:]]
    else:
        value=data.get(p.rsplit('/',1)[-1],[])
        if p.endswith('/posts') and 'id' in q: value=[x for x in value if x['id']==q['id'][0][3:]]
        if p.endswith('/comments') and 'post_id' in q:
            f=q['post_id'][0]; value=[x for x in value if x['post_id']==f[3:]] if f.startswith('eq.') else [x for x in value if x['post_id'] in f[4:-1].split(',')]
        if p.endswith('/reactions') and req.method=='POST':
            data['reactions'].append(json.loads(req.post_data));value=[]
        if p.endswith('/reactions') and req.method=='DELETE':
            data['reactions'][:]=[r for r in data['reactions'] if not(r['post_id']==q.get('post_id',['eq.'])[0][3:] and r['user_id']==q.get('user_id',['eq.'])[0][3:])];value=[]
        if p.endswith('/profiles') and 'id' in q: value=[x for x in value if x['id']==q['id'][0][3:]]
        if p.endswith('/conversation_members') and 'user_id' in q: value=[x for x in value if x['user_id']==q['user_id'][0][3:]]
        if p.endswith('/conversation_members') and 'conversation_id' in q: value=[x for x in value if x['conversation_id']==q['conversation_id'][0][3:]]
    route.fulfill(status=200,headers=headers,content_type='application/json',body=json.dumps(value))
def wait_js(page,expr,timeout=15000):
    # page.wait_for_function compiles the string inside the page, which the app's CSP (no unsafe-eval) blocks.
    end=page.evaluate("Date.now()")+timeout
    while not page.evaluate(expr):
        if page.evaluate("Date.now()")>end: raise TimeoutError('Timed out waiting for: '+expr)
        page.wait_for_timeout(100)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':393,'height':846},device_scale_factor=2,is_mobile=True,has_touch=True)
    page.route('**/*',intercept)
    page.add_init_script(FAKE_CAMERA)
    page.add_init_script("try{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('relay-prefs',JSON.stringify({chatBg:'ember'}));localStorage.setItem('relay-chat-"+chats[0]['id']+"',JSON.stringify({emoji:'💛',bg:'dusk'}));localStorage.setItem('relay-chat-"+chats[1]['id']+"',JSON.stringify({emoji:'😎',pinned:1}));}}catch(e){}")
    page.on('pageerror',lambda exc:print('PAGE ERROR:',exc))
    page.goto('https://relay-screenshot.test/index.html')
    page.wait_for_selector('.auth2')
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT/'01-login.png'))
    page.locator('[data-action=auth-go][data-id=register]').click()
    assert page.locator('[name=invite_code]').count()==0
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT/'01a-signup.png'))
    page.locator('[data-action=auth-mode]').click()
    page.locator('[name=username]').fill('jamie')
    page.locator('[name=password]').fill('fictional-password')
    page.locator('#auth-form button[type=submit]').click()
    page.wait_for_selector('.screen.home')
    page.wait_for_timeout(800)
    page.screenshot(path=str(OUT/'02-chats.png'))
    page.get_by_role('button',name='Gemma AI').click()
    expect(page.locator('.gemma-screen')).to_contain_text('Gemma on Android')
    page.get_by_role('button',name='Back',exact=True).click()
    page.locator('.c2row:has(.stag2.flick) .crow-main').first.click()
    page.wait_for_selector('#message-list .flick-tile')
    # Opening an unread chat may open the Flick immediately. Capture its actual viewer
    # before closing it to exercise the composer, rather than trying to reopen a viewed Flick.
    page.wait_for_selector('.viewer img')
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT/'04-flick-viewer.png'))
    page.locator('[data-viewer=close]').click()
    page.wait_for_timeout(700)
    assert page.locator('.read-receipt').count()==1, 'Only the latest outgoing message should show a receipt'
    assert page.locator('.read-receipt').inner_text().endswith('Read')
    page.wait_for_selector('.presence-row:not([hidden])',timeout=8000)
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT/'03-chat.png'))
    expect(page.locator('.mod-duo')).to_be_visible()
    page.locator('[data-action=mod-lounge]').click()
    page.screenshot(path=str(OUT/'25-mod-lounge.png'))
    page.locator('[data-action=close-modal]').first.click()
    # Emulate IME resize with a tall chat and verify input focus pins the list bottom.
    page.set_viewport_size({'width':393,'height':510})
    page.locator('#message-list').evaluate('(el)=>{el.scrollTop=0}')
    page.locator('#message-input').focus()
    page.wait_for_timeout(650)
    wait_js(page,"(()=>{const el=document.getElementById('message-list');return el.scrollHeight-el.clientHeight-el.scrollTop<3})()")
    page.locator('#message-input').blur()
    page.set_viewport_size({'width':393,'height':846})
    page.wait_for_timeout(300)
    if page.locator('[data-viewer=close]').count(): page.locator('[data-viewer=close]').first.click();page.wait_for_timeout(500)
    page.locator('#message-input').fill('')
    page.locator('#message-input').type('hey @')
    page.wait_for_selector('#mention-picker .mention-option')
    page.wait_for_timeout(250)
    page.screenshot(path=str(OUT/'20-mentions.png'))
    page.locator('#mention-picker .mention-option').last.click()
    page.wait_for_timeout(200)
    page.locator('#message-input').fill('')
    page.locator('#message-input').blur()
    page.locator('[data-action=chat-style]').first.click()
    page.wait_for_selector('.walls')
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT/'13-chat-style.png'))
    page.locator('[data-action=set-wall][data-id="'+chats[0]['id']+'|violet"]').click()
    page.wait_for_selector('.chat-wall.wall-violet',state='attached')
    assert walls[chats[0]['id']]['background']=='violet'
    # The other participant changes it; normal polling must update the open chat.
    walls[chats[0]['id']]=dict(conversation_id=chats[0]['id'],background='mint',media_path=None,updated_by=uid(2))
    page.wait_for_selector('.chat-wall.wall-mint',state='attached',timeout=12000)
    page.locator('[data-action=close-modal]').first.click()
    page.wait_for_timeout(300)
    page.get_by_role('button',name='Back',exact=True).click()
    page.locator('[data-action=tab][data-id=clips]').click()
    page.wait_for_selector('.clips-screen')
    page.wait_for_selector('.clip-card')
    if SAMPLE_CLIP: wait_js(page,"document.querySelector('.clip-card video').readyState>=2")
    else:
        # If the runner lacks ffmpeg, use the code-rendered scene as the video element's poster.
        page.locator('.clip-card video').first.evaluate("(v,p)=>{v.poster=p;v.closest('.clip-card').querySelector('.clip-loading').hidden=true}",'data:image/png;base64,'+base64.b64encode(SCENE).decode())
    page.locator('.clip-like').first.click()
    expect(page.locator('.clip-like').first).to_have_attribute('aria-pressed','true')
    page.wait_for_timeout(750)
    page.screenshot(path=str(OUT/'21-clips.png'))
    page.locator('[data-action=clip-comments]').first.click()
    expect(page.get_by_role('dialog')).to_contain_text('This looks unreal!')
    page.screenshot(path=str(OUT/'22-clip-comments.png'))
    page.locator('[data-action=close-modal]').first.click()
    page.locator('[data-action=clip-share]').first.click()
    expect(page.get_by_role('dialog')).to_contain_text('Friday crew')
    page.screenshot(path=str(OUT/'23-share-clip.png'))
    page.locator('[data-action=close-modal]').first.click()
    page.get_by_role('button',name='Activity',exact=True).click()
    expect(page.locator('.activity-screen')).to_contain_text('Love these colors')
    page.screenshot(path=str(OUT/'24-activity.png'))
    page.locator('.capbtn').click()
    page.wait_for_selector('.camera-msg')
    expect(page.locator('#camera-video')).to_have_css('visibility','hidden')
    expect(page.locator('.shutter-big')).to_be_disabled()
    page.wait_for_selector('.camera-preview.ready',timeout=15000)
    expect(page.locator('#camera-video')).to_have_css('object-fit','cover')
    expect(page.locator('.shutter-big')).to_be_enabled()
    # Double-tap on the live viewfinder switches cameras; zoom controls do not.
    was_front=page.locator('#camera-video.mirror').count()>0
    page.locator('.camera-preview').dblclick(position={'x':130,'y':240})
    page.wait_for_selector('.camera-preview.ready',timeout=15000)
    assert (page.locator('#camera-video.mirror').count()>0)!=was_front
    page.locator('#zoom-in').click()
    expect(page.locator('#zoom-value')).to_have_text('1.5×')
    assert page.locator('#camera-video').evaluate('(v)=>Math.abs(new DOMMatrix(getComputedStyle(v).transform).a)')==1.5
    page.locator('#zoom-in').click()
    expect(page.locator('#zoom-value')).to_have_text('2×')
    page.locator('.camera-preview').click(position={'x':130,'y':240})
    wait_js(page,"window.fixtureFocus?.pointsOfInterest?.length===1")
    expect(page.locator('.camera-focus-ring')).to_be_visible()
    assert page.evaluate('window.fixtureFocus.focusMode.exact')=='single-shot'
    # A real two-contact gesture cannot be mistaken for a double-tap.
    cdp=page.context.new_cdp_session(page)
    def touch(kind,points):
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(points)]})
    touch('touchStart',[(145,325),(245,325)])
    touch('touchMove',[(120,325),(270,325)])
    touch('touchEnd',[])
    expect(page.locator('#zoom-value')).to_have_text('3×')
    assert (page.locator('#camera-video.mirror').count()>0)!=was_front
    cdp.detach()
    page.locator('#zoom-value').click()
    expect(page.locator('#zoom-value')).to_have_text('1×')
    page.wait_for_timeout(600)
    page.screenshot(path=str(OUT/'05-camera.png'))
    page.locator('.shutter-big').click()
    page.wait_for_selector('.share-sheet')
    preview=page.locator('.share-preview img')
    expect(preview).to_be_visible()
    assert preview.evaluate('(img)=>img.naturalHeight>img.naturalWidth')
    page.locator('.pick').first.click()
    page.locator('.moment-toggle').click()
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT/'06-send-flick.png'))
    page.get_by_role('button',name='Back',exact=True).click()
    before=page.locator('#relay-dock').bounding_box()
    page.locator('.tab[data-id=moments]').click()
    page.wait_for_selector('.masonry')
    after=page.locator('#relay-dock').bounding_box()
    assert abs(before['y']-after['y'])<2, (before,after)
    page.wait_for_timeout(800)
    page.screenshot(path=str(OUT/'07-moments.png'))
    page.locator('.tab[data-id=profile]').click()
    page.wait_for_selector('.hero')
    page.wait_for_timeout(900)
    page.screenshot(path=str(OUT/'08-you.png'))
    page.locator('.hero-btns [data-action=avatar-editor]').click()
    page.wait_for_selector('.av-stage')
    page.locator('[data-action=avatar-section][data-id=hairStyle]').click()
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT/'09-avatar.png'))
    page.locator('[data-action=avatar-section][data-id=pet]').click()
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT/'16-pets.png'))
    page.get_by_role('button',name='Back',exact=True).click()
    page.locator('.tab[data-id=friends]').click()
    page.wait_for_selector('#people-q')
    page.locator('#people-q').fill('ma')
    page.wait_for_selector('.person-row')
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT/'10-search.png'))
    page.locator('.person-main').first.click()
    page.wait_for_selector('.person .pf-hero')
    page.wait_for_timeout(900)
    page.screenshot(path=str(OUT/'11-profile.png'))
    page.wait_for_timeout(400)
    for _ in range(3):
        if page.locator('#relay-dock:not([hidden]) [data-id=chats]').count(): break
        page.locator('[data-action=back]').first.click();page.wait_for_timeout(400)
    page.locator('.tabbar [data-id=chats]').click()
    page.wait_for_selector('.screen.home')
    page.wait_for_timeout(3500)
    page.screenshot(path=str(OUT/'02-chats.png'))
    box=page.locator('.tabbar [data-id=moments]').bounding_box()
    page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);page.mouse.down();page.wait_for_timeout(700);page.mouse.up()
    page.wait_for_selector('.launch-grid')
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT/'15-launch.png'))
    page.locator('[data-action=close-modal]').first.click()
    page.locator('.tab[data-id=profile]').click()
    page.wait_for_selector('.hero')
    page.locator('[data-action=settings]').first.click()
    page.wait_for_selector('.plus-card')
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT/'14-relay-plus.png'))
    page.locator('.s-row[data-action=settings-page][data-id=mod]').click()
    page.wait_for_selector('.mod-report')
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT/'19-mod-tools.png'))
    page.locator('[data-action=mod-tab][data-id=users]').click()
    page.locator('#mod-find-form input').fill('jordan')
    page.locator('#mod-find-form button').click()
    expect(page.get_by_role('button',name='Make mod')).to_be_visible()
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_role('button',name='Make mod').click()
    expect(page.get_by_role('button',name='Remove mod')).to_be_visible()
    page.locator('[data-action=back]').first.click()
    page.wait_for_selector('.s-profile')
    page.locator('.s-row[data-action=settings-page][data-id=look]').click()
    page.wait_for_selector('.look-preview')
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT/'18-look-and-feel.png'))
    page.locator('[data-action=back]').first.click()
    page.wait_for_selector('.s-profile')
    # Exercise actual browser WebCrypto and IndexedDB after the normal interface captures.
    security_enabled=True
    page.reload()
    page.wait_for_selector('.screen.home')
    peer=page.evaluate("""async user=>{window.fixturePeer=await RelayTextCrypto.makeDevice(user);
      const d=window.fixturePeer;return {id:d.id,user_id:d.user_id,public_key:d.public_key,label:'Fixture peer',revoked_at:null}}""",uid(2))
    devices[peer['id']]=peer
    page.locator('.c2row:has(.stag2.flick) .crow-main').first.click()
    page.wait_for_selector('#message-input')
    assert page.locator('.text-security-bar').count()==0
    page.locator('#message-input').fill('fixture encrypted hello')
    with page.expect_response(lambda res: res.request.method=='POST' and '/rest/v1/messages' in res.url, timeout=20000) as sent_response:
        page.locator('#message-form button[type=submit]').click()
        expect(page.locator("#message-list")).to_contain_text("fixture encrypted hello",timeout=2000)
        expect(page.locator('#message-input')).to_have_value('')
    assert sent_response.value.ok
    expect(page.locator("#message-list")).to_contain_text("fixture encrypted hello",timeout=20000)
    sent=next(m for m in reversed(messages) if m.get('e2ee'))
    assert sent['body']=='Encrypted message' and 'fixture encrypted hello' not in json.dumps(sent)
    sender=devices[sent['e2ee_sender']]
    decoded=page.evaluate("async ([m,s])=>RelayTextCrypto.openText(m,m.e2ee,window.fixturePeer,s)",[sent,sender])
    assert decoded=='fixture encrypted hello'
    page.screenshot(path=str(OUT/'17-encrypted-chat.png'))
    # Native Gemma UI contract fixture; actual MediaPipe inference is a physical Android test.
    page.get_by_role('button',name='Back',exact=True).click()
    page.evaluate("""() => {let status={phase:'missing',busy:false};
      window.RelayNative={gemmaStatus:()=>JSON.stringify(status),installGemma:accepted=>{if(!accepted)return false;status={phase:'ready',busy:false};return true;},askGemma:(requestId,q)=>{status={phase:'ready',busy:false,requestId,result:'Fixture reply'};return true;},clearGemmaResult:()=>{delete status.result;delete status.requestId;}};}""")
    page.get_by_role('button',name='Gemma AI').click()
    expect(page.locator('.gemma-screen')).to_contain_text('555 MB')
    page.locator('#gemma-confirm').check()
    page.get_by_role('button',name='Download 555 MB').click()
    page.wait_for_selector('#gemma-input')
    page.locator('#gemma-input').fill('Hello fixture')
    page.get_by_role('button',name='Send to Gemma').click()
    expect(page.locator('.gemma-messages')).to_contain_text('Fixture reply')
    page.get_by_role('button',name='Back',exact=True).click()
    page.get_by_role('button',name='Remove Gemma from recent chats').click()
    expect(page.get_by_role('button',name='Gemma AI')).to_be_visible()
    page.evaluate("window.RelayUpdateAvailable({build:42,current:41,size:4404019,notes:'• New: search people by name\\n• Public profiles with bios and photos\\n• Way more avatar options\\n• In-app updates'})")
    page.wait_for_selector('.update-screen')
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT/'12-update.png'))
    browser.close()
print('Captured screenshots:', ', '.join(x.name for x in sorted(OUT.glob('*.png'))))

