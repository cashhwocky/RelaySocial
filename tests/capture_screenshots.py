"""Render the shipped app itself in Chromium, using isolated fictional HTTP fixtures.
Requires playwright and chromium. Does not contact the production backend."""
from pathlib import Path
from datetime import datetime, timedelta, timezone
import json, os
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'app/src/main/assets'
OUT=ROOT/'screenshots'
OUT.mkdir(exist_ok=True)
def time(minutes): return (datetime.now(timezone.utc)-timedelta(minutes=minutes)).isoformat()
def uid(n): return f'00000000-0000-4000-8000-{n:012d}'
def person(n,name,username,skin,hair,shirt,bg,style,accessory='none'):
    return dict(id=uid(n),display_name=name,username=username,avatar=dict(skin=skin,hair=hair,shirt=shirt,background=bg,hairStyle=style,accessory=accessory,expression='smile'))
people=[
    person(1,'Jamie','jamie','#c68e6a','#332424','#a68df2','#594674','wave'),
    person(2,'Maya','maya','#a66847','#17151a','#ef9bbc','#875069','bun'),
    person(3,'Jordan','jordan','#e5b28b','#704434','#6eadd7','#405d82','side','glasses'),
    person(4,'Riley','riley','#70452e','#17151a','#85cbb1','#427765','curls'),
    person(5,'Casey','casey','#f4d4b3','#d7b884','#f0c16f','#8c6944','crop'),
]
chats=[dict(id=uid(10+n),owner=uid(1),kind='group' if n==3 else 'direct',name='Friday crew' if n==3 else '',created_at=time(1440)) for n in range(1,5)]
members=[]
for c,ids in zip(chats,[[1,2],[1,3],[1,2,3,4],[1,5]]):
    for n in ids: members.append(dict(conversation_id=c['id'],user_id=uid(n),status='accepted',invited_by=uid(1),last_read_at=time(70)))
def msg(n,chat,sender,body,mins): return dict(id=uid(100+n),conversation_id=chats[chat]['id'],sender_id=uid(sender),body=body,kind='text',created_at=time(mins),media_path=None)
messages=[
    msg(1,0,2,'Are we still meeting Friday?',34),msg(2,0,1,'Yeah! I have a new playlist for the ride.',27),
    msg(3,0,2,'Wait I need to hear this',18),msg(4,0,1,'I’ll send it later today',12),msg(5,0,2,'Okay bet! See you soon :)',2),
    msg(6,1,3,'That was actually so funny',14),msg(7,2,4,'Everyone free this weekend?',4),msg(8,3,1,'Good luck at practice!',90),
]
posts=[dict(id=uid(201),author_id=uid(2),kind='moment',body='Finally finished my playlist 🎧',created_at=time(25),media_path=None,media_kind=None),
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
    if parsed.hostname!='czvuyxdbbzradtpfhojr.supabase.co':
        route.abort();return
    headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS','access-control-allow-headers':'*'}
    if req.method=='OPTIONS': route.fulfill(status=204,headers=headers);return
    p=parsed.path; q=parse_qs(parsed.query)
    if p=='/auth/v1/user': value=session['user']
    elif p.startswith('/auth/v1/token'): value=session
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
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':393,'height':846},device_scale_factor=2,is_mobile=True,has_touch=True)
    page.route('**/*',intercept)
    page.on('pageerror',lambda exc:print('PAGE ERROR:',exc))
    page.goto('https://relay-screenshot.test/index.html')
    page.wait_for_selector('#auth-form')
    page.screenshot(path=str(OUT/'01-login.png'))
    page.locator('[data-action=auth-mode]').click()
    assert page.locator('[name=invite_code]').count()==0
    page.screenshot(path=str(OUT/'01a-signup.png'),full_page=True)
    page.locator('[data-action=auth-mode]').click()
    page.locator('[name=username]').fill('jamie')
    page.locator('[name=password]').fill('fictional-password')
    page.locator('#auth-form button[type=submit]').click()
    page.wait_for_selector('.chat-row')
    page.screenshot(path=str(OUT/'02-chats.png'))
    page.locator('.chat-row [data-action=open-chat]').first.click()
    page.wait_for_selector('#message-list')
    page.wait_for_timeout(350)
    page.screenshot(path=str(OUT/'03-conversation.png'))
    page.get_by_role('button',name='Back',exact=True).click()
    page.locator('[data-action=new-chat]').click()
    page.wait_for_selector('#new-chat-form')
    page.screenshot(path=str(OUT/'04-group-create.png'))
    page.get_by_role('button',name='Close',exact=True).click()
    dock=page.locator('.glass-nav').bounding_box()
    x=dock['x']+dock['width']/8; y=dock['y']+dock['height']/2
    page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x+dock['width']/2,y,steps=12); page.mouse.up()
    page.wait_for_selector('.nav-item[data-id=moments].active')
    page.wait_for_selector('.post-card')
    page.screenshot(path=str(OUT/'05-moments.png'))
    page.locator('.nav-item[data-id=profile]').click()
    page.locator('[data-action=avatar-editor]').click()
    page.wait_for_selector('.avatar-stage')
    page.screenshot(path=str(OUT/'06-avatar.png'))
    browser.close()
print('Captured screenshots:', ', '.join(x.name for x in sorted(OUT.glob('*.png'))))

