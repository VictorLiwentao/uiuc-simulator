# python3 -I tools/people/spec.py [tools/people/spec.json] : who is in the game (id, Rocketbox source, outfit name) and which clips
# A fifth item mixes Rocketbox people (mix.py builds them before textures.py and pack.mjs):
#   body  the Rocketbox person giving the body, its clothes and the skeleton
#   head  the one giving the head and hair (same-sex Rocketbox skeletons share one bind pose); the body's skin is matched to it
#   skin  a face-skin colour to move head and body skin to (CIE Lab, as measured on the head texture); hair darkens hair
#         and brows by that fraction; eyes 'brown' recolours the irises
#   merch school merch (merch.py, right after mix.py): the body person's top dyed Illini Orange, Illini Blue or heather
#         grey with a block I or ILLINOIS printed on it; head and hair stay the body person's. In people.json such a person
#         has no outfit (its clothes are new, on the Clothes page) but a face: whose it is (not on the Face page itself).
#         The body has to be clothes any face goes on (avatars.js misfit: no hood up, no back cut away under long hair),
#         as the picker and the crowd put other faces on merch
import json, sys
W = [('f01','Female_Adult_01','Pink shirt','s'),('f03','Female_Adult_03','Purple top','s'),('f04','Female_Adult_04','Leather jacket','s'),('f05','Female_Adult_05','Pink blazer','s'),
     ('f07','Female_Adult_07','Brown jacket','s'),('f08','Female_Adult_08','Grey tee','s'),('f09','Female_Adult_09','Long cardigan','t'),
     ('f11','Female_Adult_11','Knit dress','s'),('f12','Female_Adult_12','Hoodie and shorts','s'),('f13','Female_Adult_13','Grey vest','s'),('f14','Female_Adult_14','Wrap cardigan','s'),
     ('f15','Female_Adult_15','Blue blouse','s'),('f17','Female_Adult_17','Green tee','s'),('f21','Business_Female_01','Black suit','t'),('f22','Sports_Female_02','Tank top','s'),
     ('f23','Medical_Female_01','Clinic whites','t'),
     ('f24','Mix_f24','Tee and bun','s',{'body':'Female_Adult_08','head':'Medical_Female_01'}),
     ('f25','Mix_f25','Belted cardigan','s',{'body':'Female_Adult_14','head':'Medical_Female_01'}),
     ('f26','Mix_f26','Check blazer','s',{'body':'Female_Adult_05','skin':[46,14,27],'hair':0.15,'eyes':'brown'}),
     ('f27','Mix_f27','Graphic tee','s',{'body':'Female_Adult_08','skin':[46,14,27],'hair':0.35,'eyes':'brown'}),
     ('f28','Mix_f28','Illini hoodie','s',{'body':'Female_Adult_12','merch':{'cloth':'navy','dye':False,'keep':[[-0.012,0,0.012,0.75]],'trim':[100,180,'orange'],'ehue':[270,350],
        'print':[{'I':0.13,'ink':'orange','edge':'white','line':0.005,'at':[0,0.24]}]}}),
     ('f29','Mix_f29','Illinois tee','s',{'body':'Female_Adult_17','merch':{'cloth':'orange','erase':[[0.08,0.45,0.15,0.5],[0.04,0.11,0.09,0.15]],
        'print':[{'text':'ILLINOIS','w':0.21,'ink':'navy','at':[0,0.18]}]}}),
     ('f30','Mix_f30','Block I tee','s',{'body':'Female_Adult_17','merch':{'cloth':'heather','erase':[[0.08,0.45,0.15,0.5],[0.04,0.11,0.09,0.15]],
        'print':[{'I':0.14,'ink':'orange','edge':'navy','line':0.006,'at':[0,0.235]},{'text':'ILLINOIS','w':0.22,'ink':'orange','edge':'navy','line':0.0025,'at':[0,0.12],'back':1}]}})]
