#!/usr/bin/env python3
"""
商务英语口音听力 · 音频生成
同一句话 × 5 种口音 → audio/accent/{itemId}_{accentId}.mp3
用法: python build_accent_audio.py [--only itemId]
产出 index.json 供前端探测可用性（缺失则前端退回浏览器 TTS）。
"""
import asyncio, json, os, re, subprocess, sys

ROOT = '/Users/alice/WorkBuddy/3/english-world'
OUT = f'{ROOT}/audio/accent'
DATA = f'{ROOT}/accent-data.js'
os.makedirs(OUT, exist_ok=True)

# 从 accent-data.js 抽 ACCENTS 与 ACCENT_ITEMS（JS 字面量 → 用 node 导出 JSON 更稳）
DUMP = '/tmp/accent_dump.json'
js = f"""
const fs=require('fs');
const code=fs.readFileSync('{DATA}','utf8')+`\\nmodule.exports={{ACCENTS,ACCENT_ITEMS}};`;
fs.writeFileSync('/tmp/accent_mod.cjs',code);
const m=require('/tmp/accent_mod.cjs');
fs.writeFileSync('{DUMP}',JSON.stringify({{accents:m.ACCENTS,items:m.ACCENT_ITEMS}}));
console.log('dumped', m.ACCENTS.length, m.ITEMS);
"""
r = subprocess.run(['node', '-e', js], capture_output=True, text=True)
if r.returncode != 0:
    print('dump failed:', r.stderr[:500]); sys.exit(1)

cfg = json.load(open(DUMP, encoding='utf8'))
accents, items = cfg['accents'], cfg['items']

only = None
if '--only' in sys.argv:
    only = sys.argv[sys.argv.index('--only') + 1]

index_path = f'{OUT}/index.json'
index = json.load(open(index_path, encoding='utf8')) if os.path.exists(index_path) else {}

import edge_tts

async def gen(text, voice, path, rate="-8%"):
    """rate 略慢，便于学习者捕捉细节；失败重试 3 次。"""
    for attempt in range(3):
        try:
            c = edge_tts.Communicate(text, voice, rate=rate)
            await c.save(path)
            if os.path.exists(path) and os.path.getsize(path) > 1000:
                return True
        except Exception as e:
            if attempt == 2:
                print(f'  FAIL {voice}: {type(e).__name__} {str(e)[:60]}')
        await asyncio.sleep(1.2)
    return False

async def main():
    tasks = []
    for it in items:
        if only and it['id'] != only:
            continue
        for a in accents:
            key = f"{it['id']}_{a['id']}"
            mp3 = f'{OUT}/{key}.mp3'
            if key in index and os.path.exists(mp3):
                continue
            tasks.append((key, it['en'], a['voice']))

    print(f'tasks: {len(tasks)} (existing index: {len(index)})', flush=True)
    for i, (key, text, voice) in enumerate(tasks, 1):
        mp3 = f'{OUT}/{key}.mp3'
        ok = await gen(text, voice, mp3)
        if ok:
            index[key] = {'item': key.split('_')[0], 'accent': key.split('_')[-1]}
            print(f'[{i}/{len(tasks)}] OK {key}', flush=True)
        else:
            print(f'[{i}/{len(tasks)}] FAIL {key}', flush=True)
        if i % 5 == 0:
            json.dump(index, open(index_path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)

    json.dump(index, open(index_path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(f'done. total audio: {len(index)}')

asyncio.run(main())