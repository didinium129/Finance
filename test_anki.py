"""Run python3 test_anki.py. In-memory fixtures, no Anki login or API requests."""
import sys
import sqlite3
import json
from types import SimpleNamespace as NS
from datetime import date, datetime
sys.path.insert(0, "anki_addon")
from summary import MANILA, build
conn=sqlite3.connect(':memory:')
conn.executescript("""
create table revlog(id integer,cid integer,ease integer);
create table notes(id integer,mid integer,flds text);
create table cards(id integer,did integer,odid integer,nid integer);
insert into cards values(1,1,0,1),(2,3,1,1),(3,2,0,1),(4,1,0,1);
insert into notes values(1,7,'Private question'||char(31)||'<b>Renal</b>');
""")
col=NS(db=NS(all=lambda sql,*args:conn.execute(sql,args).fetchall()),
       decks=NS(all_names_and_ids=lambda **k:[NS(name='Physiology::Unit',id=1),NS(name='Other',id=2)]),
       models=NS(get=lambda _:{"flds":[{"name":"Topic","ord":1}]}))
day=date(2026,12,28)
t=int(datetime(2026,12,28,tzinfo=MANILA).timestamp()*1000)
conn.executemany("insert into revlog values (?,?,?)",[
 (t-1,1,4),(t,1,3),(t+1,1,3),(t+2,1,3),(t+3,1,3),(t+4,2,2),(t+5,3,1),(t+6,4,0),(t+7,4,1)])
picks={(t,1):False,(t+1,1):False,(t+2,1):True,(t+3,1):True,(t+7,4):True}
data=build(col,{1},picks,day)
assert build(col,{1},picks,day)==data
assert 'Private' not in json.dumps(data)
assert len(data['rows'])==2 and data['rows'][0]['easy']==1
assert data['rows'][1]==dict(day='2026-12-28',subject='Physiology',topic='Renal',
 right=1,wrong=1,hard=1,again=0,good=0,easy=0,repeated=1,retries=3)
conn.execute("delete from revlog where id=?",(t+7,))
assert build(col,{1},picks,day)['rows'][1]['right']==0
print("Deck selection, filtered decks, checked choices vs ratings, Manila midnight, retry isolation, undo and data minimization passed.")