M = [('m01','Male_Adult_01','Striped polo','s'),('m02','Male_Adult_02','Beige sweater','s'),('m03','Male_Adult_03','Tweed jacket','t'),('m04','Male_Adult_04','Leather jacket','s'),
     ('m05','Male_Adult_05','Field vest','t'),('m06','Male_Adult_06','Red henley','s'),('m07','Male_Adult_07','Grey blazer','s'),('m08','Male_Adult_08','Blue shirt','s'),
     ('m09','Male_Adult_09','Black tee','s'),('m10','Male_Adult_10','Track jacket','s'),('m11','Male_Adult_11','Dark shirt','s'),('m12','Male_Adult_12','Denim jacket','s'),
     ('m13','Male_Adult_13','Argyle sweater','t'),('m14','Male_Adult_14','Grey shirt','t'),('m16','Male_Adult_16','Blue tee','s'),('m17','Male_Adult_17','Windbreaker','s'),
     ('m18','Male_Adult_18','Grey hoodie','s'),('m20','Male_Adult_20','Brown hoodie','s'),('m21','Business_Male_01','Black suit','t'),('m22','Sports_Male_03','Soccer kit','s'),
     ('m23','Business_Male_02','Navy suit','t'),('m24','Wood_Male_01','Denim shirt','s'),('m25','Male_Adult_15','White kurta','s'),
     ('m26','Mix_m26','Oxford shirt','s',{'body':'Male_Adult_08','head':'Business_Male_02'}),
     ('m27','Mix_m27','Polo and shorts','s',{'body':'Male_Adult_01','head':'Business_Male_02'}),
     ('m28','Mix_m28','Illini hoodie','s',{'body':'Male_Adult_20','merch':{'cloth':'orange','cords':[-0.08,0.04,0.09,0.34],
        'print':[{'I':0.14,'ink':'navy','edge':'white','line':0.005,'at':[0,0.21]}]}}),
     ('m29','Mix_m29','Illinois tee','s',{'body':'Male_Adult_16','merch':{'cloth':'navy','erase':[[-0.13,0.07,0.13,0.47]],
        'print':[{'text':'ILLINOIS','w':0.29,'ink':'orange','edge':'white','line':0.003,'at':[0,0.17]}]}}),
     ('m30','Mix_m30','Block I tee','s',{'body':'Male_Adult_16','merch':{'cloth':'heather','erase':[[-0.13,0.07,0.13,0.47]],
        'print':[{'I':0.18,'ink':'orange','edge':'navy','line':0.006,'at':[0,0.235]},{'text':'ILLINOIS','w':0.26,'ink':'orange','edge':'navy','line':0.003,'at':[0,0.12],'back':1}]}})]
av = [{'id': i, 'src': s, 'name': n, 'sex': i[0], 'tags': ['student' if t == 's' else 'staff'] + (['merch'] if x and 'merch' in x[0] else []), **({'mix': x[0]} if x else {})}
      for (i, s, n, t, *x) in W + M]
C = []
for s in 'fm':
    L = lambda id, src, kind, **k: C.append({'id': f'{s}_{id}', 'src': f'{s}_{src}', 'sex': s, 'kind': kind, **k})
    L('idle', 'idle_neutral_01', 'idle', step=2)
    L('idle2', 'idle_neutral_02', 'idle', step=2)
    L('walk', 'walk_neutral', 'loco', loco=True)
    L('walk2', 'walk_neutral_02', 'loco', loco=True)
    L('walk3', 'walk_neutral_01', 'loco', loco=True)
    L('stroll', 'walk_stroll_01', 'loco', loco=True)
    L('fast', 'walk_fast_01', 'loco', loco=True)
    L('jog', 'run_slow_01', 'loco', loco=True)
    L('jog2', 'run_slow_02', 'loco', loco=True)
    L('run', 'run_neutral', 'loco', loco=True)
    L('run2', 'run_neutral_01', 'loco', loco=True)
    L('sprint', 'run_fast_01', 'loco', loco=True)
    L('wave', 'wave_01', 'act', loop=False)
    L('phone', 'cell_phone_textmessage', 'act', step=2, to=14)
    L('talk', 'gestic_talk_neutral_01', 'act', step=2, to=14)
    L('listen', 'gestic_listen_neutral_01', 'act', step=2, to=12)
    L('cheer', 'cheer_01', 'act', step=2, to=8)
    L('sit', 'sit_chair_idle_neutral_01', 'act', step=2, to=14)
    L('umbrella', 'umbrella_idle_01', 'act', step=2, to=10)
    L('music', 'headphones_idle', 'act', step=2, to=12)
    L('dance', 'dancing_cool', 'act', to=12)
    L('clap', 'claphands_01', 'act', step=2, to=7)
    L('wait', 'idle_waiting_01', 'idle', step=2, to=16)
    L('look', 'idle_look_around_01', 'idle', step=2)
json.dump({'avatars': av, 'clips': C}, open(sys.argv[1] if len(sys.argv) > 1 else 'tools/people/spec.json', 'w'), indent=1)
print(len(av), 'avatars', len(C), 'clips')
